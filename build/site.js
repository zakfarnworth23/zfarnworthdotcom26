// Facts about where the site is running and what is set up for it.
const { VERCEL_GIT_COMMIT_REF: branch = '' } = process.env;

export const SITE = 'https://www.farnworth.org.uk';

/** A test site, such as stage. Search engines are asked to leave those out. */
export const isTestSite = Boolean(branch) && branch !== 'main';

/** Whether Microsoft 365 is set up for the contact form (api/contact.js). */
export const canSendMail = ['M365_TENANT_ID', 'M365_CLIENT_ID', 'M365_CLIENT_SECRET', 'M365_MAILBOX'].every(
  (name) => process.env[name]
);
