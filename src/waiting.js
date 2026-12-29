import { readTime } from "./storyblok.js";

// What each choice on the "Waiting page" in Storyblok covers, by data-page.
const covers = {
  home: ["home"],
  about: ["about"],
  projects: ["projects", "post"],
};

/** When the wait is over, or null if it lasts until switched off. */
export const opensAt = (waiting) => readTime(waiting?.opens);

export const coversAll = (waiting) => Boolean(waiting?.pages?.includes("all"));

/**
 * Whether visitors get the waiting page instead of this one. The Cookies page
 * always stays open, and so does what the Storyblok editor shows.
 */
export function isWaiting(waiting, page, path, posts, now = Date.now()) {
  if (!waiting?.enabled || page === "cookies" || page === "preview") return false;
  const opens = opensAt(waiting);
  if (opens && opens <= now) return false;
  if (coversAll(waiting) || waiting.pages?.some((name) => covers[name]?.includes(page))) return true;
  const at = path.replace(/\/$/, "");
  return posts.some(({ id, href }) => waiting.posts?.includes(id) && href === at);
}
