import { expect, Page, test } from '@playwright/test';
import * as path from 'node:path';

/**
 * Real-stack journeys (no mocks): every request goes through the dev proxy to the Spring Boot
 * API and PostgreSQL. Fixtures are deterministic: a seeded synthetic graph generated through
 * the UI and the committed sample file datasets/samples/synth_clusters_v30_seed104_edges.csv.
 */

const FIXTURE = path.resolve(__dirname, '../../datasets/samples/synth_clusters_v30_seed104_edges.csv');
const RUN = Date.now().toString(36);
const SYN_NAME = `E2E synthetic ${RUN}`;
const IMPORT_NAME = `E2E import ${RUN}`;

interface Problems {
  console: string[];
  failed: string[];
}

/** Collects console errors and API responses that indicate a broken integration (5xx / network). */
function watch(page: Page, allow4xx = true): Problems {
  const p: Problems = { console: [], failed: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') p.console.push(m.text());
  });
  page.on('pageerror', (e) => p.console.push(`pageerror: ${e.message}`));
  page.on('response', (r) => {
    const url = r.url();
    if (!url.includes('/api/') && !url.includes('/actuator/')) return;
    if (r.status() >= 500 || (!allow4xx && r.status() >= 400)) p.failed.push(`${r.status()} ${r.request().method()} ${url}`);
  });
  page.on('requestfailed', (r) => {
    const url = r.url();
    // Aborted requests are expected: latest-wins cancellation of superseded loads.
    if ((url.includes('/api/') || url.includes('/actuator/')) && !r.failure()?.errorText.includes('ABORTED')) {
      p.failed.push(`FAILED ${r.method()} ${url} ${r.failure()?.errorText}`);
    }
  });
  return p;
}

function expectClean(p: Problems): void {
  // HTTP 4xx responses log a console error in Chrome; those are asserted separately where expected.
  const consoleErrors = p.console.filter((c) => !/Failed to load resource: the server responded with a status of 4\d\d/.test(c));
  expect(consoleErrors, 'console errors').toEqual([]);
  expect(p.failed, 'failed API calls').toEqual([]);
}

async function openApp(page: Page, route = '/app/overview'): Promise<void> {
  await page.goto(route);
  await expect(page.locator('#boot')).toHaveCount(0, { timeout: 20_000 });
}

async function selectActive(page: Page, name: string): Promise<void> {
  const sw = page.locator('#ds-switch');
  await expect(sw.locator('option', { hasText: name })).toHaveCount(1);
  const value = await sw.locator('option', { hasText: name }).first().getAttribute('value');
  await sw.selectOption(value!);
}

test.describe.serial('Fraud / Ring — real-stack journeys', () => {
  test('01 landing page renders and the CTA opens the workstation', async ({ page }) => {
    const p = watch(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Every connection has a structure.' })).toBeVisible();
    await expect(page.getByText('Investigate connected entities, explore network relationships')).toBeVisible();
    for (const id of ['method', 'algorithms', 'benchmarks', 'data', 'limits']) await expect(page.locator(`#${id}`)).toHaveCount(1);
    await page.getByRole('link', { name: 'Explore Methodology' }).click();
    await expect(page).toHaveURL(/#method$/);
    await page.getByRole('link', { name: /Open Workstation/ }).first().click();
    await expect(page).toHaveURL(/\/app\/overview$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
    expectClean(p);
  });

  test('02 every workstation route loads through the sidebar without integration errors', async ({ page }) => {
    const p = watch(page);
    await openApp(page);
    const nav = page.getByRole('complementary', { name: 'Workstation navigation' });
    const routes: [string, RegExp][] = [
      ['Datasets', /Datasets/], ['Imports', /Imports/], ['Data quality', /Data quality/], ['Graph explorer', /Graph explorer/],
      ['Component analysis', /Component analysis/], ['Algorithm lab', /Algorithm lab/], ['Incremental', /Incremental connectivity/],
      ['Benchmark center', /Benchmark center/], ['Benchmark history', /Benchmark history/], ['Analytics', /Analytics/],
      ['Reports', /Reports/], ['System status', /System status/], ['Settings', /Settings/], ['Overview', /Overview/],
    ];
    for (const [link, heading] of routes) {
      await nav.getByRole('link', { name: link, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.locator('.sp-loading')).toHaveCount(0, { timeout: 20_000 });
    }
    expectClean(p);
  });

  test('03 generate a seeded synthetic dataset; it becomes the active dataset', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/datasets');
    await page.getByRole('button', { name: 'Generate synthetic' }).click();
    const dlg = page.getByRole('dialog', { name: 'Generate synthetic dataset' });
    await dlg.getByLabel('Name').fill(SYN_NAME);
    await dlg.getByLabel('Vertices |V|').fill('80');
    await dlg.getByLabel('Target edges |E|').fill('110');
    await dlg.getByRole('spinbutton', { name: 'Clusters' }).fill('6');
    await dlg.getByLabel('Seed').fill('7');
    await dlg.getByRole('button', { name: 'Generate' }).click();
    await expect(page.getByText('Synthetic dataset created')).toBeVisible();
    await expect(dlg).toHaveCount(0);
    await expect(page.locator('#ds-switch option:checked')).toHaveText(new RegExp(SYN_NAME));
    await expect(page.getByRole('row', { name: new RegExp(SYN_NAME) })).toBeVisible();
    expectClean(p);
  });

  test('04 dataset registry: search, sort, detail drawer and provenance edit (PATCH)', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/datasets');
    await page.getByLabel('Search datasets').fill(RUN);
    await expect(page.getByRole('row', { name: new RegExp(SYN_NAME) })).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('button', { name: /\|V\|/ }).click();
    await expect(page.locator('th[aria-sort="descending"]')).toHaveCount(1);
    await page.getByRole('button', { name: SYN_NAME, exact: true }).click();
    const drawer = page.getByRole('dialog', { name: SYN_NAME });
    await expect(drawer.getByRole('heading', { name: 'Provenance' })).toBeVisible();
    await drawer.getByRole('button', { name: 'Edit provenance' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit provenance' });
    await edit.getByLabel('Publisher').fill('E2E publisher');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Provenance updated')).toBeVisible();
    await expect(drawer.getByText('E2E publisher')).toBeVisible();
    await drawer.getByRole('button', { name: 'Close' }).click();
    expectClean(p);
  });

  test('05 import a CSV: upload → map → validate → commit', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/imports');
    await page.locator('input[type=file]').setInputFiles(FIXTURE);
    await page.getByRole('button', { name: /Upload & inspect/ }).click();
    await expect(page.getByRole('group', { name: 'Column mapping' })).toBeVisible();
    await expect(page.getByLabel('Source identifier *')).toHaveValue('source_id');
    await expect(page.getByLabel('Target identifier *')).toHaveValue('target_id');
    await page.getByLabel('Dataset name *').fill(IMPORT_NAME);
    await page.getByRole('button', { name: /^Validate/ }).click();
    await expect(page.getByText('Source rows')).toBeVisible();
    await page.getByRole('button', { name: /^Commit/ }).click();
    await expect(page.getByRole('heading', { name: 'Dataset committed' })).toBeVisible();
    await expect(page.locator('#ds-switch option:checked')).toHaveText(new RegExp(IMPORT_NAME));
    await expect(page.getByRole('button', { name: 'Row issues' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Row issues' }).first().click();
    await expect(page.getByText(/Row issues ·/)).toBeVisible();
    expectClean(p);
  });

  test('06 data quality shows real scores and statistics for the active dataset', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/quality');
    await expect(page.getByText('Composite')).toBeVisible();
    await expect(page.getByText(/quality_score = 0.40/)).toBeVisible();
    await expect(page.getByText('Highest-degree vertices')).toBeVisible();
    expectClean(p);
  });

  test('07 algorithm lab: DFS with step trace, BFS, DSU, then compare all', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/algorithm-lab');
    await selectActive(page, SYN_NAME);
    await page.getByRole('radio', { name: /DFS/ }).click();
    await page.getByLabel(/Capture step trace/).check();
    await page.getByRole('button', { name: 'Run DFS' }).click();
    await expect(page.getByRole('heading', { name: 'Step trace' })).toBeVisible();
    await expect(page.getByText('Timing anatomy')).toBeVisible();
    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText(/^2 \/ \d+$/)).toBeVisible();
    for (const alg of ['BFS', 'DSU']) {
      await page.getByRole('radio', { name: new RegExp(alg) }).click();
      await page.getByRole('button', { name: `Run ${alg}` }).click();
      await expect(page.getByText(`${alg} completed`)).toBeVisible();
    }
    await page.getByRole('radio', { name: 'Compare all' }).click();
    await page.getByRole('button', { name: 'Run comparison' }).click();
    await expect(page.getByText('Equivalent partitions')).toBeVisible();
    await expect(page.locator('.metric', { hasText: 'Equivalent partitions' }).getByText('Yes')).toBeVisible();
    expectClean(p);
  });

  test('08 component analysis lists the verified partition and its members', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/components');
    await selectActive(page, SYN_NAME);
    await expect(page.getByRole('heading', { name: 'Components' })).toBeVisible();
    await page.getByRole('button', { name: '#1', exact: true }).click();
    await expect(page.getByText('component #1')).toBeVisible();
    await expect(page.locator('.members tbody tr').first()).toBeVisible();
    await page.getByRole('button', { name: /Re-validate partition/ }).click();
    await expect(page.getByText('Partition verified against the persisted graph.')).toBeVisible();
    expectClean(p);
  });

  test('09 graph explorer: load, search a vertex, select it, isolate its neighbourhood', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/explorer');
    await selectActive(page, SYN_NAME);
    await expect(page.locator('app-graph-canvas canvas').first()).toBeVisible();
    await expect(page.getByText(/Top components · \d+ V/)).toBeVisible();
    await page.getByRole('radio', { name: 'One component' }).click();
    await page.getByRole('button', { name: 'Load view' }).click();
    await expect(page.getByText(/Component #1 · \d+ V/)).toBeVisible();
    await page.getByLabel('Search vertex by external ID').fill('SYN_0000');
    await page.locator('.results .result').first().click();
    await expect(page.getByText('Node type')).toBeVisible();
    await page.getByRole('button', { name: /Isolate neighbourhood/ }).click();
    await expect(page.getByText(/Neighbourhood of SYN_\d+ · depth 1/)).toBeVisible();
    await page.getByRole('button', { name: 'Fit to view' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    expectClean(p);
  });

  test('10 incremental connectivity: sandbox and dataset replay', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/incremental');
    await selectActive(page, SYN_NAME);
    await page.getByRole('button', { name: 'Run simulation' }).click();
    await expect(page.getByText('Insertion log')).toBeVisible();
    await expect(page.getByText('6 → 1', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Previous insertion' }).click();
    await expect(page.getByText(/step 5 \/ 6/)).toBeVisible();
    await page.getByRole('radio', { name: 'Active dataset' }).click();
    await page.getByLabel('Edges to insert').fill('40');
    await page.getByRole('button', { name: 'Run simulation' }).click();
    await expect(page.locator('.metric', { hasText: 'Equivalence' }).getByText('Verified')).toBeVisible();
    expectClean(p);
  });

  test('11 benchmark center: 202 acceptance, live polling, completed results', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/benchmarks');
    await selectActive(page, SYN_NAME);
    await page.getByLabel('Warm-up iterations').fill('1');
    await page.getByLabel('Measured repetitions').fill('3');
    const accepted = page.waitForResponse((r) => r.url().endsWith('/api/v1/benchmarks') && r.request().method() === 'POST');
    await page.getByRole('button', { name: /Queue benchmark/ }).click();
    expect((await accepted).status()).toBe(202);
    await expect(page.getByText('Benchmark queued')).toBeVisible();
    await expect(page.getByText('Benchmark completed')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('columnheader', { name: 'Median', exact: true })).toBeVisible();
    // second run for the comparison journey
    // (the list shows only the 12 newest jobs, so count this dataset's rows rather than the list length)
    const ours = page.locator('.jobs li', { hasText: SYN_NAME }).filter({ has: page.locator('app-status', { hasText: /completed/i }) });
    await expect(ours).toHaveCount(1);
    await page.getByRole('button', { name: /Queue benchmark/ }).click();
    await expect(ours).toHaveCount(2, { timeout: 60_000 });
    expectClean(p);
  });

  test('12 benchmark history: compare two runs and export raw runs as CSV', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/benchmarks/history');
    const boxes = page.getByRole('checkbox', { name: /Select .* for comparison/ });
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await page.getByRole('button', { name: 'Compare' }).click();
    await expect(page.getByRole('heading', { name: 'Comparison' })).toBeVisible();
    await expect(page.locator('app-chart canvas').first()).toBeVisible();
    await page.locator('tbody tr.clickable').first().click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /Raw runs CSV/ }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.csv$/);
    expectClean(p);
  });

  test('13 analytics renders charts from persisted measurements', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/analytics');
    await expect(page.getByRole('heading', { name: /Median algorithm time vs \|V\|/ })).toBeVisible();
    await expect(page.locator('app-chart canvas').first()).toBeVisible();
    await page.getByRole('button', { name: 'Show table' }).click();
    await expect(page.locator('.scaling-table tbody tr').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Incremental studies/ })).toBeVisible();
    expectClean(p);
  });

  test('14 reports: generate, preview and download', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/reports');
    await page.getByRole('button', { name: /Generate report/ }).click();
    await expect(page.getByText('Report generated', { exact: true })).toBeVisible();
    await expect(page.getByText('SHA-256', { exact: true }).first()).toBeVisible();
    await expect(page).toHaveURL(/\/app\/reports\?id=/);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    expect((await download).suggestedFilename().length).toBeGreaterThan(0);
    expectClean(p);
  });

  test('15 system status shows live health and runtime', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/system');
    await expect(page.getByText('Reachable')).toBeVisible();
    await expect(page.locator('.components li', { hasText: 'db' })).toContainText('UP');
    await expect(page.getByText(/PostgreSQL/)).toBeVisible();
    await page.getByRole('button', { name: /Re-check now/ }).click();
    await expect(page.getByText(/\d+ ms/)).toBeVisible();
    expectClean(p);
  });

  test('16 theme toggle persists across reloads', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('17 mobile navigation (390 px) opens, navigates and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const nav = page.getByRole('complementary', { name: 'Workstation navigation' });
    await nav.getByRole('link', { name: 'Datasets', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/datasets$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Datasets' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });

  test('18 deleting datasets requires confirmation and updates the context', async ({ page }) => {
    const p = watch(page);
    await openApp(page, '/app/datasets');
    await page.getByLabel('Search datasets').fill(RUN);
    for (const name of [SYN_NAME, IMPORT_NAME]) {
      await page.getByRole('button', { name: `Delete ${name}` }).click();
      const dlg = page.getByRole('dialog', { name: 'Delete dataset' });
      await expect(dlg).toContainText(name);
      await dlg.getByRole('button', { name: /Delete permanently/ }).click();
      await expect(dlg).toHaveCount(0);
      await expect(page.getByRole('row', { name: new RegExp(name) })).toHaveCount(0);
    }
    await expect(page.locator('#ds-switch option', { hasText: RUN })).toHaveCount(0);
    expectClean(p);
  });
});
