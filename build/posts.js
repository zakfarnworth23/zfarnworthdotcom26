// Build step for Projects & News: fetches posts from Storyblok, gives the
// pages a list of them, and writes one HTML file per post so each has its own
// address, title and link preview.
import { expandLink, linkPreview } from './link-preview.js';
import { heroSlides } from '../src/hero.js';
import { cardPictures, expiresAt, goLiveAt, isVideoPost, postType, readLink, readTime } from '../src/storyblok.js';

const API = process.env.STORYBLOK_API_URL || 'https://api.storyblok.com/v2/cdn';

// The Storyblok folders that hold posts. Each is also the start of the address.
const FOLDERS = ['projects', 'news'];

async function fetchPosts(token, folder, version) {
  const stories = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      token,
      version,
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

// One of the single pages of settings, such as "Home hero". Null if it has not
// been set up or published.
async function fetchSettings(token, version, slug, component) {
  const query = new URLSearchParams({ token, version, cv: String(Date.now()) });
  const response = await fetch(`${API}/stories/${slug}?${query}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Storyblok answered ${response.status}; ${slug} not loaded`);
  const { story } = await response.json();
  return story?.content?.component === component ? { ...story.content, asked: story.published_at } : null;
}

// What the "Website updates" page asks for, for the timer in
// .github/workflows/website-updates.yml. Null if nothing is planned.
function readUpdate(page) {
  if (!['launch', 'back'].includes(page?.action) || !page.asked) return null;
  // Goes into a commit message, so it is kept to one plain line.
  const name = (page.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return {
    action: page.action,
    when: readTime(page.when)?.toISOString() ?? null,
    asked: page.asked,
    name,
    version: page.action === 'back' && /^[\da-f]{40}$/.test(page.version) ? page.version : null,
  };
}

const fetchAll = async (token, version) =>
  (await Promise.all(FOLDERS.map((folder) => fetchPosts(token, folder, version)))).flat();

// Content without the marks that Storyblok only adds for its editor.
const plain = (content) => JSON.stringify(content, (key, value) => (key === '_editable' ? undefined : value));

/**
 * Everything the site shows. Normally that is what has been published. With
 * `drafts`, for the preview site (api/content.js), it is the latest saved
 * version of everything, each post with a `status` if visitors can't see it.
 */
export async function loadPosts({ drafts = false } = {}) {
  const token = process.env.STORYBLOK_TOKEN;
  // Without a token the site still builds, just with no Projects section.
  const version = drafts ? 'draft' : 'published';
  const [stories, categories, hero, about, waitingPage, updates, live] = token
    ? await Promise.all([
        fetchAll(token, version),
        fetchCategories(token),
        fetchSettings(token, version, 'home-hero', 'home_hero'),
        fetchSettings(token, version, 'about-page', 'about_page'),
        fetchSettings(token, version, 'waiting-page', 'waiting_page'),
        drafts ? null : fetchSettings(token, version, 'website-updates', 'website_updates'),
        drafts ? fetchAll(token, 'published') : [],
      ])
    : [[], {}, null, null, null, null, []];
  const all = stories.filter(
    (story) => story.content?.component === 'post' && /^[\w-]+(\/[\w-]+)+$/.test(story.full_slug)
  );
  // Posts are left out before their "Go live at" time and after their "Expires
  // at" one. The timer in .github/workflows/scheduled-posts.yml rebuilds the
  // site when either is due.
  const now = Date.now();
  const waiting = all
    .filter(({ content }) => !hasExpired(content, now))
    .flatMap(({ content }) => [goLiveAt(content), expiresAt(content)])
    .filter((time) => time > now)
    .sort((a, b) => a - b);
  const posts = all
    .filter(({ content }) => drafts || !(goLiveAt(content) > now || hasExpired(content, now)))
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
      // The preview site loads this on every visit, so it only looks up the
      // linked pages it can't do without.
      const look = link && (!drafts || linksAway({ link, content }));
      return {
        ...story,
        content,
        link,
        preview: look ? await linkPreview(link) : null,
        category: categories[content.category] || null,
        status: drafts ? statusOf(story, live, now) : undefined,
      };
    })
  );
  return {
    posts: loaded, categories, hero, about, waiting: waitingPage, next: waiting[0]?.toISOString() ?? null, update: readUpdate(updates),
  };
}

const hasExpired = (content, now) => {
  const time = expiresAt(content);
  return Boolean(time) && time <= now;
};

// Why visitors can't see a post, or can't see its latest version yet.
function statusOf(story, live, now) {
  const shown = live.find(({ uuid }) => uuid === story.uuid);
  if (!shown) return 'Draft';
  if (hasExpired(shown.content, now)) return 'Expired';
  if (goLiveAt(shown.content) > now) return 'Scheduled';
  return plain(shown.content) === plain(story.content) ? undefined : 'Changed';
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
    status: story.status,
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

/** What the pages need, as sent to the preview site by api/content.js. */
export function siteContent({ posts, categories, hero, about, waiting }) {
  return {
    posts: posts.map(summarise),
    categories,
    hero,
    about,
    waiting,
    stories: Object.fromEntries(
      posts.map((story) => {
        const { title, summary, status } = summarise(story);
        const { name, full_slug, content } = story;
        return [`/${full_slug}`, { name, full_slug, status, content: { ...content, title, summary }, date: dateOf(story) }];
      })
    ),
  };
}

/**
 * For the preview site: pages with no content of their own, which load it from
 * api/content.js each time they are opened, before anything else runs.
 */
export function previewPages() {
  const id = 'virtual:posts';
  return {
    name: 'preview-pages',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load: (source) =>
      source === `\0${id}`
        ? `const { posts = [], categories = {}, hero = null, about = null, waiting = null } = window.__content || {};\nexport { categories, hero, about, waiting };\nexport default posts;`
        : null,
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' },
      { tag: 'script', attrs: { src: '/api/content' }, injectTo: 'head' },
    ],
  };
}

export function postPages({ posts, categories, hero, about, waiting, next, update }) {
  const id = 'virtual:posts';
  return {
    name: 'post-pages',
    enforce: 'post',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load: (source) =>
      source === `\0${id}` ? `export const categories = ${JSON.stringify(categories)};
export const hero = ${JSON.stringify(hero)};
export const about = ${JSON.stringify(about)};
export const waiting = ${JSON.stringify(waiting)};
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
      // For the timers. Only times, so nothing about the post is given away.
      this.emitFile({ type: 'asset', fileName: 'schedule.json', source: JSON.stringify({ next, update }) });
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
