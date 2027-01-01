// Posts that belong together, such as the parts of one story. Each post says
// which series it is in. Parts go by their Part number, and any without one follow
// by date, oldest first.
import { comingSoon } from "./storyblok.js";

/** Where a part goes, to be sorted as words. `date` is YYYY-MM-DD, and `time` settles ties. */
export function placeOf({ part }, date, time) {
  const number = Number(part);
  const first = Number.isInteger(number) && number > 0 ? `0 ${String(number).padStart(6, "0")}` : "1";
  return `${first} ${String(date || "9").slice(0, 10)} ${time || ""}`;
}

/** The parts of a series in order. `self` is added if it isn't in the list yet. */
export function partsOf(posts, value, self) {
  const parts = posts.filter(({ series }) => series?.value === value);
  if (self && !parts.some(({ href }) => href === self.href)) parts.push(self);
  return parts.sort((a, b) => a.series.at.localeCompare(b.series.at));
}

/**
 * A list with each series as one card, where its newest part would have been. It
 * opens at the first part. A series of one is still just a post.
 */
export function together(posts) {
  const done = new Set();
  return posts.flatMap((post) => {
    const value = post.series?.value;
    const parts = value ? partsOf(posts, value) : [];
    if (parts.length < 2) return [post];
    if (done.has(value)) return [];
    done.add(value);
    const out = parts.filter(({ opens }) => !comingSoon(opens));
    const newest = out.at(-1) || parts[0];
    const pictured = [newest, ...parts].find(({ cover, coverPhone }) => cover || coverPhone) || newest;
    return [
      {
        ...newest,
        id: `series-${value}`,
        href: parts[0].href,
        title: post.series.name,
        summary: parts[0].summary,
        cover: pictured.cover,
        coverPhone: pictured.coverPhone,
        opens: out.length ? undefined : parts[0].opens,
        site: null,
        parts: { out: out.length, total: parts.length },
      },
    ];
  });
}

/** Such as "3 of 5 parts out", or "3 parts" when they all are. */
export const countOf = ({ out, total }) => (out < total ? `${out} of ${total} parts out` : `${total} parts`);
