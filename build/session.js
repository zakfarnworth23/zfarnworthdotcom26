// Zak's own pages (letters and the newsletter), after signing in with Microsoft.
import { cookieIn, seal, unseal } from './seal.js';

const { M365_CLIENT_SECRET: secret = '', LETTER_USER: allowed = '' } = process.env;
const NAME = 'office-session';
const HOURS = 8;
const cookie = (value, seconds) => `${NAME}=${value}; Path=/api; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;

export const startSession = () =>
  cookie(seal({ user: allowed }, { secret, purpose: 'office session', until: Date.now() + HOURS * 3_600_000 }), HOURS * 3600);
export const endSession = () => cookie('', 0);

/**
 * Who is signed in, or null. Checked against the setting each time, so that
 * changing it takes effect at once.
 */
export function signedIn(request) {
  const session = unseal(cookieIn(request, NAME), { secret, purpose: 'office session' });
  return session && allowed && session.user === allowed ? session.user : null;
}
