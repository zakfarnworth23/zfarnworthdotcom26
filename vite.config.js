import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { loadPosts, postPages, previewPages } from './build/posts.js';

// The preview site shows drafts, loaded as each page opens. See api/content.js.
const drafts = process.env.CONTENT === 'draft';

export default defineConfig(async () => ({
  plugins: [react(), drafts ? previewPages() : postPages(await loadPosts())],
  appType: 'mpa',
  build: {
    rollupOptions: {
      // One HTML file per page. Add new pages here. post.html is the template
      // for every post, and preview.html is what the Storyblok editor shows.
      input: ['index.html', 'about.html', 'projects.html', 'cookies.html', 'post.html', 'preview.html'],
    },
  },
}));
