// What stands between the public forms and people misusing them.
import { createHmac, timingSafeEqual } from 'node:crypto';

const {
  M365_CLIENT_SECRET: secret = '',
  TURNSTILE_SECRET_KEY: turnstileSecret,
  TURNSTILE_URL: turnstile = 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
} = process.env;
const MINUTE = 60_000;

export const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export const refuse = (status, error, more) => reply(status, { ok: false, error, ...more });

/** Whether a request comes from a page of this same site. */
export function fromHere(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const addressOf = (request) =>
  request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0];

/** A first name, tidied, or '' if it is anything else. It is put in emails. */
export const firstName = (typed) => {
  const name = String(typed || '').replace(/\s+/g, ' ').trim();
  return /^\p{L}[\p{L}\p{M}'’. -]{0,29}$/u.test(name) ? name : '';
};

export const isEmail = (email) =>
  email.length <= 254 && /^[^\s@<>()[\]\\,;:"]+@[a-z\d-]+(\.[a-z\d-]+)+$/i.test(email);

// A signed note of when a form was opened. Without a recent one, or if it is
// filled in faster than a person could, the form is turned away.
const sign = (time) => createHmac('sha256', secret).update(`contact ${time}`).digest('hex');
export const passFor = (time) => `${time}.${sign(time)}`;
function ageOf(pass) {
  const [, time, mark] = /^(\d{13})\.([\da-f]{64})$/.exec(pass) || [];
  if (!time || !timingSafeEqual(Buffer.from(mark), Buffer.from(sign(time)))) return NaN;
  return Date.now() - Number(time);
}

// Remembered only while this copy of the function stays awake, so it slows
// down a burst rather than stopping a determined sender.
const used = new Set();
const recent = new Map();
export function tooMany(key, limit) {
  const times = (recent.get(key) || []).filter((time) => Date.now() - time < 60 * MINUTE);
  if (times.length >= limit) return true;
  recent.set(key, [...times, Date.now()]);
  if (recent.size > 5000) recent.clear();
  return false;
}

/** What is wrong with a form's pass, or null. */
export function passProblem(pass, quickest = 2500) {
  const age = ageOf(pass);
  if (!(age < 180 * MINUTE)) return 'The form was open for a long time. Please press the button again.';
  if (age < quickest) return 'That was very quick. Please press the button again.';
  return used.has(pass) ? 'That has already been sent.' : null;
}
export function usePass(pass) {
  used.add(pass);
  if (used.size > 5000) used.clear();
}
export const returnPass = (pass) => used.delete(pass);

/**
 * Asks Cloudflare whether its check in the visitor's browser was passed. Each
 * result works once, for five minutes. Throws if Cloudflare can't be asked.
 */
export async function isPerson(result, address, form) {
  if (!result || result.length > 2048) return false;
  const response = await fetch(turnstile, {
    method: 'POST',
    body: new URLSearchParams({ secret: turnstileSecret, response: result, ...(address && { remoteip: address }) }),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Turnstile: ${response.status}`);
  const { success, action, 'error-codes': codes = [] } = await response.json();
  if (codes.some((code) => code.includes('secret'))) throw new Error(`Turnstile: ${codes}`);
  return success === true && (!action || action === form);
}
