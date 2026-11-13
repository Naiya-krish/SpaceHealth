/**
 * Phase 4 gate, in a real browser.
 *
 *   1. Export JSON from Settings and read the downloaded file back.
 *   2. Reset the baseline and confirm the history is gone from storage.
 *   3. Import that exact file through the UI and confirm every record returns.
 *   4. Block localStorage, reload, and confirm the app still renders from
 *      labeled synthetic data with no uncaught errors.
 *
 *   node <skill>/browser.mjs http://localhost:5173/ --script scripts/verify-phase4.mjs
 */
export default async function run(page) {
  const out = {};
  const errors = [];
  /**
   * Collect real app errors. Vite's HMR WebSocket is dev-server plumbing, not
   * the app: in this sandbox the socket is refused by local-network policy, and
   * counting it would hide the signal we care about.
   */
  const isAppError = (text) => !/WebSocket connection to .*\/\?token=/.test(text);
  page.on('pageerror', (e) => {
    if (isAppError(String(e))) errors.push(String(e));
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && isAppError(m.text())) errors.push(m.text());
  });

  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');

  /**
   * Wait for the dashboard to actually mount. The app renders the mission bar
   * first and the React tree a few seconds later, so a fixed delay is not
   * reliable and neither is "DOM content loaded".
   */
  const waitForDashboard = async () => {
    await page.waitForFunction(() => document.querySelectorAll('.kpi').length > 0, null, {
      timeout: 60000,
    });
  };

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await waitForDashboard();

  // --- 1. export -----------------------------------------------------------
  await page.locator('.nav-rail__item', { hasText: /settings/i }).click();
  await page.locator('.data-section').waitFor({ state: 'visible', timeout: 15000 });

  const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
  await page.getByRole('button', { name: /export json/i }).click();
  const download = await downloadPromise;
  const fileName = download.suggestedFilename();
  const exportPath = path.join(os.tmpdir(), 'phase4-export.json');
  await download.saveAs(exportPath);

  const parsed = JSON.parse(await fs.readFile(exportPath, 'utf8'));
  out.export = {
    fileName,
    format: parsed.format,
    version: parsed.version,
    records: parsed.checkIns.length,
    firstDay: parsed.checkIns[0]?.day,
    lastDay: parsed.checkIns.at(-1)?.day,
  };

  // --- 2. reset baseline ---------------------------------------------------
  await page.getByRole('button', { name: /reset personal baseline/i }).click();
  await page.getByRole('button', { name: /yes, delete my history/i }).click();
  await page.waitForTimeout(600);

  out.afterReset = await page.evaluate(() => {
    const raw = localStorage.getItem('astronaut-health:v1');
    return raw ? JSON.parse(raw).history.length : 0;
  });
  out.settingsStillReachable = await page.locator('.data-section').count();

  // --- 3. import that file ------------------------------------------------
  await page.setInputFiles('input[type=file]', exportPath);
  await page.locator('.data-section__message').first().waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);

  out.afterImport = await page.evaluate(() => {
    const raw = localStorage.getItem('astronaut-health:v1');
    return raw ? JSON.parse(raw).history.length : 0;
  });
  out.importMessage = await page
    .locator('.data-section__message')
    .first()
    .textContent()
    .catch(() => null);

  // --- 4. blocked storage --------------------------------------------------
  // Patch every Storage method BEFORE the document loads, the way private
  // browsing or a cleared site behaves. addInitScript runs on each new document,
  // so the patch is in place before React's first read.
  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException('SecurityError');
    };
    for (const method of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) {
      Object.defineProperty(Storage.prototype, method, { value: blocked, configurable: true });
    }
    Object.defineProperty(Storage.prototype, 'length', {
      get: () => {
        throw new DOMException('SecurityError');
      },
      configurable: true,
    });
  });

  const errorsBefore = errors.length;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForDashboard();

  out.blocked = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      kpiCards: document.querySelectorAll('.kpi').length,
      bodyScanner: Boolean(document.querySelector('.scanner__svg')),
      syntheticLabel: /synthetic demo data/i.test(text),
      disclaimer: /not a medical device/i.test(text),
    };
  });
  out.blockedNewErrors = errors.length - errorsBefore;
  out.errors = errors;

  out.pass = {
    exported:
      out.export.format === 'astronaut-health' &&
      out.export.version === 1 &&
      out.export.records > 0,
    resetClearedHistory: out.afterReset === 0,
    settingsReachableAfterReset: out.settingsStillReachable > 0,
    importRestoredEveryRecord: out.afterImport === out.export.records,
    blockedStorageStillWorks:
      out.blocked.kpiCards > 0 &&
      out.blocked.bodyScanner &&
      out.blocked.syntheticLabel &&
      out.blockedNewErrors === 0,
  };

  return out;
}
