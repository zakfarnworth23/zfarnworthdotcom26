import { isTestSite, SITE } from './site.js';

// Pages with no address of their own for search engines to list.
const UNLISTED = ['post', 'preview', '404', 'search'];

/** Tells search engines each page's real address, and to skip the test sites. */
export function seo() {
  return {
    name: 'seo',
    transformIndexHtml(_, { path }) {
      const page = path.replace(/^\/|\.html$/g, '');
      const tags = [];
      if (isTestSite || ['preview', '404', 'search'].includes(page)) {
        tags.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' });
      }
      if (!UNLISTED.includes(page)) {
        const href = `${SITE}/${page === 'index' ? '' : page}`;
        tags.push({ tag: 'link', attrs: { rel: 'canonical', href }, injectTo: 'head' });
      }
      return tags;
    },
  };
}
