// A newsletter, as blocks. The designer (src/office/) and the email itself are
// both drawn from here, so that they match. Nothing in a block is ever HTML:
// words are kept as pieces, { text, bold, italic, href }, and written out safely.
import { partsOf } from '../src/series.js';
import { comingSoon } from '../src/storyblok.js';
import { escape, FONT, layout, link, office, officeRow, row, story } from './email.js';

const SITE = 'https://www.farnworth.org.uk';
export const MOST_PICTURES = 1_600_000; // characters, for all of them together

/** Backgrounds, by name. */
export const GROUNDS = { white: '#ffffff', grey: '#f5f5f7', blue: '#0a3d8f', black: '#000000' };

/**
 * The colours of each month. `deep` is a background, and `accent` the colour of
 * buttons and links. A `dark` one has its deep colour behind everything.
 */
export const THEMES = {
  january: { deep: '#0a2c73', accent: '#0b57d0' },
  february: { deep: '#16040f', accent: '#ff7d9c', dark: true },
  march: { deep: '#0b5a45', accent: '#0b6b50' },
  april: { deep: '#3b36c9', accent: '#3b36c9' },
  may: { deep: '#04161a', accent: '#4fe0cf', dark: true },
  june: { deep: '#16429f', accent: '#1f58d6' },
  july: { deep: '#a8290f', accent: '#b93414' },
  august: { deep: '#1b0c02', accent: '#ffb640', dark: true },
  september: { deep: '#1c4b5c', accent: '#1c5a70' },
  october: { deep: '#5b1a7a', accent: '#6d2392' },
  november: { deep: '#0a0b16', accent: '#c3a3ea', dark: true },
  december: { deep: '#0c5a3e', accent: '#0c6a48' },
};
const isDark = (ground) => ['blue', 'black', 'deep'].includes(ground);
const SPACES = { none: 0, less: 6, normal: 22, more: 48 };
const SIZES = {
  heading: { small: [30, ''], normal: [46, 'hm'], large: [60, 'hl'] },
  text: { small: [15, ''], normal: [18, ''], large: [22, ''] },
  quote: { small: [20, ''], normal: [26, ''], large: [34, ''] },
};

/** Words with their bold, italic and links. */
export const piecesHtml = (pieces, linkColour = '#0066cc') =>
  pieces
    .map(({ text, bold, italic, href }) => {
      let html = escape(text).replace(/\n/g, '<br>');
      if (bold) html = `<b style="font-weight:600;">${html}</b>`;
      if (italic) html = `<i>${html}</i>`;
      return href ? `<a href="${escape(href)}" style="color:${linkColour};text-decoration:underline;">${html}</a>` : html;
    })
    .join('');

/** What a block of posts can show, and whether it does unless told otherwise. */
export const SHOWN = {
  post: { picture: true, series: true, summary: true, date: true, button: false },
  posts: { picture: true, series: true, summary: false, date: true, button: false },
  series: { picture: true, label: true, list: true, numbers: true, button: true },
};
export const shows = (block, part) => block.show?.[part] ?? SHOWN[block.type]?.[part];

/** The words of a series that can be changed, and the usual ones. */
export const SAYINGS = { label: 'Series', read: 'Read', soon: 'Coming soon', more: 'More to come' };

/** How a button can look. The first of each is the usual one, except for its shape. */
export const BUTTON = {
  look: ['solid', 'outline', 'link'],
  shape: ['square', 'soft', 'round'],
  size: ['normal', 'small', 'large'],
  colour: ['auto', 'blue', 'black', 'grey', 'white'],
};
export const usualShape = (type) => (type === 'button' ? 'round' : 'square');
const BUTTON_COLOURS = { blue: ['#0066cc', '#ffffff'], black: ['#1d1d1f', '#ffffff'], grey: ['#e3e3e8', '#1d1d1f'], white: ['#ffffff', '#1d1d1f'] };
const BUTTON_SIZES = { small: [10, 20, 15], normal: [14, 28, 16], large: [18, 36, 19] };
const CORNERS = { square: 0, soft: 10, round: 99 };

const fillOf = (ground, theme) => (ground === 'deep' ? theme?.deep || GROUNDS.blue : GROUNDS[ground || 'white']);
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [dim, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dim + 0.05);
};

/** The colours a block's button can be seen in on its background, as { name: colour }. */
export const buttonColours = (block, month) =>
  Object.fromEntries(
    Object.entries(BUTTON_COLOURS)
      .filter(([, [face]]) => contrast(face, fillOf(block.ground, THEMES[month])) >= ((block.button?.look || 'solid') === 'solid' ? 1.2 : 4.5))
      .map(([name, [face]]) => [name, face])
  );

// `inner` is HTML. `usual` has the colours to use unless one was chosen.
function buttonHtml(block, { inner, href, usual, month }) {
  const { look = 'solid', shape = usualShape(block.type), size = 'normal', colour = 'auto', wide } = block.button || {};
  const [face, ink] = (buttonColours(block, month)[colour] && BUTTON_COLOURS[colour]) || (look === 'solid' ? [usual.face, usual.ink] : [usual.link]);
  const [tall, across, letters] = BUTTON_SIZES[size];
  const box =
    look === 'link' ? 'padding:4px 0;' : look === 'outline' ? `border:2px solid ${face};border-radius:${CORNERS[shape]}px;padding:${tall - 2}px ${across - 2}px;` : `background:${face};border-radius:${CORNERS[shape]}px;padding:${tall}px ${across}px;`;
  const words = look === 'solid' ? `color:${ink};text-decoration:none;` : `color:${face};text-decoration:${look === 'link' ? 'underline' : 'none'};`;
  return `<table role="presentation" cellpadding="0" cellspacing="0"${wide ? ' width="100%"' : ''}${block.align === 'center' ? ' align="center"' : ''}><tr><td${wide ? ' align="center"' : ''} style="${box}${FONT};font-size:${letters}px;font-weight:500;"><a href="${escape(href)}" style="${words}">${inner}</a></td></tr></table>`;
}

const columns = (cells) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cells.join('')}</tr></table>`;
const missing = '<div style="padding:34px 20px;background:#f5f5f7;border:1px dashed #c7c7cc;text-align:center;font-size:16px;color:#6e6e73;">Choose a post</div>';

// Blocks that share a background run together, without a gap between them.
const groundOf = (block) => block && (block.type === 'picture' && block.wide ? 'picture' : block.ground || 'white');
export const around = (blocks, at) => ({ above: groundOf(blocks[at - 1]), below: groundOf(blocks[at + 1]) });

/** The parts of a series in order. `out` says whether anyone can read it yet. */
export const partsIn = (posts, value) =>
  value ? partsOf(posts, value).map((part, at) => ({ ...part, number: at + 1, out: !part.draft && !comingSoon(part.opens) })) : [];

// "Part 1 of 2" for a post in a series, counted as visitors to the site see it.
function partOf(post, posts) {
  const parts = partsIn(posts, post.series?.value).filter(({ draft, url }) => !draft || url === post.url);
  const at = parts.findIndex(({ url }) => url === post.url);
  return at < 0 ? undefined : `Part ${at + 1}${parts.length > 1 ? ` of ${parts.length}` : ''}`;
}

/** Every series there is, as { value: name }. */
export const seriesNames = (posts) => Object.fromEntries(posts.filter(({ series }) => series).map(({ series }) => [series.value, series.name]));

/** What to say of parts that aren't out: nothing, that there are more, or their titles. */
const AHEAD = ['none', 'number', 'title'];

/** What a series' button says unless told otherwise. */
export function usualWords(block, posts) {
  if (block.type !== 'series') return 'Read more';
  const out = partsIn(posts, block.series).filter((part) => part.out);
  return block.to === 'link' ? 'Read more' : block.to === 'newest' && out.length > 1 ? `Read part ${out.at(-1).number}` : 'Start with part 1';
}

function seriesBlock(block, posts, { dark, usual, month }) {
  const all = partsIn(posts, block.series);
  if (!all.length) return missing.replace('a post', 'a series');
  // It can't be sent before one part is out, so until then it is shown with the first.
  const parts = all.some((part) => part.out) ? all : all.map((part, at) => ({ ...part, out: !at }));
  const out = parts.filter((part) => part.out);
  const shown = parts.filter((part) => part.out || (block.ahead || 'number') !== 'none');
  const go = (block.to === 'newest' ? out.at(-1) : out[0]) || parts[0];
  const say = (name) => escape(block.say?.[name] || SAYINGS[name]);
  const pictured = shows(block, 'picture') && [go, ...out, ...parts].find(({ image }) => image);
  const [strong, soft, faint, line] = dark ? ['#ffffff', '#dbe6fb', '#b9cdf3', 'rgba(255,255,255,0.35)'] : ['#1d1d1f', '#424245', '#6e6e73', '#d2d2d7'];
  const rows = shown.map((part) => {
    const title = part.out || block.ahead === 'title' ? escape(part.title) : say('more');
    const edge = `border-top:1px solid ${line};padding:13px 0;font-size:17px;line-height:1.35;text-align:left;`;
    return `<tr>${shows(block, 'numbers') ? `<td width="30" valign="top" style="${edge}color:${faint};">${part.number}</td>` : ''}<td valign="top" style="${edge}color:${part.out ? strong : faint};">${part.out ? link(part.url, title, `color:${strong};`) : title}</td><td align="right" valign="top" style="${edge}text-align:right;padding-left:14px;font-size:14px;white-space:nowrap;color:${faint};">${part.out ? link(part.url, say('read'), `color:${usual.link};`) : say('soon')}</td></tr>`;
  });
  const label = shows(block, 'label') ? `\n<div style="padding-top:20px;font-size:13px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${faint};">${say('label')}</div>` : '';
  const button = shows(block, 'button')
    ? `<div style="padding-top:8px;">${buttonHtml(block, { inner: escape(block.button?.words || usualWords(block, posts)), href: (block.to === 'link' && safeLink(block.button?.href)) || go.url, usual, month })}</div>`
    : '';
  return `${pictured ? `<a href="${escape(go.url)}"><img src="${escape(pictured.image)}" width="552" alt="${escape(pictured.alt || '')}" style="display:block;width:100%;height:auto;border:0;"></a>` : ''}${label}
<div style="padding-top:${label || !pictured ? 8 : 20}px;padding-bottom:18px;font-size:28px;line-height:1.16;font-weight:600;letter-spacing:-0.03em;">${link(go.url, escape(block.say?.title || go.series.name), `color:${strong};`)}</div>
${shows(block, 'list') ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${FONT};color:${soft};">${rows.join('')}</table>` : ''}${button}`;
}

/**
 * One block, as a row of the email. `posts` is the site's own list. `source`
 * turns a picture into the address the email uses for it, and `above` and
 * `below` are the backgrounds of its neighbours.
 */
export function blockRow(block, posts, { source = (src) => src, theme: month, above, below } = {}) {
  const theme = THEMES[month];
  const { type, align = 'left', ground = 'white', space = 'normal' } = block;
  const dark = isDark(ground);
  const colour = dark ? '#ffffff' : '#1d1d1f';
  const coloured = ground !== 'white';
  const fill = fillOf(ground, theme);
  const pads = `padding-top:${(above ? above !== ground : coloured) ? 32 : 14}px;padding-bottom:${SPACES[space] + (coloured && below !== ground ? 16 : 0)}px;`;
  const style = `background:${fill};color:${colour};text-align:${align};${pads}`;
  const linkColour = dark ? (theme?.dark && ground === 'deep' ? theme.accent : '#ffffff') : theme && !theme.dark ? theme.accent : '#0066cc';
  const words = (css, name = '') =>
    `<div data-edit${name && ` class="${name}"`} style="margin:0;word-break:break-word;${css}">${piecesHtml(block.words, linkColour)}</div>`;

  const [face, ink] = theme?.dark ? [theme.accent, '#111111'] : dark ? ['#ffffff', theme?.deep || '#0a3d8f'] : [theme?.accent || '#0066cc', '#ffffff'];
  const usual = { face, ink, link: linkColour };
  if (type === 'heading') {
    const [size, name] = SIZES.heading[block.size || 'normal'];
    return row(words(`font-size:${size}px;line-height:1.05;font-weight:600;letter-spacing:-0.042em;`, name), style);
  }
  if (type === 'text') return row(words(`font-size:${SIZES.text[block.size || 'normal'][0]}px;line-height:1.6;`), style);
  if (type === 'quote') {
    const by = block.by ? `<div style="padding-top:14px;font-size:15px;color:${dark ? '#dbe6fb' : '#6e6e73'};">${escape(block.by)}</div>` : '';
    const bar = align === 'left' ? `border-left:4px solid ${dark ? '#ffffff' : '#2f89c3'};padding-left:22px;` : '';
    return row(`<div style="${bar}">${words(`font-size:${SIZES.quote[block.size || 'normal'][0]}px;line-height:1.3;font-weight:500;letter-spacing:-0.025em;`)}${by}</div>`, style);
  }
  if (type === 'button') {
    const inner = `<span data-edit="plain" style="display:inline-block;min-width:20px;${block.button?.look === 'link' ? 'text-decoration:underline;' : ''}">${piecesHtml(block.words.map(({ text }) => ({ text })))}</span>`;
    return row(buttonHtml(block, { inner, href: block.href || SITE, usual, month }), style);
  }
  if (type === 'line') return row(`<div style="border-top:1px solid ${dark ? 'rgba(255,255,255,0.4)' : '#d2d2d7'};font-size:0;line-height:0;">&nbsp;</div>`, style);
  if (type === 'picture') {
    const image = block.src
      ? `<img src="${escape(source(block.src))}" width="${block.wide ? 640 : 552}" alt="${escape(block.alt || '')}" style="display:block;width:100%;height:auto;border:0;">`
      : missing.replace('Choose a post', 'Choose a picture');
    const inner = block.href && block.src ? `<a href="${escape(block.href)}">${image}</a>` : image;
    return block.wide
      ? `<tr><td style="padding:0 0 ${SPACES[space]}px;background:${fill};">${inner}</td></tr>`
      : row(inner, style);
  }
  const find = (url) => posts.find((post) => post.url === url);
  const card = (post, look, { image, ...rest } = post) => {
    const own = type === 'post' ? block.say : undefined;
    const href = (type === 'post' && safeLink(block.button?.href)) || post.url;
    const button = shows(block, 'button') ? `<div style="padding-top:18px;">${buttonHtml(block, { inner: escape(block.button?.words || usualWords(block, posts)), href, usual, month })}</div>` : '';
    return story(
      { ...rest, ...(shows(block, 'picture') && { image }), ...(own?.title && { title: own.title }), ...(own?.summary && { summary: own.summary }) },
      { ...look, dark, summary: shows(block, 'summary'), date: shows(block, 'date'), part: shows(block, 'series') ? partOf(post, posts) : undefined, button }
    );
  };
  if (type === 'post') {
    const post = find(block.url);
    if (!post) return row(missing, style);
    if (block.look !== 'side' || !post.image || !shows(block, 'picture')) return row(card(post, { width: 552, size: 28 }), style);
    const { image, ...rest } = post;
    return row(
      columns([
        `<td class="half" width="38%" valign="top" style="padding:0 22px 0 0;"><a href="${escape(post.url)}"><img src="${escape(image)}" width="200" alt="${escape(post.alt || '')}" style="display:block;width:100%;height:auto;border:0;"></a></td>`,
        `<td class="half" valign="top" style="padding:0;"><div style="margin-top:-18px;">${card(post, { size: 21 }, rest)}</div></td>`,
      ]),
      style
    );
  }
  if (type === 'series') return row(seriesBlock(block, posts, { dark, usual, month }), style);
  if (type === 'posts') {
    const urls = block.urls || [];
    const pairs = [];
    for (let at = 0; at < urls.length; at += 2) {
      const cells = [at, at + 1].map((one) => {
        const post = find(urls[one]);
        return `<td class="half" width="50%" valign="top" style="padding:0 ${one % 2 ? '0 0 12px' : '12px 0 0'};">${post ? card(post, { width: 264, size: 20 }) : one < urls.length ? missing : ''}</td>`;
      });
      pairs.push(`<div class="pair" style="${at ? 'padding-top:30px;' : ''}">${columns(cells)}</div>`);
    }
    return row(pairs.join(''), style);
  }
  return '';
}

const long = (time) => new Date(time).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'Europe/London' });
const month = (date) => date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' });

// These two can't be taken out in the designer: every newsletter has to say who
// it is from and how to leave.
export const topRow = (date = new Date(), theme) => {
  const top = office(month(date)).replace('padding-top:28px;', 'padding-top:28px;padding-bottom:24px;');
  return THEMES[theme]?.dark ? top.replace('padding-bottom:24px;', `padding-bottom:24px;background:${THEMES[theme].deep};`).replace('color:#000000;', 'color:#ffffff;').replace('color:#6e6e73;', 'color:#c9c9d0;') : top;
};
export const endRow = ({ confirmed, leave = '#' }) =>
  row(
    `${confirmed ? `You asked for this newsletter on ${long(confirmed)}.<br>` : ''}${link(leave, 'Unsubscribe', 'color:#ffffff;text-decoration:underline;')} &nbsp;&nbsp; ${link(`${SITE}/privacy`, 'Privacy', 'color:#ffffff;text-decoration:underline;')}<br>From the ${link(`${SITE}/office-of-zak-farnworth`, 'Office of Zak Farnworth', 'color:#ffffff;text-decoration:underline;')}, contact@farnworth.org.uk`,
    'background:#000000;color:#a1a1a6;padding-top:32px;padding-bottom:24px;font-size:14px;line-height:1.75;'
  );

/** Where a reader's first name goes, in the words of a newsletter. */
export const NAME = '[name]';
// Without a name, "Hello [name]," becomes "Hello," and "[name], hello" "Hello".
function fillIn(pieces, name) {
  if (!pieces.some(({ text }) => text.includes(NAME))) return pieces;
  if (name) return pieces.map((piece) => ({ ...piece, text: piece.text.replaceAll(NAME, name) }));
  const filled = pieces.map((piece) => ({ ...piece }));
  filled.forEach((piece, at) => {
    while (piece.text.includes(NAME)) {
      const where = piece.text.indexOf(NAME);
      const before = piece.text.slice(0, where);
      let after = piece.text.slice(where + NAME.length);
      const opens = /(^|\n)$/.test(before) && (before || at === 0);
      if (opens) after = after.replace(/^[,\s]*(\p{L}?)/u, (_, letter) => letter.toUpperCase());
      piece.text = before.replace(/ $/, '') + after;
      // The space may belong to the piece before, such as when the name is bold.
      if (!before && at) filled[at - 1].text = filled[at - 1].text.replace(/ $/, '');
    }
  });
  return filled.filter(({ text }) => text);
}
const inWords = (text, name) => fillIn([{ text }], name).map((piece) => piece.text).join('');

/** A newsletter for someone with this first name, or with none. */
export const personal = (issue, name) => ({
  ...issue,
  subject: inWords(issue.subject || '', name) || 'News from Zak Farnworth',
  preview: inWords(issue.preview || '', name),
  blocks: issue.blocks.map((block) => (block.words ? { ...block, words: fillIn(block.words, name) } : block)),
});

/** The whole email. Uploaded pictures go along with it, as `attachments`. */
export function newsletter({ posts, confirmed, leave, date, name, from, ...issue }) {
  const { subject, preview, theme, blocks } = personal(issue, name);
  const attachments = [];
  const source = (src) => {
    const [, type, data] = /^data:(image\/(?:jpeg|png));base64,(.*)$/s.exec(src) || [];
    if (!data) return src;
    const known = attachments.find((one) => one.data === data);
    if (known) return `cid:${known.cid}`;
    const cid = `picture-${attachments.length + 1}@farnworth.org.uk`;
    attachments.push({ name: `picture-${attachments.length + 1}.${type === 'image/png' ? 'png' : 'jpg'}`, type, data, cid });
    return `cid:${cid}`;
  };
  const rows = [topRow(date, theme), ...blocks.map((block, at) => blockRow(block, posts, { source, theme, ...around(blocks, at) })), officeRow(from), endRow({ confirmed, leave })];
  return { subject, html: layout({ preview: escape(preview || ''), title: escape(subject), rows }), attachments };
}

const wrong = (message) => Object.assign(new Error(message), { plain: true });
const oneOf = (value, options, usual) => (options.includes(value) ? value : usual);
const short = (value, most) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, most) : '');

/** A link that is safe to put in an email, or null. */
export function safeLink(typed) {
  const text = String(typed || '').trim();
  if (!text || text.length > 1000) return null;
  const whole = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : /^[^\s/@]+@[^\s/@]+\.[a-z]+$/i.test(text) ? `mailto:${text}` : `https://${text}`;
  try {
    const url = new URL(whole);
    if (url.protocol === 'mailto:') return url.href;
    return url.protocol === 'https:' && url.hostname.includes('.') && !url.username ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Rebuilds a newsletter from only the parts that are allowed, as it came from a
 * browser. Throws an error with `plain` set, and words that Zak can act on.
 */
export function checkIssue(issue, posts) {
  const subject = short(issue?.subject, 150);
  if (!subject) throw wrong('Please give the email a subject.');
  if (!Array.isArray(issue.blocks) || !issue.blocks.length) throw wrong('The newsletter is empty. Add a block first.');
  if (issue.blocks.length > 40) throw wrong('That is more than 40 blocks. Please take some out.');
  const theme = oneOf(issue.theme, Object.keys(THEMES), null);
  let pictures = 0;
  const wordsOf = (block, name) => {
    const words = (Array.isArray(block.words) ? block.words : [])
      .slice(0, 400)
      .filter((piece) => typeof piece?.text === 'string' && piece.text)
      .map((piece) => {
        const href = piece.href ? safeLink(piece.href) : null;
        if (piece.href && !href) throw wrong(`The link on “${short(piece.text, 40)}” doesn't look right. It should start with https://`);
        return { text: piece.text.replace(/\r/g, '').slice(0, 6000), ...(piece.bold === true && { bold: true }), ...(piece.italic === true && { italic: true }), ...(href && { href }) };
      });
    if (!words.some(({ text }) => text.trim())) throw wrong(`One ${name} block is empty. Fill it in, or delete it.`);
    if (words.reduce((sum, { text }) => sum + text.length, 0) > 8000) throw wrong(`One ${name} block is too long.`);
    return words;
  };
  const linkOf = (block, what, needed) => {
    if (!block.href && !needed) return {};
    const href = safeLink(block.href);
    if (!href) throw wrong(`${what} needs a link that starts with https://`);
    return { href };
  };
  const known = (url) => {
    if (!posts.some((post) => post.url === url)) throw wrong('One block has no post chosen, or its post is no longer on the site.');
    return url;
  };

  // Only what was changed is kept, so that the rest can follow along.
  const partsShown = ({ type, show }) => Object.fromEntries(Object.keys(SHOWN[type]).filter((part) => typeof show?.[part] === 'boolean').map((part) => [part, show[part]]));
  const ownWords = ({ say }, most) => Object.fromEntries(Object.entries(most).map(([name, length]) => [name, short(say?.[name], length)]).filter(([, words]) => words));
  const buttonOf = ({ button }, { words = true, href } = {}) => ({
    ...Object.fromEntries(Object.entries(BUTTON).filter(([name, options]) => options.includes(button?.[name])).map(([name]) => [name, button[name]])),
    ...(button?.wide === true && { wide: true }),
    ...(words && short(button?.words, 60) && { words: short(button.words, 60) }),
    ...(href && linkOf({ href: button?.href }, 'The button', href === 'needed')),
  });

  const blocks = issue.blocks.map((block) => {
    const look = {
      align: oneOf(block?.align, ['left', 'center'], 'left'),
      ground: oneOf(block?.ground, [...Object.keys(GROUNDS), ...(theme ? ['deep'] : [])], 'white'),
      space: oneOf(block?.space, Object.keys(SPACES), 'normal'),
    };
    const size = oneOf(block?.size, ['small', 'normal', 'large'], 'normal');
    switch (block?.type) {
      case 'heading':
      case 'text':
        return { type: block.type, ...look, size, words: wordsOf(block, block.type) };
      case 'quote':
        return { type: 'quote', ...look, size, words: wordsOf(block, 'quote'), by: short(block.by, 120) };
      case 'button':
        return { type: 'button', ...look, words: wordsOf(block, 'button').map(({ text }) => ({ text: text.replace(/\n/g, ' ') })), ...linkOf(block, 'The button', true), button: buttonOf(block, { words: false }) };
      case 'line':
        return { type: 'line', ...look };
      case 'picture': {
        const src = typeof block.src === 'string' ? block.src : '';
        if (!src) throw wrong('One picture block has no picture.');
        if (!posts.some((post) => post.image === src)) {
          // The first letters show that it really is a JPEG or PNG.
          if (!/^data:image\/(jpeg;base64,\/9j\/|png;base64,iVBORw0KGgo)[A-Za-z\d+/]*={0,2}$/.test(src)) throw wrong("One of the pictures didn't work. Please choose it again.");
          pictures += src.length;
          if (pictures > MOST_PICTURES) throw wrong('The pictures are too big altogether. Please take one out.');
        }
        return { type: 'picture', ...look, src, alt: short(block.alt, 300), wide: block.wide === true, ...linkOf(block, 'The picture') };
      }
      case 'post':
        return { type: 'post', ...look, url: known(block.url), look: oneOf(block.look, ['large', 'side'], 'large'), show: partsShown(block), say: ownWords(block, { title: 150, summary: 400 }), button: buttonOf(block, { href: shows(block, 'button') && 'maybe' }) };
      case 'series':
        if (!partsIn(posts, block.series).length) throw wrong('One series block has no series chosen.');
        return { type: 'series', ...look, series: block.series, ahead: oneOf(block.ahead, AHEAD, 'number'), to: oneOf(block.to, ['first', 'newest', 'link'], 'first'), show: partsShown(block), say: ownWords(block, { title: 150, label: 40, read: 30, soon: 30, more: 60 }), button: buttonOf(block, { href: block.to === 'link' && shows(block, 'button') && 'needed' }) };
      case 'posts':
        // Cards that were left empty are closed up.
        return { type: 'posts', ...look, urls: [...new Set((Array.isArray(block.urls) ? block.urls : []).slice(0, 6).filter(Boolean))].map(known), show: partsShown(block), button: buttonOf(block) };
      default:
        throw wrong('One block is of a kind this page does not know. Refresh and try again.');
    }
  });
  if (blocks.some(({ type, urls }) => type === 'posts' && !urls.length)) throw wrong('One block of posts has none chosen.');
  return { subject, preview: short(issue.preview, 150), ...(theme && { theme }), blocks };
}
