import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: {
    outDir: '../glyph-nova-website',
    // Preserve user-added files; Vite replaces its generated index/assets in place.
    emptyOutDir: false,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
});
