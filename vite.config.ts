import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Offline-first: no CDNs, no external fonts, no remote assets.
// The PWA plugin is added in Phase 7; the base path stays relative so the
// build can be hosted in a sub-folder.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
});
