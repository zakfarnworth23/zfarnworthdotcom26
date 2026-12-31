// Signs Zak in with Microsoft before a letter can be written (api/letter.js).
// It only asks Microsoft who is there; it is given no access to anything.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookieIn, seal, unseal } from '../build/seal.js';
import { SITE } from '../build/site.js';

const {
  M365_TENANT_ID: tenant,
  M365_CLIENT_ID: client,
  M365_CLIENT_SECRET: secret = '',
  M365_LOGIN_URL: login = 'https://login.microsoftonline.com',
  LETTER_USER: allowed = '',
  SIGNIN_ORIGINS = '',
} = process.env;

// The sites that Entra sends people back to. The address is never taken from the
// request on trust.
const ORIGINS = [SITE, 'https://stage.farnworth.org.uk', ...SIGNIN_ORIGINS.split(',').filter(Boolean)];
const MINUTE = 60_000;
const flow = { secret, purpose: 'sign-in flow' };
const cookie = (name, value, path, seconds, site) =>
  `${name}=${value}; Path=${path}; Max-Age=${seconds}; HttpOnly; Secure; SameSite=${site}`;

function page(status, words) {
  return new Response(
    `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Sign in - Zak Farnworth</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;font:500 21px/1.5 -apple-system,'Segoe UI',sans-serif;background:#050b18;color:#fff"><p style="max-width:26em;padding:24px;text-align:center">${words}</p></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': cookie('letter-flow', '', '/api/signin', 0, 'Lax') } }
  );
}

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
  if (!tenant || !client || !secret || !allowed) return page(503, "Signing in isn't set up for this site yet.");
  const { searchParams: query } = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const origin = ORIGINS.find((known) => new URL(known).host === host);
  if (!origin) return page(400, 'Please open this from the link in your email.');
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
    const note = seal({ state, nonce, verifier, to }, { ...flow, until: Date.now() + 10 * MINUTE });
    return go(address.href, [cookie('letter-flow', note, '/api/signin', 600, 'Lax')]);
  }

  // Back again. It has to be the same browser that set off.
  const started = unseal(cookieIn(request, 'letter-flow'), flow);
  if (!started || !same(query.get('state') || '', started.state)) {
    return page(400, 'That sign-in ran out. Please open the link in your email and try again.');
  }
  if (query.has('error')) {
    console.error(`Sign-in: ${query.get('error').slice(0, 60)}`);
    return page(403, 'Microsoft did not sign you in. Please open the link in your email and try again.');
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
    return page(502, "That sign-in didn't work. Please open the link in your email and try again.");
  }
  if (String(who.preferred_username || '').toLowerCase() !== allowed.trim().toLowerCase()) {
    console.error('Sign-in: a different account');
    return page(403, 'That account can’t write letters from this site.');
  }

  const session = seal({ user: allowed }, { secret, purpose: 'letter session', until: Date.now() + 8 * 60 * MINUTE });
  return go(`${origin}/letter${started.to ? `?to=${started.to}` : ''}`, [
    cookie('letter-session', session, '/api/letter', 8 * 3600, 'Strict'),
    cookie('letter-flow', '', '/api/signin', 0, 'Lax'),
  ]);
}
