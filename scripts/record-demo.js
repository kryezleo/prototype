const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'output');
const rawVideo = path.join(outputDir, 'sofiacare-demo.webm');
const baseURL = process.env.SOFIACARE_BASE_URL || 'http://127.0.0.1:4173';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function caption(page, text) {
  await page.evaluate((value) => {
    let node = document.querySelector('#demo-caption');
    if (!node) {
      node = document.createElement('div');
      node.id = 'demo-caption';
      Object.assign(node.style, {
        position: 'fixed',
        left: '50%',
        bottom: '24px',
        transform: 'translateX(-50%)',
        zIndex: '1000',
        maxWidth: '900px',
        padding: '12px 20px',
        borderRadius: '999px',
        background: 'rgba(23,59,69,.94)',
        color: 'white',
        font: '600 17px/1.35 Inter, ui-sans-serif, sans-serif',
        boxShadow: '0 12px 36px rgba(0,0,0,.2)',
        textAlign: 'center',
      });
      document.body.append(node);
    }
    node.textContent = value;
  }, text);
}

async function titleCard(page, title, subtitle) {
  await page.evaluate(({ title, subtitle }) => {
    const overlay = document.createElement('div');
    overlay.id = 'demo-title-card';
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2000',
      display: 'grid',
      placeContent: 'center',
      textAlign: 'center',
      padding: '80px',
      background: '#173b45',
      color: 'white',
      fontFamily: 'Inter, ui-sans-serif, sans-serif',
    });
    overlay.innerHTML = `<div style="font:700 64px/1.05 Georgia,serif">${title}</div><div style="margin-top:22px;font-size:24px;color:#dcefe9">${subtitle}</div><div style="margin-top:42px;font-size:15px;color:#9fc3c6;letter-spacing:.12em;text-transform:uppercase">Synthetic demonstration data</div>`;
    document.body.append(overlay);
  }, { title, subtitle });
}

async function removeTitleCard(page) {
  await page.evaluate(() => document.querySelector('#demo-title-card')?.remove());
}

async function nav(page, view) {
  await page.locator(`.nav[data-view="${view}"]`).click();
  await page.waitForTimeout(650);
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 810 },
    locale: 'en-GB',
    timezoneId: 'Europe/Zurich',
    colorScheme: 'light',
    recordVideo: { dir: outputDir, size: { width: 1440, height: 810 } },
  });
  const page = await context.newPage();
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  const video = page.video();

  await titleCard(page, 'SofiaCare', 'Adolescent-centred diabetes companion prototype');
  await wait(2800);
  await removeTitleCard(page);
  await caption(page, 'Dashboard: current glucose, freshness, next safe action and daily context');
  await wait(3500);

  await page.getByRole('button', { name: /Demo scenario/ }).click();
  await page.getByRole('button', { name: 'Low glucose' }).click();
  await caption(page, 'Safety scenario: actionable low-glucose guidance with an emergency boundary');
  await wait(4500);
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click();
  await wait(1200);

  await page.locator('[data-open-log="Meal"]').click();
  await page.getByLabel('Carbohydrates (g)').fill('45');
  await page.getByLabel('Note (optional)').fill('Lunch at school');
  await caption(page, 'Quick logging adds meal context without calculating insulin doses');
  await wait(2600);
  await page.getByRole('button', { name: 'Save entry' }).click();
  await caption(page, 'The new entry appears locally in Sofia’s timeline');
  await wait(2800);

  await nav(page, 'insights');
  await caption(page, 'Insights summarise synthetic 14-day patterns for a clinical discussion');
  await wait(3300);

  await nav(page, 'plan');
  await page.getByLabel('Apply sick-day and ketone rules').check();
  await caption(page, 'The care plan supports skills, contacts and self-marked learning progress');
  await wait(3300);

  await nav(page, 'sharing');
  await page.locator('#school + span').click();
  await caption(page, 'Granular sharing: clinicians receive summaries, while school access stays limited');
  await wait(3800);

  await nav(page, 'clinician');
  await caption(page, 'Clinician view: scarce review flags, context and an explicit surveillance boundary');
  await wait(3800);
  await page.getByRole('button', { name: 'Acknowledge' }).click();
  await wait(1600);

  await titleCard(page, 'SofiaCare', 'Functional prototype · no live patient data · not for clinical use');
  await wait(3200);

  await context.close();
  await video.saveAs(rawVideo);
  await browser.close();
  console.log(rawVideo);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
