import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { loadPosts, postPages, previewPages } from './build/posts.js';
import { isPreview } from './build/preview.js';
import { seo, visits } from './build/seo.js';
import { canSendMail, canSendNews, hasOffice, isTestSite } from './build/site.js';

export default defineConfig(async () => ({
  plugins: [
    react(),
    seo(),
    visits(),
    // The preview site loads its content as each page opens. See api/content.js.
    isPreview ? previewPages() : postPages(await loadPosts()),
  ],
  // The live site only shows the contact form once it can send.
  define: {
    __CONTACT_FORM__: JSON.stringify(canSendMail || isTestSite),
    __NEWSLETTER__: JSON.stringify(canSendNews),
    __OFFICE__: JSON.stringify(hasOffice),
  },
  appType: 'mpa',
  build: {
    rollupOptions: {
      // One HTML file per page. Add new pages here. post.html is the template
      // for every post, and preview.html is what the Storyblok editor shows.
      input: ['index.html', 'about.html', 'projects.html', 'news.html', 'cookies.html', 'search.html', 'office-of-zak-farnworth.html', 'newsletter.html', 'privacy.html', '404.html', 'post.html', 'preview.html',
        // Zak's own pages, which are only on stage.
        ...(hasOffice ? ['letter.html', 'office.html'] : [])],
    },
  },
}));
