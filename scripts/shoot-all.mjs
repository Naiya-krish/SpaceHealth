/**
 * Capture the acceptance screenshots: idle, scanning (mid-sweep), complete,
 * watch-only, and mobile. Run with the dev server up.
 *   node <skill>/browser.mjs http://localhost:5173/ --script scripts/shoot-all.mjs
 */
export default async function run(page) {
  const dir = 'docs/images/screenshots';
  const results = [];

  // 1. Idle dashboard, 1440x900.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/v2-dashboard-1440.png`, fullPage: false });
  results.push('v2-dashboard-1440.png');

  // 2. Scanning. On an ACT day the headline offers "Prepare report", so the
  //    scan is started from the Actions view's scan control; if that is not
  //    present either, skip this shot rather than failing the whole run.
  const scanButton = page
    .getByRole('button', { name: /begin daily scan/i })
    .or(page.getByRole('button', { name: /scan/i }));
  if ((await scanButton.count()) > 0) {
    await scanButton.first().click();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${dir}/v2-scanning.png`, fullPage: false });
    results.push('v2-scanning.png');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
  }

  // 3. Complete / ACT state (the dashboard as it stands).
  await page.screenshot({ path: `${dir}/v2-complete-act.png`, fullPage: false });
  results.push('v2-complete-act.png');

  // 4. Mobile, single column.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${dir}/v2-mobile-390.png`, fullPage: false });
  results.push('v2-mobile-390.png');

  // 5. Tablet.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${dir}/v2-tablet-1024.png`, fullPage: false });
  results.push('v2-tablet-1024.png');

  // 6. Report view.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /^Report$/i }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/v2-report.png`, fullPage: false });
  results.push('v2-report.png');

  const metrics = await page.evaluate(() => {
    const main = document.querySelector('.main');
    return {
      docScrollW: document.documentElement.scrollWidth,
      viewportW: innerWidth,
      mainScrolls: main ? main.scrollHeight > main.clientHeight + 2 : null,
    };
  });

  return { results, metrics };
}
