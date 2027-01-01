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
  // The focus point set in Storyblok ("left x top:right x bottom", in pixels)
  // stays in view when the picture is cropped.
  const [, w, h] = src.match(/\/(\d+)x(\d+)\//) || [];
  const [, x1, y1, x2, y2] = (asset.focus || "").match(/^(\d+)x(\d+):(\d+)x(\d+)$/) || [];
  const at100 = (a, b, size) => `${Math.min(100, Math.round(((+a + +b) / 2 / size) * 100))}%`;
  const style =
    x1 && w > 0 && h > 0 ? { objectPosition: `${at100(x1, x2, w)} ${at100(y1, y2, h)}` } : undefined;
  if (!src.startsWith("https://a.storyblok.com/") || /\.(svg|gif)$/i.test(src)) return { src, alt, style };
  const at = (w) => `${src}/m/${w}x0/filters:quality(80)`;
  return {
    src: at(1600),
    srcSet: [640, 1080, 1600, 2400].map((w) => `${at(w)} ${w}w`).join(", "),
    sizes,
    alt,
    style,
    ...(w && { width: w, height: h }),
  };
}

// Storyblok keeps times in UTC, without saying so.
export function readTime(text) {
  if (!text) return null;
  const time = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(text) ? text : `${text.trim().replace(" ", "T")}Z`);
  return Number.isNaN(time.getTime()) ? null : time;
}

/** When a post is scheduled for, or null. */
export const goLiveAt = ({ go_live }) => readTime(go_live);

/** When a post comes off the site, or null if it stays. */
export const expiresAt = ({ expires }) => readTime(expires);

/** When a video unlocks, or null if it always plays. */
export const unlocksAt = ({ unlocks }) => readTime(unlocks);

/**
 * When a post that counts down in public opens, or null. Such a post is on the
 * site before its go-live time, with a countdown in place of its content.
 */
export const opensAt = (content) => (content.countdown ? goLiveAt(content) : null);

/** A label for a post that is still counting down, by its opening time. */
export const comingSoon = (opens) => (opens && Date.parse(opens) > Date.now() ? "Coming soon" : null);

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

export const typeNames = { project: "Project", news: "News", announcement: "Announcement", article: "Article" };

const picture = (asset) =>
  asset?.filename ? { filename: asset.filename, alt: asset.alt || "", focus: asset.focus || "" } : null;

/**
 * The pictures for a post's card: its own card images, or else its covers. The
 * two sets are never mixed on one card unless one of them is missing.
 */
export function cardPictures({ card_image, card_image_phone, cover, cover_phone }) {
  const wide = picture(card_image);
  return {
    cover: wide || picture(cover),
    coverPhone: picture(card_image_phone) || (wide ? null : picture(cover_phone)),
  };
}

// Opens with a video, or with a short introduction and then one.
export const isVideoPost = ({ body }) => (body || []).slice(0, 2).some(({ component }) => component === "video");

export const formatDate = (date) =>
  date
    ? new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

/** The words for a link to a post's original, by the site it is on. */
export const seeOn = (site) =>
  `${site === "LinkedIn" ? "View" : ["YouTube", "Vimeo"].includes(site) ? "Watch" : "Read"} on ${site}`;
