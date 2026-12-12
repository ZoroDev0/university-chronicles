import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests against the REAL stack: Angular dev server (proxy) → Spring Boot API → PostgreSQL.
 * Start both servers first (see docs/development/local-development.md), then: npm run e2e
 * E2E_BASE_URL overrides the target; E2E_CHANNEL selects an installed browser (default: chrome).
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e-results/artifacts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { outputFolder: './e2e-results/report', open: 'never' }]],
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4200',
    channel: process.env['E2E_CHANNEL'] ?? 'chrome',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
