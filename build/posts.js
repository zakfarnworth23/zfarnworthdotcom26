// Build step for Projects & News: fetches posts from Storyblok, gives the
// pages a list of them, and writes one HTML file per post so each has its own
// address, title and link preview.
import { authorOf } from '../src/author.js';
import { expandLink, linkPreview } from './link-preview.js';
import { askStoryblok } from './storyblok-api.js';
import { SITE } from './site.js';
import { heroSlides } from '../src/hero.js';
import { detailsOf, withDetails } from '../src/photos.js';
import { isOwnPage, pageTitle } from '../src/own-page.js';
import { placeOf } from '../src/series.js';
import { cardPictures, expiresAt, goLiveAt, isVideoPost, opensAt, postType, readLink } from '../src/storyblok.js';

// The Storyblok folders that hold posts. Each is also the start of the address.
const FOLDERS = ['projects', 'news'];

// Everything in the space, all together: Storyblok only answers a few requests a
// second, so the fewer the better.
async function fetchStories(token, version) {
  const stories = [];
  for (let page = 1; ; page++) {
    const response = await askStoryblok('stories', { token, version, per_page: '100', page: String(page), resolve_assets: '1' });
    // Stop the build rather than publish a site with its posts missing.
    if (!response.ok) throw new Error(`Storyblok answered ${response.status}; posts not loaded`);
    const { stories: batch, assets } = await response.json();
    const details = detailsOf(assets);
    stories.push(...batch.map((story) => ({ ...story, content: withDetails(story.content, details) })));
    if (batch.length < 100) return stories;
  }
}

const isPost = ({ content, full_slug }) =>
  content?.component === 'post' &&
  FOLDERS.some((folder) => full_slug.startsWith(`${folder}/`)) &&
  /^[\w-]+(\/[\w-]+)+$/.test(full_slug);

// One of the single pages of settings, such as "Home hero". Null if it
// has not been set up or published.
function settings(stories, slug, component) {
  const content = stories.find(({ full_slug }) => full_slug === slug)?.content;
  return content?.component === component ? content : null;
}

// A list kept in Storyblok, such as the categories, as { value: name }.
async function fetchNames(token, datasource) {
  const response = await askStoryblok('datasource_entries', { token, datasource, per_page: '1000' });
  if (response.status === 404) return {}; // not set up yet
  if (!response.ok) throw new Error(`Storyblok answered ${response.status}; ${datasource} not loaded`);
  const entries = (await response.json()).datasource_entries || [];
  return Object.fromEntries(entries.map(({ name, value }) => [value, name]));
}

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
  const [stories, categories, seriesNames, profiles, live] = token
    ? await Promise.all([
        fetchStories(token, version),
        fetchNames(token, 'categories'),
        fetchNames(token, 'series'),
        fetchNames(token, 'profiles'),
        drafts ? fetchStories(token, 'published') : [],
      ])
    : [[], {}, {}, {}, []];
  const hero = settings(stories, 'home-hero', 'home_hero');
  const about = settings(stories, 'about-page', 'about_page');
  const newsPage = settings(stories, 'news-page', 'news_page');
  const office = settings(stories, 'office-page', 'office_page');
  // Left out altogether while it is switched off.
  const saved = settings(stories, 'welcome-screen', 'welcome_screen');
  const welcome = saved?.enabled ? saved : null;
  const all = stories.filter(isPost);
  // Posts are left out before their "Go live at" time, unless they count down in
  // public, and after their "Expires at" one. The timer in
  // .github/workflows/scheduled-posts.yml rebuilds the site when either is due.
  // Countdowns need no rebuild: they open by themselves, in PostView.jsx.
  const now = Date.now();
  const waiting = all
    .filter(({ content }) => !hasExpired(content, now))
    .flatMap(({ content }) => [isHidden(content, now) && goLiveAt(content), expiresAt(content)])
    .filter((time) => time > now)
    .sort((a, b) => a - b);
  const posts = all
    .filter(({ content }) => drafts || !(isHidden(content, now) || hasExpired(content, now)))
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
        series: seriesNames[content.series] || null,
        author: authorOf(content, profiles),
        status: drafts ? statusOf(story, live, now) : undefined,
      };
    })
  );
  const ownPages = stories.filter(isOwnPage).map((story) => ({ ...story, status: drafts ? statusOf(story, live, now) : undefined }));
  return { posts: loaded, ownPages, categories, seriesNames, hero, about, newsPage, office, welcome, next: waiting[0]?.toISOString() ?? null };
}

// A post that is only a link has no page for a countdown to be on.
const isHidden = (content, now) =>
  goLiveAt(content) > now && !(opensAt(content) && !linksAway({ link: readLink(content.link), content }));

const hasExpired = (content, now) => {
  const time = expiresAt(content);
  return Boolean(time) && time <= now;
};

// Why visitors can't see a post, or can't see its latest version yet.
function statusOf(story, live, now) {
  const shown = live.find(({ uuid }) => uuid === story.uuid);
  if (!shown) return 'Draft';
  if (hasExpired(shown.content, now)) return 'Expired';
  if (isHidden(shown.content, now)) return 'Scheduled';
  if (opensAt(shown.content) > now) return 'Counting down';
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
    opens: linksAway(story) ? undefined : opensAt(story.content)?.toISOString(),
    href: linksAway(story) ? story.link.url : `/${story.full_slug}`,
    site: story.link ? story.preview?.site || story.link.site : null,
    title: story.content.title || (linksAway(story) && story.preview?.title) || story.name,
    type: postType(story),
    category: story.category && { value: story.content.category, name: story.category },
    // `at` is for putting its parts in order.
    series: story.series ? { value: story.content.series, name: story.series, at: placeOf(story.content, dateOf(story), appearedAt(story)?.toISOString() || story.created_at) } : undefined,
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

// All the words of a post, for the Search page. A post still counting down
// keeps its own to itself.
const searchWords = ({ content }) =>
  opensAt(content) > Date.now()
    ? ''
    : [{ text: content.facts }, ...(content.body || [])]
        // Steps and questions have their own words inside.
        .flatMap((block) => [block, ...(Array.isArray(block.items) ? block.items : [])])
        .flatMap(({ text, content: rich, heading, caption, title, items, by, label, note, points, question, answer, value }) => [value, text, rich, heading, caption, title, items, by, label, note, points, question, answer])
        .map((part) => (typeof part === 'string' ? part : part?.type ? wordsIn(part) : ''))
        .join(' ').replace(/\s+/g, ' ').trim();

const wordsByPage = (posts, ownPages) =>
  Object.fromEntries([...posts.map((story) => [summarise(story).href, searchWords(story)]), ...ownPages.map((page) => [`/${page.full_slug}`, searchWords(page)])]);

// A page made from blocks, as the Search page lists it.
const asResult = (page) => ({ href: `/${page.full_slug}`, title: pageTitle(page), summary: page.content.intro || '' });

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

// A post as the emails show it.
function inBrief(story) {
  const { title, summary, date, opens, href, cover, coverPhone } = summarise(story);
  const image = cover || coverPhone;
  return {
    title, summary, date, opens,
    url: href.startsWith('/') ? SITE + href : href,
    image: image?.filename.startsWith('https://') ? shareImage(image) : null,
    alt: image?.alt,
  };
}

/**
 * For the newsletter: `newest`, the posts from the site's latest.json, and then
 * any others, drafts included. `draft` is true for those that visitors can't open
 * at the moment, and `series` says which one a post is part of.
 */
export async function allPosts(newest) {
  const token = process.env.STORYBLOK_TOKEN;
  if (!token) return newest;
  const [stories, names] = await Promise.all([fetchStories(token, 'draft'), fetchNames(token, 'series')]);
  const mine = stories
    .filter(isPost)
    .filter(({ content }) => !linksAway({ link: readLink(content.link), content }))
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)))
    .map((story) => ({ ...story, link: null, series: names[story.content.series] || null }))
    .map((story) => ({ ...inBrief(story), series: summarise(story).series }));
  const known = newest.map((post) => ({ ...post, series: mine.find(({ url }) => url === post.url)?.series }));
  const others = mine.filter(({ url }) => !known.some((post) => post.url === url)).slice(0, 30);
  // Asking the site itself is the only sure way to know what is out.
  const checked = await Promise.all(
    others.map(async (post) => {
      const address = (process.env.LIVE_URL || SITE) + post.url.slice(SITE.length);
      const there = await fetch(address, { method: 'HEAD', signal: AbortSignal.timeout(5000) }).catch(() => null);
      return there?.ok ? post : { ...post, draft: true };
    })
  );
  return [...known, ...checked];
}

// A page's own title, link preview and content, put into the template.
function fill(template, { title, description, address, tags = [], cover, story }) {
  const meta = [
    `<title>${escapeHtml(title)} - Zak Farnworth</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${SITE}/${address}" />`,
    `<meta name="author" content="Office of Zak Farnworth" />`,
    `<meta property="og:site_name" content="Zak Farnworth" />`,
    ...tags,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
  ];
  if (cover?.filename?.startsWith('https://')) {
    meta.push(
      `<meta property="og:image" content="${escapeHtml(shareImage(cover))}" />`,
      `<meta property="og:image:alt" content="${escapeHtml(cover.alt || title)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`
    );
  }
  const data = JSON.stringify(story).replace(/</g, '\\u003c');
  return template
    .replace(/<title>.*?<\/title>/, () => meta.join('\n    '))
    .replace('</body>', () => `  <script type="application/json" id="story">${data}</script>\n  </body>`);
}

function postHtml(template, story) {
  const { title, summary, cover: wide, coverPhone } = summarise(story);
  const tags = [
    `<meta property="og:type" content="article" />`,
    `<meta property="article:published_time" content="${escapeHtml(publishedAt(story))}" />`,
  ];
  if (story.category) tags.push(`<meta property="article:section" content="${escapeHtml(story.category)}" />`);
  const { name, full_slug } = story;
  return fill(template, {
    title,
    description: describe(story, summary),
    address: full_slug,
    tags,
    // Shared links show the post's cover, or else whatever its card shows.
    cover: story.content.cover?.filename ? story.content.cover : wide || coverPhone,
    // The page shows the same headline and summary as its card.
    story: { name, full_slug, content: { ...story.content, title, summary }, date: dateOf(story), author: story.author },
  });
}

function pageHtml(template, page) {
  const { name, full_slug, content } = page;
  const cover = [content.photo, content.photo_phone].find((photo) => photo?.filename);
  return fill(template, { title: pageTitle(page), description: describe(page, content.intro), address: full_slug, tags: [`<meta property="og:type" content="website" />`], cover, story: { name, full_slug, content } });
}

/** What the pages need, as sent to the preview site by api/content.js. */
export function siteContent({ posts, ownPages, categories, seriesNames, hero, about, newsPage, office, welcome }) {
  return {
    posts: posts.map(summarise),
    ownPages: ownPages.map(asResult),
    categories,
    seriesNames,
    hero,
    about,
    newsPage,
    office,
    welcome,
    words: wordsByPage(posts, ownPages),
    stories: Object.fromEntries([
      ...ownPages.map(({ name, full_slug, status, content }) => [`/${full_slug}`, { name, full_slug, status, content }]),
      ...posts.map((story) => {
        const { title, summary, status } = summarise(story);
        const { name, full_slug, content } = story;
        return [`/${full_slug}`, { name, full_slug, status, content: { ...content, title, summary }, date: dateOf(story), author: story.author }];
      }),
    ]),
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
        ? `const { posts = [], ownPages = [], categories = {}, seriesNames = {}, hero = null, about = null, newsPage = null, office = null, welcome = null } = window.__content || {};\nexport { ownPages, categories, seriesNames, hero, about, newsPage, office, welcome };\nexport default posts;`
        : null,
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' },
      { tag: 'script', attrs: { src: '/api/content' }, injectTo: 'head' },
    ],
  };
}

export function postPages({ posts, ownPages, categories, seriesNames, hero, about, newsPage, office, welcome, next }) {
  const id = 'virtual:posts';
  return {
    name: 'post-pages',
    enforce: 'post',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load: (source) =>
      source === `\0${id}` ? `export const ownPages = ${JSON.stringify(ownPages.map(asResult))};
export const categories = ${JSON.stringify(categories)};
export const seriesNames = ${JSON.stringify(seriesNames)};
export const hero = ${JSON.stringify(hero)};
export const about = ${JSON.stringify(about)};
export const newsPage = ${JSON.stringify(newsPage)};
export const office = ${JSON.stringify(office)};
export const welcome = ${JSON.stringify(welcome)};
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
      for (const page of ownPages) {
        this.emitFile({ type: 'asset', fileName: `${page.full_slug}.html`, source: pageHtml(String(template.source), page) });
      }
      if (!posts.length) delete bundle['projects.html'];
      if (!posts.some((story) => postType(story) !== 'project')) delete bundle['news.html'];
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
      this.emitFile({ type: 'asset', fileName: 'search.json', source: JSON.stringify(wordsByPage(posts, ownPages)) });
      // For the contact form's thank-you, and the newsletter (build/email.js).
      const newest = posts.slice(0, 12).map(inBrief);
      this.emitFile({ type: 'asset', fileName: 'latest.json', source: JSON.stringify(newest) });
      // The addresses for search engines to look at.
      const addresses = [
        ...['index', 'about', 'projects', 'news', 'office-of-zak-farnworth', 'privacy', 'cookies'].filter((page) => bundle[`${page}.html`]).map((page) => ({ at: page === 'index' ? '' : page })),
        ...[...ownPages, ...posts.filter((post) => !linksAway(post))].map(({ full_slug, published_at }) => ({ at: full_slug, changed: published_at })),
      ];
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses
          .map(({ at, changed }) => `  <url><loc>${SITE}/${at}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ''}</url>`)
          .join('\n')}\n</urlset>\n`,
      });
      // Only the time, so nothing about the post itself is given away.
      this.emitFile({ type: 'asset', fileName: 'schedule.json', source: JSON.stringify({ next }) });
    },

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0];
        const story = posts.find((post) => !linksAway(post) && path === `/${post.full_slug}`);
        const page = ownPages.find(({ full_slug }) => path === `/${full_slug}`);
        if (!story && !page) return next();
        const { readFile } = await import('node:fs/promises');
        const template = await readFile('post.html', 'utf8');
        res.setHeader('Content-Type', 'text/html');
        res.end(await server.transformIndexHtml(req.url, page ? pageHtml(template, page) : postHtml(template, story)));
      });
    },
  };
}
