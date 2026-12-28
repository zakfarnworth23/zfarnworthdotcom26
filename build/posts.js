// Build step for Projects & News: fetches posts from Storyblok, gives the
// pages a list of them, and writes one HTML file per post so each has its own
// address, title and link preview.
import { expandLink, linkPreview } from './link-preview.js';
import { heroSlides } from '../src/hero.js';
import { cardPictures, goLiveAt, isVideoPost, postType, readLink } from '../src/storyblok.js';

const API = process.env.STORYBLOK_API_URL || 'https://api.storyblok.com/v2/cdn';

// The Storyblok folders that hold posts. Each is also the start of the address.
const FOLDERS = ['projects', 'news'];

async function fetchPosts(token, folder) {
  const stories = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      token,
      // Drafts only show in the Storyblok editor (api/story.js).
      version: 'published',
      starts_with: `${folder}/`,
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

// The list of categories kept in Storyblok, as { value: name }.
async function fetchCategories(token) {
  const query = new URLSearchParams({ token, datasource: 'categories', per_page: '1000', cv: String(Date.now()) });
  const response = await fetch(`${API}/datasource_entries?${query}`);
  if (response.status === 404) return {}; // not set up yet
  if (!response.ok) throw new Error(`Storyblok answered ${response.status}; categories not loaded`);
  const entries = (await response.json()).datasource_entries || [];
  return Object.fromEntries(entries.map(({ name, value }) => [value, name]));
}

// The "Home hero" page: whether featured posts are on, and which. Null if it
// has not been set up or published.
async function fetchHero(token) {
  const query = new URLSearchParams({ token, version: 'published', cv: String(Date.now()) });
  const response = await fetch(`${API}/stories/home-hero?${query}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Storyblok answered ${response.status}; home hero not loaded`);
  const content = (await response.json()).story?.content;
  return content?.component === 'home_hero' ? content : null;
}

export async function loadPosts() {
  const token = process.env.STORYBLOK_TOKEN;
  // Without a token the site still builds, just with no Projects section.
  const stories = token
    ? (await Promise.all(FOLDERS.map((folder) => fetchPosts(token, folder)))).flat()
    : [];
  const categories = token ? await fetchCategories(token) : {};
  const hero = token ? await fetchHero(token) : null;
  const all = stories.filter(
    (story) => story.content?.component === 'post' && /^[\w-]+(\/[\w-]+)+$/.test(story.full_slug)
  );
  // Posts with a "Go live at" time still to come are left out. The timer in
  // .github/workflows/scheduled-posts.yml rebuilds the site when one is due.
  const now = Date.now();
  const waiting = all.map(({ content }) => goLiveAt(content)).filter((time) => time > now).sort((a, b) => a - b);
  const posts = all
    .filter(({ content }) => !(goLiveAt(content) > now))
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  const loaded = await Promise.all(
    posts.map(async (story) => {
      const content = {
        ...story.content,
        link: await expandLink(story.content.link),
        body: await Promise.all(
          (story.content.body || []).map(async (blok) =>
            blok.component === 'linkedin' ? { ...blok, link: await expandLink(blok.link) } : blok
          )
        ),
      };
      const link = readLink(content.link);
      return { ...story, content, link, preview: link && (await linkPreview(link)), category: categories[content.category] || null };
    })
  );
  return { posts: loaded, categories, hero, next: waiting[0]?.toISOString() ?? null };
}

// A post that is only a link to another site has no page of its own; its card
// goes straight there. LinkedIn posts do get a page, which shows the post.
const linksAway = ({ link, content }) => Boolean(link && !link.embed && !content.body?.length);

// The day of a moment in UK time, as YYYY-MM-DD.
const ukDay = (time) => new Date(time).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

// When a post first appeared: when it was published, or its later go-live time.
const appearedAt = ({ content, first_published_at }) => {
  const times = [first_published_at, goLiveAt(content)].filter(Boolean).map((time) => new Date(time));
  return times.length ? new Date(Math.max(...times)) : null;
};

const dateOf = (story) =>
  story.content.date?.slice(0, 10) || ukDay(appearedAt(story) || story.created_at || Date.now());

// The moment a post first appeared. If its Date box names another day,
// only that day is known, so no time is given.
const publishedAt = (story) => {
  const time = appearedAt(story);
  return time && ukDay(time) === dateOf(story) ? time.toISOString() : dateOf(story);
};

// A card that only links away borrows the linked page's words where Storyblok
// has none. A post with its own page always goes by its own.
const summarise = (story) => {
  const pictures = cardPictures(story.content);
  // A link's own picture is better than none.
  if (!pictures.cover && !pictures.coverPhone && story.preview?.image) {
    pictures.cover = { filename: story.preview.image, alt: '' };
  }
  return {
    id: story.uuid,
    video: isVideoPost(story.content),
    href: linksAway(story) ? story.link.url : `/${story.full_slug}`,
    site: story.link ? story.preview?.site || story.link.site : null,
    title: story.content.title || (linksAway(story) && story.preview?.title) || story.name,
    type: postType(story),
    category: story.category && { value: story.content.category, name: story.category },
    date: dateOf(story),
    summary: story.content.summary || (linksAway(story) && story.preview?.summary) || '',
    ...pictures,
  };
};

const escapeHtml = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The words of a post, for a description when it has no summary.
const wordsIn = (node) =>
  node?.type === 'hard_break' ? ' ' : node?.text ?? (node?.content || []).map(wordsIn).join(node?.type === 'paragraph' ? '' : ' ');

function describe({ content }, summary) {
  const words = content.body?.filter(({ component }) => component === 'text').map((block) => wordsIn(block.content));
  const text = (summary || words?.join(' ') || '').replace(/\s+/g, ' ').trim();
  return text.length > 200 ? `${text.slice(0, 200).replace(/\s+\S*$/, '')}…` : text;
}

// Link previews are wide, so send a picture already cropped to that shape,
// around the focus point if one is set.
function shareImage({ filename, focus }) {
  if (!filename.startsWith('https://a.storyblok.com/') || /\.(svg|gif)$/i.test(filename)) return filename;
  const focal = /^\d+x\d+:\d+x\d+$/.test(focus || '') ? `:focal(${focus})` : '';
  return `${filename}/m/1200x630/filters${focal}:format(jpeg):quality(80)`;
}

function postHtml(template, story) {
  const { title, summary, cover: wide, coverPhone } = summarise(story);
  // Shared links show the post's cover, or else whatever its card shows.
  const cover = story.content.cover?.filename ? story.content.cover : wide || coverPhone;
  const description = escapeHtml(describe(story, summary));
  const meta = [
    `<title>${escapeHtml(title)} - Zak Farnworth</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="author" content="Office of Zak Farnworth" />`,
    `<meta property="og:site_name" content="Zak Farnworth" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="article:published_time" content="${escapeHtml(publishedAt(story))}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${description}" />`,
  ];
  if (story.category) meta.push(`<meta property="article:section" content="${escapeHtml(story.category)}" />`);
  if (cover?.filename.startsWith('https://')) {
    meta.push(
      `<meta property="og:image" content="${escapeHtml(shareImage(cover))}" />`,
      `<meta property="og:image:alt" content="${escapeHtml(cover.alt || title)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`
    );
  }
  const { name, full_slug } = story;
  // The page shows the same headline and summary as its card.
  const content = { ...story.content, title, summary };
  const data = JSON.stringify({ name, full_slug, content, date: dateOf(story) }).replace(/</g, '\\u003c');
  return template
    .replace(/<title>.*?<\/title>/, () => meta.join('\n    '))
    .replace('</body>', () => `  <script type="application/json" id="story">${data}</script>\n  </body>`);
}

export function postPages({ posts, categories, hero, next }) {
  const id = 'virtual:posts';
  return {
    name: 'post-pages',
    enforce: 'post',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load: (source) =>
      source === `\0${id}` ? `export const categories = ${JSON.stringify(categories)};
export const hero = ${JSON.stringify(hero)};
export default ${JSON.stringify(posts.map(summarise))};` : null,

    generateBundle(_, bundle) {
      const template = bundle['post.html'];
      delete bundle['post.html'];
      for (const story of posts.filter((post) => !linksAway(post))) {
        this.emitFile({
          type: 'asset',
          fileName: `${story.full_slug}.html`,
          source: postHtml(String(template.source), story),
        });
      }
      if (!posts.length) delete bundle['projects.html'];
      // Black from the very first moment, so the slideshow has no white flash
      // before it fades in.
      if (heroSlides(hero, posts.map(summarise)).length) {
        const home = bundle['index.html'];
        home.source = String(home.source)
          .replace(
            '</head>',
            '  <style>#root:empty { position: fixed; inset: 0; background: #000; }</style>\n  </head>'
          )
          .replace('<body class="', '<body class="black-edges ')
          // src/components/Layout.jsx puts these back once past the picture.
          .replace(/(name="theme-color" content=")([^"]+)"/g, '$1#000000" data-usual="$2"');
      }
      // Only the time, so nothing about the post itself is given away.
      this.emitFile({ type: 'asset', fileName: 'schedule.json', source: JSON.stringify({ next }) });
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        const story = posts.find((post) => !linksAway(post) && path === `/${post.full_slug}`);
        if (!story) return next();
        const { readFile } = await import('node:fs/promises');
        const template = await readFile('post.html', 'utf8');
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml(req.url, postHtml(template, story)));
      });
    },
  };
}
