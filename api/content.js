// Gives the preview site everything saved in Storyblok, published or not, as a
// script that runs before the page. Only switched on where CONTENT is "draft",
// and only for visitors who have entered PREVIEW_PASSWORD.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { loadPosts, siteContent } from '../build/posts.js';

const { CONTENT, PREVIEW_PASSWORD = '' } = process.env;
const on = CONTENT === 'draft';
const DAYS = 30;

const sign = (text) => createHmac('sha256', PREVIEW_PASSWORD).update(text).digest('hex');
const same = (a, b) => {
  const [one, two] = [a, b].map((text) => Buffer.from(sign(`compare ${text}`)));
  return timingSafeEqual(one, two);
};

// The cookie holds when it runs out, signed with the password. Changing the
// password signs everyone out.
function allowed(request) {
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)preview=(\d+)\.([\da-f]{64})/);
  return Boolean(cookie) && Number(cookie[1]) > Date.now() && same(cookie[2], sign(cookie[1]));
}

const script = (content) =>
  new Response(`window.__content=${JSON.stringify(content)};`, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });

export async function GET(request) {
  if (!on) return new Response('Not found', { status: 404 });
  if (!PREVIEW_PASSWORD) return script({ locked: 'PREVIEW_PASSWORD is not set for this site in Vercel.' });
  if (!allowed(request)) return script({ locked: true });
  try {
    return script(siteContent(await loadPosts({ drafts: true })));
  } catch (error) {
    console.error(error);
    return script({ locked: "Storyblok didn't answer. Refresh to try again." });
  }
}

export async function POST(request) {
  if (!on || !PREVIEW_PASSWORD) return new Response('Not found', { status: 404 });
  const { password } = await request.json().catch(() => ({}));
  // Slows down guessing.
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (typeof password !== 'string' || !same(password, PREVIEW_PASSWORD)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const until = String(Date.now() + DAYS * 86400000);
  return Response.json(
    { ok: true },
    {
      headers: {
        'Set-Cookie': `preview=${until}.${sign(until)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
      },
    }
  );
}
