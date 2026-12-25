import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  appType: 'mpa',
  build: {
    rollupOptions: {
      // One HTML file per page. Add new pages here.
      input: ['index.html', 'about.html'],
    },
  },
});
