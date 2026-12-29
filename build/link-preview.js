// Reads the headline, summary and picture that a web page offers for link
// previews. Runs at build time. Many sites refuse, so nothing depends on it.
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text) =>
  text
    .replace(/&#(x?)([\da-f]+);/gi, (_, hex, code) => {
      const point = parseInt(code, hex ? 16 : 10);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    })
    .replace(/&(\w+);/g, (all, name) => entities[name] ?? all)
    .replace(/\s+/g, ' ')
    .trim();

export function readPreview(html, pageUrl) {
  const found = {};
  for (const [tag] of html.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attrs = {};
    for (const [, name, a, b] of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[name.toLowerCase()] = a ?? b;
    }
    const key = (attrs.property || attrs.name || '').toLowerCase();
    if (key && attrs.content && !(key in found)) found[key] = decode(attrs.content);
  }
  let image;
  try {
    image = new URL(found['og:image'] || found['twitter:image'], pageUrl);
  } catch {
    // No picture, or not a real address.
  }
  return {
    title: found['og:title'] || found['twitter:title'],
    summary: found['og:description'] || found.description,
    site: found['og:site_name'],
    image: image?.protocol === 'https:' ? image.href : undefined,
  };
}

export async function linkPreview({ url, site }) {
  // LinkedIn does not allow its pages to be read this way.
  if (site === 'LinkedIn') return null;
  try {
    const response = await fetch(url, {
      headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 (compatible; LinkPreview/1.0)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('html')) return null;
    return readPreview(await response.text(), response.url || url);
  } catch {
    return null;
  }
}

/** Swaps LinkedIn's short share address for the full one it leads to. */
export async function expandLink(text = '') {
  const [, path] = (text || '').trim().match(/^(?:https?:\/\/)?lnkd\.in(\/[\w/-]+)/i) || [];
  if (!path) return text;
  try {
    const response = await fetch(`https://lnkd.in${path}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    const target = new URL(response.headers.get('location'));
    return /(^|\.)linkedin\.com$/.test(target.hostname) ? target.origin + target.pathname : text;
  } catch {
    return text;
  }
}
