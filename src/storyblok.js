// Small helpers for content that comes from Storyblok.

/** Only lets ordinary links through, never javascript: and the like. */
export const safeUrl = (url = "") =>
  /^(https?:|mailto:|tel:|\/|#|data:image\/)/i.test(url || "") ? url : undefined;

export const linkUrl = (link) => {
  if (!link) return undefined;
  if (link.linktype === "email") return `mailto:${link.email || link.url}`;
  if (link.linktype === "story") {
    const slug = link.story?.full_slug || link.cached_url || link.href || "";
    return `/${slug.replace(/^\/|\/$/g, "")}`;
  }
  return safeUrl(link.url || link.cached_url);
};

/** Attributes that let the Storyblok editor match a block to its place on the page. */
export function editable(blok) {
  const match = blok._editable?.match(/^<!--#storyblok#(.*)-->$/);
  if (!match) return {};
  const options = JSON.parse(match[1]);
  return {
    "data-blok-c": JSON.stringify(options),
    "data-blok-uid": `${options.id}-${options.uid}`,
  };
}

/** Image attributes, with smaller versions for phones when Storyblok hosts it. */
export function imageProps(asset, sizes = "100vw") {
  const src = safeUrl(asset?.filename);
  if (!src) return null;
  const alt = asset.alt || "";
  if (!src.startsWith("https://a.storyblok.com/") || /\.(svg|gif)$/i.test(src)) return { src, alt };
  const [, width, height] = src.match(/\/(\d+)x(\d+)\//) || [];
  const at = (w) => `${src}/m/${w}x0/filters:quality(80)`;
  return {
    src: at(1600),
    srcSet: [640, 1080, 1600, 2400].map((w) => `${at(w)} ${w}w`).join(", "),
    sizes,
    alt,
    ...(width && { width, height }),
  };
}

/** Anything in the News folder is news, even if its Type was left on Project. */
export const postType = ({ full_slug, content }) =>
  content.type === "project" && full_slug?.startsWith("news/") ? "news" : content.type || "news";

const siteNames = {
  "linkedin.com": "LinkedIn",
  "lnkd.in": "LinkedIn",
  "bbc.co.uk": "BBC",
  "bbc.com": "BBC",
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  "github.com": "GitHub",
  "x.com": "X",
  "medium.com": "Medium",
};

/**
 * What a post's Link box points to: { url, site, embed? }, or null if empty.
 * `embed` is LinkedIn's own address for showing that post inside a page.
 */
export function readLink(text) {
  // Also copes with LinkedIn's whole embed code, or a missing https://
  let address = (text || "").match(/<iframe[^>]*\ssrc="([^"]+)"/i)?.[1] || (text || "").trim();
  if (address && !/^[a-z][a-z\d+.-]*:/i.test(address)) address = `https://${address}`;
  let url;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return null;

  const host = url.hostname.replace(/^www\./, "");
  const known = Object.keys(siteNames).find((name) => host === name || host.endsWith(`.${name}`));
  const link = { url: url.href, site: siteNames[known] || host };
  if (link.site === "LinkedIn") {
    const [, kind, id] =
      url.pathname.replace(/%3A/gi, ":").match(/(activity|share|ugcPost)[:-](\d{10,})/i) || [];
    if (id) {
      const urn = `urn:li:${{ activity: "activity", share: "share", ugcpost: "ugcPost" }[kind.toLowerCase()]}:${id}`;
      link.embed = `https://www.linkedin.com/embed/feed/update/${urn}`;
      link.url = `https://www.linkedin.com/feed/update/${urn}/`;
    }
  }
  return link;
}

export const typeNames = { project: "Project", news: "News", announcement: "Announcement" };

export const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
