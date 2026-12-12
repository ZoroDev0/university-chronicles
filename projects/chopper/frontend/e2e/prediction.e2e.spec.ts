import { expect, test } from '@playwright/test';

const ML_URL = process.env['E2E_ML_URL'] ?? 'http://localhost:8000';
const PATIENT = { Pregnancies: 6, Glucose: 148, BloodPressure: 72, SkinThickness: 35, Insulin: 0, BMI: 33.6, DiabetesPedigreeFunction: 0.627, Age: 50 };

test('Angular form -> Spring Boot -> FastAPI -> trained model returns a real prediction', async ({ page, request }) => {
  await page.goto('/predict');
  await expect(page.getByTestId('disclaimer').first()).toContainText('educational and academic evaluation purposes');

  // model list is loaded from Spring Boot (PostgreSQL catalog synced from the ML service)
  await expect(page.locator('[data-testid="model-select"] option')).toHaveCount(7);
  await page.getByTestId('model-select').selectOption({ label: 'Logistic Regression' });
  for (const [k, v] of Object.entries(PATIENT)) {
    await page.getByTestId(`input-${k}`).fill(String(v));
  }

  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/predictions') && r.request().method() === 'POST'),
    page.getByTestId('submit').click(),
  ]);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.modelName).toBe('logistic_regression');
  expect(body.recordId).toBeGreaterThan(0); // persisted by Spring Boot in PostgreSQL

  await expect(page.getByTestId('result')).toBeVisible();
  await expect(page.getByTestId('predicted-label')).toHaveText(body.predictedLabel);
  await expect(page.getByTestId('probability')).toHaveText(`${(body.probability * 100).toFixed(1)}%`);
  await expect(page.getByTestId('explanation-text')).toContainText('not causal effects');

  // the same input sent straight to the Python service must give the identical model output
  const direct = await request.post(`${ML_URL}/api/v1/predict`, { data: { model: 'logistic_regression', features: PATIENT } });
  expect(direct.ok()).toBeTruthy();
  const ml = await direct.json();
  expect(body.probability).toBeCloseTo(ml.probability, 12);
  expect(body.predictedClass).toBe(ml.predicted_class);
  expect(body.explanation.contributions[0].feature).toBe(ml.explanation.contributions[0].feature);
});

test('invalid input is blocked in the browser and by the backend', async ({ page, request }) => {
  await page.goto('/predict');
  await page.getByTestId('submit').click();
  await expect(page.getByTestId('error')).toContainText('Invalid input');
  const res = await request.post('/api/predictions', { data: { features: { ...PATIENT, Glucose: 999 } } });
  expect(res.status()).toBe(400);
});

test('dataset explorer shows the 12 mandatory graphs served through the backend', async ({ page }) => {
  await page.goto('/dataset');
  await expect(page.getByTestId('rows')).toHaveText('768');
  await expect(page.getByTestId('mandatory-graph')).toHaveCount(12);
  const img = page.getByTestId('mandatory-graph').first().locator('img');
  await expect(img).toHaveJSProperty('complete', true);
  expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100);
});
