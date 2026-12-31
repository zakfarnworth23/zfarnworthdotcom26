// Seals small notes, such as a link or a cookie, so that whoever holds one can
// neither read nor change it. Each has a purpose, and opens for no other.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const keyFrom = (secret, purpose) => createHmac('sha256', secret).update(purpose).digest();

/** `until` is when it runs out, in milliseconds. */
export function seal(note, { secret, purpose, until }) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret, purpose), iv);
  const sealed = Buffer.concat([cipher.update(JSON.stringify({ ...note, until }), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url');
}

/** The note, or null if it isn't one of ours or has run out. */
export function unseal(sealed, { secret, purpose, now = Date.now() }) {
  if (!secret) return null;
  try {
    const bytes = Buffer.from(String(sealed), 'base64url');
    const cipher = createDecipheriv('aes-256-gcm', keyFrom(secret, purpose), bytes.subarray(0, 12), { authTagLength: 16 });
    cipher.setAuthTag(bytes.subarray(12, 28));
    const { until, ...note } = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'));
    return until > now ? note : null;
  } catch {
    return null;
  }
}

/** One cookie from a request. */
export const cookieIn = (request, name) =>
  (request.headers.get('cookie') || '').split(/;\s*/).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
