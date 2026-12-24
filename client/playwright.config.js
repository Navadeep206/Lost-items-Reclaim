import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4317',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'PORT=4318 CLIENT_ORIGIN=http://127.0.0.1:4317 node ../server/e2e-server.js',
      url: 'http://127.0.0.1:4318/health',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command:
        'API_PROXY_TARGET=http://127.0.0.1:4318 npm run dev -- --host 127.0.0.1 --port 4317 --strictPort',
      url: 'http://127.0.0.1:4317',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
