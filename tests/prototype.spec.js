const { test, expect } = require('playwright/test');

async function reset(page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

async function expectNoPageOverflow(page) {
  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(overflow.document, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.viewport + 1);
  expect(overflow.body, JSON.stringify(overflow)).toBeLessThanOrEqual(overflow.viewport + 1);
}

function nav(page, view) {
  return page.locator(`.nav[data-view="${view}"]`);
}

test.describe('desktop workflows', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('navigation, scenarios and duplicate heading regression', async ({ page }) => {
    await reset(page);
    await expect(page.getByRole('heading', { name: 'Good morning, Sofia' })).toBeVisible();

    for (const view of ['log', 'insights', 'plan', 'sharing', 'clinician', 'today']) {
      await nav(page, view).click();
      await expectNoPageOverflow(page);
    }

    await nav(page, 'sharing').click();
    await expect(page.getByRole('heading', { name: 'Sharing & privacy' })).toHaveCount(1);

    await nav(page, 'log').click();
    await expect(page.getByRole('heading', { name: 'Log an event' })).toHaveCount(1);

    await nav(page, 'today').click();
    await page.getByRole('button', { name: /Demo scenario/ }).click();
    await page.getByRole('button', { name: 'Low glucose' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Low glucose · 3.4 mmol/L')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click();
    await expect(page.locator('#next-check')).toHaveText('Recheck in 15 min');
  });

  test('logging, care plan, sharing and clinician actions persist', async ({ page }) => {
    await reset(page);
    await page.locator('[data-open-log="Meal"]').click();
    await page.getByLabel('Carbohydrates (g)').fill('45');
    await page.getByLabel('Note (optional)').fill('Lunch at school');
    await page.getByRole('button', { name: 'Save entry' }).click();
    await expect(page.locator('#timeline small').first()).toHaveText('45 g carbohydrates · Lunch at school');

    await nav(page, 'plan').click();
    const lesson = page.getByLabel('Apply sick-day and ketone rules');
    await lesson.check();
    await expect(page.getByText('80%')).toBeVisible();

    await nav(page, 'sharing').click();
    await page.locator('#school + span').click();
    await expect(page.locator('#school-label')).toHaveText('Emergency plan');

    await nav(page, 'clinician').click();
    await page.getByRole('button', { name: 'Acknowledge' }).click();
    await expect(page.getByRole('button', { name: 'Acknowledged' })).toBeDisabled();
  });

  test('demonstration page exposes a playable presentation video', async ({ page, request }) => {
    await page.goto('/demo.html');
    await expect(page.getByRole('heading', { name: 'Demonstration video' })).toBeVisible();
    const response = await request.get('/media/sofiacare-demo.mp4');
    expect(response.ok()).toBeTruthy();
    expect(Number(response.headers()['content-length'] || 0)).toBeGreaterThan(1_000_000);
    const metadata = await page.locator('video').evaluate(async (video) => {
      if (video.readyState < 1) {
        await new Promise((resolve, reject) => {
          video.addEventListener('loadedmetadata', resolve, { once: true });
          video.addEventListener('error', reject, { once: true });
        });
      }
      return { duration: video.duration, width: video.videoWidth, height: video.videoHeight };
    });
    expect(metadata.duration).toBeGreaterThan(40);
    expect(metadata.width).toBe(1440);
    expect(metadata.height).toBe(810);
  });
});

for (const viewport of [
  { width: 390, height: 844, label: 'mobile' },
  { width: 320, height: 667, label: 'small-mobile' },
]) {
  test.describe(`${viewport.label} layout`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: true });

    test('all views remain usable without page-level horizontal overflow', async ({ page }) => {
      await reset(page);
      for (const view of ['today', 'log', 'insights', 'plan', 'sharing', 'clinician']) {
        await nav(page, view).click();
        await expectNoPageOverflow(page);
      }

      await nav(page, 'today').click();
      await page.getByRole('button', { name: /Demo scenario/ }).click();
      await page.getByRole('button', { name: 'Persistent high' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
      await dialog.getByRole('button', { name: 'Close' }).last().click();
    });
  });
}
