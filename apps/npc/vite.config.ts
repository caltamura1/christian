import { defineConfig } from 'vite';

// Served from tallwall.tech/npc/ (same S3 bucket and CloudFront as the main site).
export default defineConfig({
  base: '/npc/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
