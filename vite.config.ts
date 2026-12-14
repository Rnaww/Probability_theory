import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
  base: '/Probability_theory/',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    chunkSizeWarningLimit: 1300,
    rollupOptions: { output: { manualChunks: { motion: ['framer-motion'] } } },
  },
});
