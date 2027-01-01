// Facts about where the site is running and what is set up for it.
const { VERCEL_GIT_COMMIT_REF: branch = '' } = process.env;
const STAGE = 'https://stage.farnworth.org.uk';
/** Where drafts can be read, with the password. */
export const PREVIEW = 'https://preview.farnworth.org.uk';

export const SITE = 'https://www.farnworth.org.uk';

/** The live site itself, rather than a test site or someone's computer. */
export const isLive = branch === 'main';

/** A test site, such as stage. Search engines are asked to leave those out. */
export const isTestSite = Boolean(branch) && branch !== 'main';

/**
 * Whether the contact form (api/contact.js) can be used: Microsoft 365 to send
 * with, and Cloudflare Turnstile to keep bots out. It never runs without both.
 */
export const canSendMail = [
  'M365_TENANT_ID', 'M365_CLIENT_ID', 'M365_CLIENT_SECRET', 'M365_MAILBOX',
  'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY',
].every((name) => process.env[name]);

/**
 * Whether the newsletter is on. It has a switch of its own, as it also needs a
 * list to be allowed in the mailbox. See README.md.
 */
export const canSendNews = canSendMail && (process.env.NEWSLETTER || '').trim().toLowerCase() === 'on';

/** The site that links in emails go to. */
export const HOME = process.env.HOME_URL || (isTestSite ? STAGE : SITE);

/**
 * Zak's own pages, for letters and the newsletter, are only on stage. They are
 * left out of the other sites altogether, so there is nothing there to find.
 * All the sites share one mailbox, so everything still arrives in one place.
 */
export const hasOffice = !branch || branch === 'stage';
export const OFFICE = process.env.HOME_URL || STAGE;
