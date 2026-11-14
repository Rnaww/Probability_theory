import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
export default defineConfig({
  base: '/Probability_theory/',
  plugins: [react()],
  define: { __INTRO_VIDEO__: JSON.stringify(existsSync('public/videos/intro.mp4')) },
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    chunkSizeWarningLimit: 1300,
    rollupOptions: { output: { manualChunks: { motion: ['framer-motion'] } } },
  },
});
