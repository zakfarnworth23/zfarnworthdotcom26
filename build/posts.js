// Build step for Projects & News: fetches posts from Storyblok, gives the
// pages a list of them, and writes one HTML file per post so each has its own
// address, title and link preview.
import { samplePosts } from './sample-posts.js';

const API = process.env.STORYBLOK_API_URL || 'https://api.storyblok.com/v2/cdn';
const LIVE = process.env.VERCEL_ENV === 'production';

async function fetchPosts(token) {
  const stories = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      token,
      version: LIVE ? 'published' : 'draft',
      starts_with: 'projects/',
      per_page: '100',
      page: String(page),
      cv: String(Date.now()),
    });
    const response = await fetch(`${API}/stories?${query}`);
    // Stop the build rather than publish a site with its posts missing.
    if (!response.ok) throw new Error(`Storyblok answered ${response.status}; posts not loaded`);
    const batch = (await response.json()).stories;
    stories.push(...batch);
    if (batch.length < 100) return stories;
  }
}

export async function loadPosts() {
  const token = process.env.STORYBLOK_TOKEN;
  // Samples never reach the live site.
  const stories = token ? await fetchPosts(token) : LIVE ? [] : samplePosts;
  return stories
    .filter((story) => story.content?.component === 'post' && /^[\w-]+$/.test(story.slug))
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
}

const dateOf = ({ content, first_published_at, created_at }) =>
  (content.date || first_published_at || created_at || '').slice(0, 10);

const summarise = (story) => ({
  slug: story.slug,
  title: story.content.title || story.name,
  type: story.content.type || 'news',
  date: dateOf(story),
  summary: story.content.summary || '',
  cover: story.content.cover?.filename
    ? { filename: story.content.cover.filename, alt: story.content.cover.alt || '' }
    : null,
});

const escapeHtml = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function postHtml(template, story) {
  const { title, summary, cover } = summarise(story);
  const meta = [
    `<title>${escapeHtml(title)} - Zak Farnworth</title>`,
    `<meta name="description" content="${escapeHtml(summary)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(summary)}" />`,
  ];
  if (cover?.filename.startsWith('https://')) {
    meta.push(
      `<meta property="og:image" content="${escapeHtml(cover.filename)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`
    );
  }
  const { name, slug, content } = story;
  const data = JSON.stringify({ name, slug, content, date: dateOf(story) }).replace(/</g, '\\u003c');
  return template
    .replace(/<title>.*?<\/title>/, () => meta.join('\n    '))
    .replace('</body>', () => `  <script type="application/json" id="story">${data}</script>\n  </body>`);
}

export function postPages(posts) {
  const id = 'virtual:posts';
  return {
    name: 'post-pages',
    enforce: 'post',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load: (source) =>
      source === `\0${id}` ? `export default ${JSON.stringify(posts.map(summarise))};` : null,

    generateBundle(_, bundle) {
      const template = bundle['post.html'];
      delete bundle['post.html'];
      for (const story of posts) {
        this.emitFile({
          type: 'asset',
          fileName: `projects/${story.slug}.html`,
          source: postHtml(String(template.source), story),
        });
      }
      if (!posts.length) delete bundle['projects.html'];
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        const story = posts.find(({ slug }) => path === `/projects/${slug}`);
        if (!story) return next();
        const { readFile } = await import('node:fs/promises');
        const template = await readFile('post.html', 'utf8');
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml(req.url, postHtml(template, story)));
      });
    },
  };
}
