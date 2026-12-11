import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
  },
  css: {
    lightningcss: { drafts: { customMedia: true } },
    transformer: 'lightningcss',
  },
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^#source\//u, replacement: fileURLToPath(new URL('source/', import.meta.url)) },
    ],
  },
  root: fileURLToPath(new URL('source/client', import.meta.url)),
});
