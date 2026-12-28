// Whether this is the preview site, which shows drafts behind a password. It
// goes by the branch, so it can't be left unlocked by a missing setting.
// CONTENT=draft turns it on anywhere else, such as when testing locally.
const { CONTENT = '', VERCEL_GIT_COMMIT_REF: branch = '' } = process.env;

export const isPreview = branch === 'preview' || CONTENT.trim().toLowerCase() === 'draft';
