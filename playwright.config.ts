import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
    baseURL: 'http://127.0.0.1:4173/Probability_theory/',
  },
  webServer: {
    command: process.env.CI ? 'npm run preview -- --port 4173' : 'npm run dev -- --port 4173',
    url: 'http://127.0.0.1:4173/Probability_theory/',
    reuseExistingServer: !process.env.CI,
  },
  timeout: 60000,
});
