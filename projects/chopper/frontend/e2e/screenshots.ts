/** Captures documentation screenshots from the running stack: npx tsx e2e/screenshots.ts (or via playwright test runner). */
import { chromium } from '@playwright/test';

const BASE = process.env['E2E_BASE_URL'] ?? 'http://localhost:8081';
const OUT = process.env['SHOT_DIR'] ?? '../docs/screenshots';

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await page.goto(`${BASE}/`);
  await page.waitForSelector('[data-testid="ml-status"]');
  await page.screenshot({ path: `${OUT}/01_dashboard.png`, fullPage: true });

  await page.goto(`${BASE}/predict`);
  await page.locator('[data-testid="model-select"] option').nth(6).waitFor({ state: 'attached' });
  await page.getByRole('button', { name: 'Fill example' }).click();
  await page.getByTestId('submit').click();
  await page.waitForSelector('[data-testid="result"]');
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/02_prediction.png`, fullPage: true });

  for (const [path, file, sel] of [
    ['/compare', '03_model_comparison.png', '[data-testid="compare-table"]'],
    ['/explain', '04_explainable_ai.png', '[data-testid="xai-model"]'],
    ['/dataset', '05_dataset_explorer.png', '[data-testid="mandatory-graph"]'],
    ['/experiments', '06_experiments.png', '[data-testid="experiment"]'],
    ['/models', '07_model_information.png', '[data-testid="model-card"]'],
  ] as const) {
    await page.goto(`${BASE}${path}`);
    await page.waitForSelector(sel);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${file}`, fullPage: false });
  }
  await browser.close();
})();
