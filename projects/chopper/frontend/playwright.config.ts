import { defineConfig } from '@playwright/test';

/**
 * End-to-end test against the running Docker Compose stack:
 *   docker compose up -d   (from the repository root)
 *   npm run e2e
 * Uses the locally installed Microsoft Edge (channel "msedge"); override with E2E_BROWSER_CHANNEL=chrome.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:8081',
    channel: process.env['E2E_BROWSER_CHANNEL'] ?? 'msedge',
    headless: true,
    screenshot: 'only-on-failure',
  },
});
