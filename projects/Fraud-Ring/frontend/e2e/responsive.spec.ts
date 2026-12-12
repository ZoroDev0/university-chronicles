import { expect, test } from '@playwright/test';

/** Every route at every required width: no horizontal overflow, no stuck loaders. Screenshots are kept for review. */
const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 360];
const ROUTES = [
  '/',
  '/app/overview',
  '/app/datasets',
  '/app/imports',
  '/app/quality',
  '/app/explorer',
  '/app/components',
  '/app/algorithm-lab',
  '/app/incremental',
  '/app/benchmarks',
  '/app/benchmarks/history',
  '/app/analytics',
  '/app/reports',
  '/app/system',
  '/app/settings',
];

for (const width of WIDTHS) {
  test(`layout at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    const overflow: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.locator('#boot')).toHaveCount(0, { timeout: 20_000 });
      await expect(page.locator('.sp-loading')).toHaveCount(0, { timeout: 20_000 });
      await page.waitForTimeout(400); // charts/graph settle
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (sw > 1) overflow.push(`${route} overflows by ${sw}px`);
      const name = route === '/' ? 'landing' : route.replace(/^\/app\//, '').replace(/\//g, '-');
      await page.screenshot({ path: `e2e-results/screens/${width}/${name}.png`, fullPage: route === '/' ? false : true });
    }
    expect(overflow).toEqual([]);
  });
}
