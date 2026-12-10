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
  root: fileURLToPath(new URL('source/client', import.meta.url)),
});
