/**
 * Screenshot helper driven by the browser-automation skill runner.
 * Usage: node <skill>/browser.mjs <url> --script scripts/shot.mjs
 *
 * Set SHOT_OUT, SHOT_W, SHOT_H in the environment to control the output.
 */
export default async function run(page, ui) {
  const out = process.env.SHOT_OUT ?? 'shot.png';
  const width = Number(process.env.SHOT_W ?? 1440);
  const height = Number(process.env.SHOT_H ?? 900);

  await page.setViewportSize({ width, height });
  await page.waitForTimeout(600);
  await page.screenshot({ path: out, fullPage: false });

  const metrics = await page.evaluate(() => {
    const main = document.querySelector('.main');
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [Math.round(b.width), Math.round(b.height)];
    };
    return {
      viewport: [innerWidth, innerHeight],
      docScrollW: document.documentElement.scrollWidth,
      mainScrollH: main ? main.scrollHeight : null,
      mainClientH: main ? main.clientHeight : null,
      scannerCard: rect('.dash__scanner .card'),
      scannerStage: rect('.scanner__stage'),
      scannerSvg: rect('.scanner__svg'),
    };
  });

  return { out, metrics };
}
