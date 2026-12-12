/**
 * Recorded product walkthrough (video + GIF frames) against the running stack.
 *   docker compose up -d        (repository root)
 *   npx tsx e2e/walkthrough.ts  (from frontend/)
 * Output: docs/walkthrough/walkthrough.webm and docs/walkthrough/frames/*.png (turned into a GIF by
 * scripts/make_walkthrough_gif.py).
 */
import { chromium, Page } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const BASE = process.env['E2E_BASE_URL'] ?? 'http://localhost:8081';
const OUT = path.resolve(process.env['WALKTHROUGH_DIR'] ?? '../docs/walkthrough');
const FRAMES = path.join(OUT, 'frames');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(FRAMES, { recursive: true });

let n = 0;
const captions: Record<string, string> = {};
async function frame(page: Page, caption: string) {
  const file = `${String(++n).padStart(2, '0')}.png`;
  await page.screenshot({ path: path.join(FRAMES, file) });
  captions[file] = caption;
}
async function smoothScroll(page: Page, to: number, steps = 18) {
  const from = await page.evaluate(() => window.scrollY);
  for (let i = 1; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), from + ((to - from) * i) / steps);
    await page.waitForTimeout(45);
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: OUT, size: { width: 1440, height: 900 } },
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();

  // 1. Landing page
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await frame(page, '1 · Landing page — CHOPPER, an explainable diabetes risk platform');
  await smoothScroll(page, 900);
  await page.waitForTimeout(1500);
  await frame(page, '2 · Six analysis areas, each backed by real results');
  await smoothScroll(page, 1800);
  await page.waitForTimeout(1200);
  await frame(page, '3 · Trained on 768 real patient records (Pima dataset)');
  await smoothScroll(page, 2700);
  await page.waitForTimeout(1500);
  await frame(page, '4 · "What the models say" — live findings from the comparison');

  // 2. Dashboard
  await page.goto(BASE + '/dashboard', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await frame(page, '5 · CRM dashboard — selected model, KPIs and system status');
  await smoothScroll(page, 700);
  await page.waitForTimeout(800);
  await frame(page, '6 · Leaderboard and test-set outcomes of the selected model');

  // 3. Prediction with the high-risk example
  await page.goto(BASE + '/predict', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const highRisk: Record<string, string> = { Glucose: '183', BMI: '37.5', BloodPressure: '74', SkinThickness: '32', Age: '52', Pregnancies: '8', DiabetesPedigreeFunction: '0.9' };
  for (const [k, v] of Object.entries(highRisk)) {
    await page.getByTestId(`input-${k}`).click();
    await page.getByTestId(`input-${k}`).pressSequentially(v, { delay: 60 });
  }
  await page.getByTestId('nm-Insulin').check();
  await frame(page, '7 · Enter the eight clinic measurements (Insulin marked "Not measured")');
  await page.getByTestId('submit').click();
  await page.waitForSelector('[data-testid="result"]');
  await page.waitForTimeout(1500);
  await frame(page, '8 · Result: probability gauge, threshold and top SHAP drivers');
  await page.getByTestId('tab-ai').click();
  await page.waitForTimeout(1200);
  await frame(page, '9 · Asking Google Gemini for a plain-language explanation…');
  await page.waitForSelector('[data-testid="ai-summary"]', { timeout: 90000 });
  await page.waitForTimeout(1000);
  await page.locator('.result-card').scrollIntoViewIfNeeded();
  await frame(page, '10 · AI explanation, healthy habits and when to see a doctor');
  await page.locator('.doctor').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await frame(page, '11 · Safety-filtered guidance — never a diagnosis or medicine advice');

  // 4. Research pages
  for (const [url, cap] of [
    ['/compare', '12 · Model comparison — six models, ROC curves, selection rule'],
    ['/explain', '13 · Explainable AI — SHAP importance and LIME agreement'],
    ['/dataset', '14 · Dataset explorer — data quality and the 12 mandatory graphs'],
    ['/experiments', '15 · Research experiments A–D'],
    ['/models', '16 · Model information — versions, hyper-parameters, history'],
  ] as const) {
    await page.goto(BASE + url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2600);
    await frame(page, cap);
  }

  // 5. Search palette
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(400);
  await page.keyboard.type('shap', { delay: 90 });
  await page.waitForTimeout(800);
  await frame(page, '17 · Ctrl + K quick search across every page');
  await page.keyboard.press('Escape');

  await ctx.close();
  const vids = fs.readdirSync(OUT).filter((f) => f.endsWith('.webm'));
  if (vids.length) fs.renameSync(path.join(OUT, vids[0]), path.join(OUT, 'walkthrough.webm'));

  // 6. Phone
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const m = await phone.newPage();
  await m.goto(BASE + '/dashboard', { waitUntil: 'domcontentloaded' });
  await m.waitForTimeout(3000);
  await m.screenshot({ path: path.join(OUT, 'mobile_dashboard.png') });
  await m.goto(BASE + '/predict', { waitUntil: 'domcontentloaded' });
  await m.waitForTimeout(2500);
  await m.screenshot({ path: path.join(OUT, 'mobile_predict.png') });
  await phone.close();

  fs.writeFileSync(path.join(FRAMES, 'captions.json'), JSON.stringify(captions, null, 1));
  console.log(`frames: ${n}, video: ${vids.length ? 'walkthrough.webm' : 'missing'}`);
  await browser.close();
})();
