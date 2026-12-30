// The contact form. Sends the message to Zak and a thank-you to the person who
// wrote, both through Microsoft 365 with Microsoft Graph. README.md says how to
// set up its settings.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { notice, thanks } from '../build/email.js';
import { canSendMail, isTestSite, SITE } from '../build/site.js';

const {
  M365_TENANT_ID: tenant,
  M365_CLIENT_ID: client,
  M365_CLIENT_SECRET: secret = '',
  M365_MAILBOX: mailbox,
  M365_LOGIN_URL: login = 'https://login.microsoftonline.com',
  TURNSTILE_SITE_KEY: siteKey,
  TURNSTILE_SECRET_KEY: turnstileSecret,
  TURNSTILE_URL: turnstile = 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
  M365_GRAPH_URL: graph = 'https://graph.microsoft.com/v1.0',
} = process.env;

const MINUTE = 60_000;
const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (status, error) => reply(status, { ok: false, error });

// A signed note of when the form was opened. Without a recent one, or if it is
// filled in faster than a person could, the message is turned away.
const sign = (time) => createHmac('sha256', secret).update(`contact ${time}`).digest('hex');
const passFor = (time) => `${time}.${sign(time)}`;
function ageOf(pass) {
  const [, time, mark] = /^(\d{13})\.([\da-f]{64})$/.exec(pass) || [];
  if (!time || !timingSafeEqual(Buffer.from(mark), Buffer.from(sign(time)))) return NaN;
  return Date.now() - Number(time);
}

// Remembered only while this copy of the function stays awake, so it slows
// down a burst rather than stopping a determined sender.
const used = new Map();
const recent = new Map();
function tooMany(key, limit) {
  const times = (recent.get(key) || []).filter((time) => Date.now() - time < 60 * MINUTE);
  if (times.length >= limit) return true;
  recent.set(key, [...times, Date.now()]);
  if (recent.size > 5000) recent.clear();
  return false;
}

// Asks Cloudflare whether its check in the visitor's browser was passed. Each
// result works once, for five minutes. Throws if Cloudflare can't be asked.
async function isPerson(result, address) {
  if (!result || result.length > 2048) return false;
  const response = await fetch(turnstile, {
    method: 'POST',
    body: new URLSearchParams({ secret: turnstileSecret, response: result, ...(address && { remoteip: address }) }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Turnstile: ${response.status}`);
  const { success, action, 'error-codes': codes = [] } = await response.json();
  if (codes.some((code) => code.includes('secret'))) throw new Error(`Turnstile: ${codes}`);
  return success === true && (!action || action === 'contact');
}

let access = { token: '', until: 0 };
async function getToken() {
  if (access.until > Date.now()) return access.token;
  const response = await fetch(`${login}/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: client,
      client_secret: secret,
      grant_type: 'client_credentials',
      scope: 'https://graph.microsoft.com/.default',
    }),
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  // Only the error's code is logged: never the secret or anyone's message.
  if (!response.ok) throw new Error(`Microsoft sign-in: ${response.status} ${data.error || ''} ${data.error_codes || ''}`);
  access = { token: data.access_token, until: Date.now() + (data.expires_in - 300) * 1000 };
  return access.token;
}

async function send({ to, replyTo, subject, html, keep, automatic }) {
  const person = ({ email, name }) => ({ emailAddress: { address: email, ...(name && { name }) } });
  const response = await fetch(`${graph}/users/${encodeURIComponent(mailbox)}/sendMail`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: 'HTML', content: html },
        toRecipients: [person(to)],
        ...(replyTo && { replyTo: [person(replyTo)] }),
        // Asks other mail systems not to send an out-of-office back.
        ...(automatic && { internetMessageHeaders: [{ name: 'X-Auto-Response-Suppress', value: 'All' }] }),
      },
      saveToSentItems: keep,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (response.ok) return;
  const { error } = await response.json().catch(() => ({}));
  if (response.status === 401) access = { token: '', until: 0 };
  throw new Error(`Microsoft Graph: ${response.status} ${error?.code || ''}`);
}

// The newest posts, for the thank-you, from a list each build of the site makes.
// The address is fixed rather than taken from the request, which can be faked.
const NEWEST = `${process.env.LATEST_URL || (isTestSite ? 'https://stage.farnworth.org.uk' : SITE)}/latest.json`;
async function newest() {
  try {
    const response = await fetch(NEWEST, { signal: AbortSignal.timeout(3000) });
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

export function GET() {
  return reply(200, canSendMail ? { ready: true, pass: passFor(Date.now()), siteKey } : { ready: false });
}

export async function POST(request) {
  if (!canSendMail) return refuse(503, "The form isn't set up yet. Please email me instead.");
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || new URL(origin).host !== host) return refuse(403, 'Please use the form on the website.');

  const text = await request.text();
  if (text.length > 20_000) return refuse(413, 'That message is too long.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return refuse(400, "That didn't arrive properly. Please try again.");
  }
  const field = (name) => (typeof data?.[name] === 'string' ? data[name].trim() : '');

  // A box people can't see. Only automatic form fillers write in it, and they
  // are told it worked.
  if (field('website')) return reply(200, { ok: true });

  const pass = field('pass');
  const age = ageOf(pass);
  if (!(age < 180 * MINUTE)) return refuse(400, 'The form was open for a long time. Please press Send again.');
  if (age < 2500) return refuse(400, 'That was very quick. Please press Send again.');
  if (used.has(pass)) return refuse(400, 'That message has already been sent.');

  const name = field('name').replace(/[\r\n\t<>]+/g, ' ').slice(0, 80);
  const email = field('email');
  const message = field('message');
  if (!name) return refuse(400, 'Please tell me your name.');
  if (email.length > 254 || !/^[^\s@<>()[\]\\,;:"]+@[a-z\d-]+(\.[a-z\d-]+)+$/i.test(email)) {
    return refuse(400, "That email address doesn't look right.");
  }
  if (message.length < 10) return refuse(400, 'Please write a little more.');
  if (message.length > 5000) return refuse(400, 'Please keep it under 5,000 characters.');

  const address = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0];
  try {
    if (!(await isPerson(field('check'), address))) {
      return refuse(403, "The check that you're not a robot didn't pass. Please try again.");
    }
  } catch (error) {
    console.error(error.message);
    return refuse(502, "The robot check isn't working just now. Please try again, or email me.");
  }
  if (tooMany(`from ${address || 'unknown'}`, 5) || tooMany(`to ${email.toLowerCase()}`, 2)) {
    return refuse(429, "You've sent a few already. Please try again later, or email me.");
  }

  used.set(pass, true);
  if (used.size > 5000) used.clear();
  const sender = { name, email };
  try {
    await send({ to: { email: mailbox }, replyTo: sender, ...notice({ name, email, message }), keep: false });
  } catch (error) {
    console.error(error.message);
    used.delete(pass);
    return refuse(502, "It couldn't be sent just now. Please try again, or email me.");
  }
  // The message has arrived, so a failure here isn't one worth worrying anyone with.
  await send({ to: sender, ...thanks(sender, await newest()), keep: true, automatic: true }).catch((error) => console.error(error.message));
  return reply(200, { ok: true });
}
