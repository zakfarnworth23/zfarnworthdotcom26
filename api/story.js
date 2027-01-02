// Gives the Storyblok editor a draft post to show on /preview. Runs on Vercel,
// so the Storyblok token never reaches the browser. Only answers requests that
// carry the signature Storyblok adds when it opens the page in its editor.
import { createHash, timingSafeEqual } from 'node:crypto';
import { askStoryblok } from '../build/storyblok-api.js';
import { detailsOf } from '../src/photos.js';
import { placeOf } from '../src/series.js';
import { cardPictures, goLiveAt, isVideoPost, opensAt, postType } from '../src/storyblok.js';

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
    const response = await askStoryblok('stories', { token, version: 'draft', by_uuids: ids.join(','), per_page: '20' });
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
        ...cardPictures(content),
      })),
    });
  }

  // The other parts of a series, so that drafts can be seen in their places too.
  if (params.has('series')) {
    const value = params.get('series');
    if (!/^[\w .-]{1,100}$/.test(value)) return reply(400, { error: 'Unknown series' });
    const [found, names] = await Promise.all([
      askStoryblok('stories', { token, version: 'draft', per_page: '100', 'filter_query[series][in]': value }),
      askStoryblok('datasource_entries', { token, datasource: 'series', per_page: '1000' }),
    ]);
    if (!found.ok || !names.ok) return reply(502, { error: 'Storyblok could not find this series' });
    const name = (await names.json()).datasource_entries.find((entry) => entry.value === value)?.name;
    const posts = (await found.json()).stories.filter(({ full_slug, content }) => content.component === 'post' && /^(projects|news)\//.test(full_slug));
    return reply(200, {
      name: name || null,
      parts: posts.map(({ name: own, full_slug, content, first_published_at, created_at }) => ({
        href: `/${full_slug}`,
        title: content.title || own,
        draft: !first_published_at,
        opens: opensAt(content)?.toISOString(),
        series: { value, at: placeOf(content, content.date || goLiveAt(content)?.toISOString() || first_published_at || created_at, first_published_at || created_at) },
      })),
    });
  }

  const slug = (params.get('slug') || '').replace(/^\/|\/$/g, '');
  if (!/^[\w-]+(\/[\w-]+)*$/.test(slug)) return reply(400, { error: 'Unknown post' });

  const [response, names] = await Promise.all([
    askStoryblok(`stories/${slug}`, { token, version: 'draft', resolve_assets: '1' }),
    askStoryblok('datasource_entries', { token, datasource: 'profiles', per_page: '1000' }),
  ]);
  if (!response.ok) return reply(response.status, { error: 'Storyblok could not find this post' });
  const { story, assets } = await response.json();
  const entries = names.ok ? (await names.json()).datasource_entries : [];
  return reply(200, { story, photos: detailsOf(assets), profiles: Object.fromEntries(entries.map(({ name, value }) => [value, name])) });
}
