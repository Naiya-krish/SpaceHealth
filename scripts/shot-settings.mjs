/** Screenshot the Settings view, including the new data section. */
export default async function run(page) {
  const out = 'docs/images/screenshots/v2-settings-data.png';
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.kpi').length > 0, null, {
    timeout: 60000,
  });
  await page.locator('.nav-rail__item', { hasText: /settings/i }).click();
  await page.locator('.data-section').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: out, fullPage: false });
  return { out };
}
