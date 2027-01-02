// Pages put together from blocks in Storyblok ("Web page"). Each is at the address
// Storyblok gives it, straight after the domain: /things-i-use.

// Addresses the site uses itself, and Storyblok's pages of settings.
const TAKEN = [
  "index", "home", "about", "projects", "news", "search", "cookies", "privacy", "newsletter", "office-of-zak-farnworth",
  "letter", "office", "post", "preview", "404", "api", "assets", "email", "templates",
  "home-hero", "about-page", "news-page", "office-page", "welcome-screen",
];

/** Why a page can't be at this address, in words for Zak, or null if it can. */
export function addressProblem(slug = "") {
  if (slug.includes("/")) return "This page is in a folder, so it won't show on the site. Move it out of the folder in Content.";
  if (!/^[\w-]+$/.test(slug)) return "This address can only have letters, numbers and dashes. Change the slug in Config.";
  if (TAKEN.includes(slug.toLowerCase())) return `The site already uses /${slug}, so this page won't show. Change the slug in Config.`;
  return null;
}

export const isOwnPage = ({ content, full_slug }) => content?.component === "web_page" && !addressProblem(full_slug);
export const pageTitle = ({ content, name }) => content.title?.trim() || name;
