// Gives the Storyblok editor a draft post to show on /preview. Runs on Vercel,
// so the Storyblok token never reaches the browser. Only answers requests that
// carry the signature Storyblok adds when it opens the page in its editor.
import { createHash, timingSafeEqual } from 'node:crypto';
import { goLiveAt, isVideoPost, postType } from '../src/storyblok.js';

const API = process.env.STORYBLOK_API_URL || 'https://api.storyblok.com/v2/cdn';
const reply = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request) {
  const token = process.env.STORYBLOK_TOKEN;
  if (!token) return reply(503, { error: 'STORYBLOK_TOKEN is not set for this site' });

  const params = new URL(request.url).searchParams;
  const space = params.get('_storyblok_tk[space_id]') || '';
  const timestamp = params.get('_storyblok_tk[timestamp]') || '';
  const given = Buffer.from(params.get('_storyblok_tk[token]') || '');
  const expected = Buffer.from(
    createHash('sha1').update(`${space}:${token}:${timestamp}`).digest('hex')
  );
  const recent = Number(timestamp) > Date.now() / 1000 - 3600;
  if (!recent || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return reply(403, { error: 'Open this page from the Storyblok editor' });
  }

  // The home hero's preview asks for the posts on its slides, by id, so that
  // ones not published yet can be seen there too.
  if (params.has('posts')) {
    const ids = params.get('posts').split(',').filter((id) => /^[\da-f-]{36}$/i.test(id)).slice(0, 20);
    if (!ids.length) return reply(200, { posts: [] });
    const query = new URLSearchParams({
      token, version: 'draft', by_uuids: ids.join(','), per_page: '20', cv: String(Date.now()),
    });
    const response = await fetch(`${API}/stories?${query}`);
    if (!response.ok) return reply(response.status, { error: 'Storyblok could not find these posts' });
    const { stories } = await response.json();
    return reply(200, {
      posts: stories.map(({ uuid, name, full_slug, content, first_published_at }) => ({
        id: uuid,
        href: `/${full_slug}`,
        title: content.title || name,
        type: postType({ full_slug, content }),
        category: content.category || null,
        date: content.date || goLiveAt(content)?.toISOString() || first_published_at || '',
        summary: content.summary || '',
        video: isVideoPost(content),
        cover: content.cover?.filename ? content.cover : null,
        coverPhone: content.cover_phone?.filename ? content.cover_phone : null,
      })),
    });
  }

  const slug = (params.get('slug') || '').replace(/^\/|\/$/g, '');
  if (!/^[\w-]+(\/[\w-]+)*$/.test(slug)) return reply(400, { error: 'Unknown post' });

  const query = new URLSearchParams({ token, version: 'draft', cv: String(Date.now()) });
  const response = await fetch(`${API}/stories/${slug}?${query}`);
  if (!response.ok) return reply(response.status, { error: 'Storyblok could not find this post' });
  const { story } = await response.json();
  return reply(200, { story });
}
