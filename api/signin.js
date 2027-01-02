// Signs Zak in with Microsoft, for letters and the newsletter (build/session.js).
// It only asks Microsoft who is there; it is given no access to anything.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { plainPage } from '../build/page.js';
import { cookieIn, seal, unseal } from '../build/seal.js';
import { startSession } from '../build/session.js';
import { hasOffice, OFFICE } from '../build/site.js';

const {
  M365_TENANT_ID: tenant,
  M365_CLIENT_ID: client,
  M365_CLIENT_SECRET: secret = '',
  M365_LOGIN_URL: login = 'https://login.microsoftonline.com',
  LETTER_USER: allowed = '',
  SIGNIN_ORIGINS = '',
} = process.env;

// Where Entra sends people back to. The address is never taken from the
// request on trust.
const ORIGINS = [OFFICE, ...SIGNIN_ORIGINS.split(',').filter(Boolean)];
const MINUTE = 60_000;
const flow = { secret, purpose: 'sign-in flow' };
const cookie = (name, value, path, seconds, site) =>
  `${name}=${value}; Path=${path}; Max-Age=${seconds}; HttpOnly; Secure; SameSite=${site}`;

const page = (status, words) => plainPage(status, words, { 'Set-Cookie': cookie('letter-flow', '', '/api/signin', 0, 'Lax') });

const go = (location, cookies = []) => {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  cookies.forEach((value) => headers.append('Set-Cookie', value));
  return new Response(null, { status: 302, headers });
};

const same = (a, b) => {
  const [one, two] = [a, b].map((text) => createHash('sha256').update(String(text)).digest());
  return timingSafeEqual(one, two);
};

export async function GET(request) {
  if (!hasOffice) return new Response('Not found', { status: 404 });
  if (!tenant || !client || !secret || !allowed) return page(503, "Signing in isn't set up for this site yet.");
  const { searchParams: query } = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const origin = ORIGINS.find((known) => new URL(known).host === host);
  if (!origin) return page(400, 'Please open this from the website.');
  const back = `${origin}/api/signin`;

  // Off to Microsoft.
  if (!query.has('code') && !query.has('error')) {
    const [state, nonce, verifier] = [24, 24, 48].map((size) => randomBytes(size).toString('base64url'));
    const to = /^[\w-]{40,1200}$/.test(query.get('to') || '') ? query.get('to') : '';
    const address = new URL(`${login}/${tenant}/oauth2/v2.0/authorize`);
    address.search = new URLSearchParams({
      client_id: client,
      response_type: 'code',
      redirect_uri: back,
      scope: 'openid profile email',
      state,
      nonce,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      login_hint: allowed,
    });
    const letters = query.get('page') === 'letters';
    const note = seal({ state, nonce, verifier, to, letters }, { ...flow, until: Date.now() + 10 * MINUTE });
    return go(address.href, [cookie('letter-flow', note, '/api/signin', 600, 'Lax')]);
  }

  // Back again. It has to be the same browser that set off.
  const started = unseal(cookieIn(request, 'letter-flow'), flow);
  if (!started || !same(query.get('state') || '', started.state)) {
    return page(400, 'That sign-in ran out. Please go back and try again.');
  }
  if (query.has('error')) {
    console.error(`Sign-in: ${query.get('error').slice(0, 60)}`);
    return page(403, 'Microsoft did not sign you in. Please go back and try again.');
  }

  let who;
  try {
    const response = await fetch(`${login}/${tenant}/oauth2/v2.0/token`, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: client,
        client_secret: secret,
        grant_type: 'authorization_code',
        code: query.get('code'),
        redirect_uri: back,
        code_verifier: started.verifier,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`${response.status} ${data.error || ''} ${data.error_codes || ''}`);
    // This comes straight from Microsoft over a secure connection, so what it
    // says can be relied on; the checks are that it was meant for this sign-in.
    who = JSON.parse(Buffer.from(data.id_token.split('.')[1], 'base64url').toString('utf8'));
    const now = Date.now() / 1000;
    if (who.aud !== client.toLowerCase() || who.tid !== tenant.toLowerCase() || who.iss !== `https://login.microsoftonline.com/${who.tid}/v2.0`) throw new Error('not for this site');
    if (!(who.exp > now) || !who.nonce || !same(who.nonce, started.nonce)) throw new Error('out of date');
  } catch (error) {
    console.error(`Sign-in: ${error.message}`);
    return page(502, "That sign-in didn't work. Please go back and try again.");
  }
  if (String(who.preferred_username || '').toLowerCase() !== allowed.trim().toLowerCase()) {
    console.error('Sign-in: a different account');
    return page(403, 'That account can’t use this page.');
  }

  return go(origin + (started.to ? `/letter?to=${started.to}` : started.letters ? '/letter' : '/office'), [
    startSession(),
    cookie('letter-flow', '', '/api/signin', 0, 'Lax'),
  ]);
}
