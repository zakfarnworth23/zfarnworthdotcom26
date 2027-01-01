import { isLive, isTestSite, SITE } from './site.js';

// Pages with no address of their own for search engines to list.
const UNLISTED = ['post', 'preview', '404', 'search', 'letter', 'office', 'newsletter'];

// Counts visits with Vercel Web Analytics, which uses no cookies. Only the page
// is sent, without what follows the "?", such as words typed in a search.
// Opening the site once at /?uncounted leaves this browser out from then on.
const COUNT = `(function(){var s=location.search,last,mine=function(){try{return localStorage.getItem("uncounted")}catch(e){}};
try{if(s==="?uncounted")localStorage.setItem("uncounted","1");if(s==="?counted")localStorage.removeItem("uncounted")}catch(e){}
window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
window.va("beforeSend",function(e){if(mine())return null;var url=e.url.split(/[?#]/)[0];if(e.type==="pageview"){if(url===last)return null;last=url}return Object.assign({},e,{url:url})})})()`;

export function visits() {
  return {
    name: 'visits',
    transformIndexHtml: (_, { path }) =>
      isLive && !/^\/(preview|letter|office|newsletter)\.html$/.test(path)
        ? [
            { tag: 'script', children: COUNT, injectTo: 'head' },
            { tag: 'script', attrs: { defer: true, src: '/_vercel/insights/script.js' }, injectTo: 'head' },
          ]
        : [],
  };
}

/** Tells search engines each page's real address, and to skip the test sites. */
export function seo() {
  return {
    name: 'seo',
    transformIndexHtml(_, { path }) {
      const page = path.replace(/^\/|\.html$/g, '');
      const tags = [];
      if (isTestSite || ['preview', '404', 'search', 'letter', 'office', 'newsletter'].includes(page)) {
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
