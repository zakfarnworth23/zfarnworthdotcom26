// Signing up for the newsletter, confirming it, and leaving. Nothing is kept
// about anyone until they have pressed the button in the email they are sent.
import { confirmation } from '../build/email.js';
import { addressOf, fromHere, isEmail, isPerson, passFor, passProblem, refuse, reply, returnPass, tooMany, usePass } from '../build/guard.js';
import { send } from '../build/mail.js';
import { plainPage } from '../build/page.js';
import { seal, unseal } from '../build/seal.js';
import { canSendNews, HOME } from '../build/site.js';
import { subscribe, unsubscribe } from '../build/subscribers.js';

const { M365_CLIENT_SECRET: secret = '', TURNSTILE_SITE_KEY: siteKey } = process.env;
const HOURS = 48;
const joining = { secret, purpose: 'newsletter join' };
const leaving = { secret, purpose: 'newsletter leave' };
const TROUBLE = "That didn't work just now. Please try again in a few minutes.";

export function GET() {
  return reply(200, canSendNews ? { ready: true, pass: passFor(Date.now()), siteKey } : { ready: false });
}

export async function POST(request) {
  if (!canSendNews) return refuse(503, "The newsletter isn't open yet.");

  // The button that email apps such as Gmail show beside the sender's name. It
  // comes from their servers, so the reader's own link is what proves it.
  const fromApp = new URL(request.url).searchParams.get('leave');
  if (fromApp) {
    const reader = unseal(fromApp, leaving);
    if (!reader) return plainPage(400, 'That link is incomplete. Please use the one in the email.');
    try {
      await unsubscribe(reader.email);
    } catch (error) {
      console.error(error.message);
      return plainPage(502, TROUBLE);
    }
    return plainPage(200, 'You have been unsubscribed.');
  }

  if (!fromHere(request)) return refuse(403, 'Please use the form on the website.');
  const text = await request.text();
  if (text.length > 8000) return refuse(413, 'That is too long.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return refuse(400, "That didn't arrive properly. Please try again.");
  }
  const field = (name) => (typeof data?.[name] === 'string' ? data[name].trim() : '');

  if (field('action') === 'confirm' || field('action') === 'leave') {
    const confirming = field('action') === 'confirm';
    const reader = unseal(field('link'), confirming ? joining : leaving);
    if (!reader) return refuse(400, confirming ? 'That link has run out. Please sign up again.' : 'That link is incomplete. Please use the one in the email.');
    try {
      await (confirming ? subscribe : unsubscribe)(reader.email);
    } catch (error) {
      console.error(error.message);
      return refuse(502, TROUBLE);
    }
    return reply(200, { ok: true });
  }

  // Only automatic form fillers write in the hidden box. They're told it worked.
  if (field('website')) return reply(200, { ok: true });
  const pass = field('pass');
  const problem = passProblem(pass, 1200);
  if (problem) return refuse(400, problem);
  const email = field('email').toLowerCase();
  if (!isEmail(email)) return refuse(400, "That email address doesn't look right.");

  const address = addressOf(request);
  try {
    if (!(await isPerson(field('check'), address, 'newsletter'))) {
      return refuse(403, "The check that you're not a robot didn't pass. Please try again.");
    }
  } catch (error) {
    console.error(error.message);
    return refuse(502, "The robot check isn't working just now. Please try again later.");
  }
  if (tooMany(`news from ${address || 'unknown'}`, 5) || tooMany(`news to ${email}`, 2)) {
    return refuse(429, 'Too many tries. Please check your inbox and junk folder, or try again in an hour.');
  }

  usePass(pass);
  const link = `${HOME}/newsletter?confirm=${seal({ email }, { ...joining, until: Date.now() + HOURS * 3_600_000 })}`;
  try {
    await send({ to: { email }, ...confirmation({ link }), automatic: true });
  } catch (error) {
    console.error(error.message);
    returnPass(pass);
    return refuse(502, TROUBLE);
  }
  // The same answer whether or not they were on the list already, so that nobody
  // can use this to find out who is.
  return reply(200, { ok: true });
}
