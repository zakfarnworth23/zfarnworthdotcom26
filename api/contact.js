// The contact form. Sends the message to Zak and a thank-you to the person who
// wrote, both through Microsoft 365 with Microsoft Graph. README.md says how to
// set up its settings.
import { notice, thanks } from '../build/email.js';
import { addressOf, fromHere, isEmail, isPerson, passFor, passProblem, refuse, reply, returnPass, tooMany, usePass } from '../build/guard.js';
import { sealLink } from '../build/letter.js';
import { send } from '../build/mail.js';
import { canSendMail, HOME, OFFICE } from '../build/site.js';

const {
  M365_CLIENT_SECRET: secret = '',
  M365_MAILBOX: mailbox,
  TURNSTILE_SITE_KEY: siteKey,
} = process.env;

// The newest posts, for the thank-you, from a list each build of the site makes.
// The address is fixed rather than taken from the request, which can be faked.
const NEWEST = `${process.env.LATEST_URL || HOME}/latest.json`;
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
  if (!fromHere(request)) return refuse(403, 'Please use the form on the website.');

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
  const problem = passProblem(pass);
  if (problem) return refuse(400, problem);

  const name = field('name').replace(/[\r\n\t<>]+/g, ' ').slice(0, 80);
  const email = field('email');
  const message = field('message');
  if (!name) return refuse(400, 'Please tell me your name.');
  if (!isEmail(email)) return refuse(400, "That email address doesn't look right.");
  if (message.length < 10) return refuse(400, 'Please write a little more.');
  if (message.length > 5000) return refuse(400, 'Please keep it under 5,000 characters.');

  const address = addressOf(request);
  try {
    if (!(await isPerson(field('check'), address, 'contact'))) {
      return refuse(403, "The check that you're not a robot didn't pass. Please try again.");
    }
  } catch (error) {
    console.error(error.message);
    return refuse(502, "The robot check isn't working just now. Please try again, or email me.");
  }
  if (tooMany(`from ${address || 'unknown'}`, 5) || tooMany(`to ${email.toLowerCase()}`, 2)) {
    return refuse(429, "You've sent a few already. Please try again later, or email me.");
  }

  usePass(pass);
  const sender = { name, email };
  try {
    await send({ to: { email: mailbox }, replyTo: sender, ...notice({ name, email, message, letter: `${OFFICE}/letter?to=${sealLink(sender, secret)}` }), keep: false });
  } catch (error) {
    console.error(error.message);
    returnPass(pass);
    return refuse(502, "It couldn't be sent just now. Please try again, or email me.");
  }
  // The message has arrived, so a failure here isn't one worth worrying anyone with.
  await send({ to: sender, ...thanks(sender, await newest(), HOME), keep: true, automatic: true }).catch((error) => console.error(error.message));
  return reply(200, { ok: true });
}
