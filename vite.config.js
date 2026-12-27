import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { loadPosts, postPages } from './build/posts.js';

export default defineConfig(async () => ({
  plugins: [react(), postPages(await loadPosts())],
  appType: 'mpa',
  build: {
    rollupOptions: {
      // One HTML file per page. Add new pages here. post.html is the template
      // for every post, and preview.html is what the Storyblok editor shows.
      input: ['index.html', 'about.html', 'projects.html', 'cookies.html', 'post.html', 'preview.html'],
    },
  },
}));
