/**
 * TEMPORARY: the rendered figure with a 10% grid AND the hotspot dots, so the
 * dot-to-organ alignment can be checked directly. Also prints each dot's
 * position in figure-box percentages.
 */
export default async function run(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.dash__scanner');
  await page.evaluate(() => {
    [...document.querySelectorAll('.nav-rail__item')].find((b) => /body/i.test(b.textContent ?? ''))?.click();
  });
  await page.waitForSelector('.body-view .figure');
  await page.evaluate(() => {
    [...document.querySelectorAll('.body-view__controls button')]
      .find((b) => /start scan/i.test(b.textContent ?? ''))
      ?.click();
  });
  await page.waitForTimeout(6200);

  const info = await page.evaluate(() => {
    const stage = document.querySelector('.body-view .scanner__stage');
    const fig = stage.querySelector('.figure');
    // Keep the dots; hide the label chips so they do not cover the organs.
    stage.querySelectorAll('.callout-layer, .scan-beam, .scan-status, .radar, .crosshair').forEach((el) => {
      el.style.display = 'none';
    });
    const base = fig.querySelector('.figure__img--base');
    base.style.opacity = '1';
    base.style.filter = 'none';
    fig.querySelectorAll('.figure__img--lit').forEach((el) => { el.style.display = 'none'; });

    const grid = document.createElement('div');
    grid.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1;';
    for (let i = 0; i <= 10; i += 1) {
      const v = document.createElement('div');
      v.style.cssText = `position:absolute;left:${i * 10}%;top:0;bottom:0;width:1px;background:rgba(255,0,0,.5)`;
      const h = document.createElement('div');
      h.style.cssText = `position:absolute;top:${i * 10}%;left:0;right:0;height:1px;background:rgba(255,255,0,.5)`;
      grid.append(v, h);
    }
    fig.appendChild(grid);
    // Lift the dots above the grid.
    fig.querySelectorAll('.hotspot, .region').forEach((el) => { el.style.zIndex = '5'; });

    const fb = fig.getBoundingClientRect();
    const dots = [...fig.querySelectorAll('.hotspot')].map((h) => {
      const b = h.getBoundingClientRect();
      return [
        Math.round(((b.left - fb.left) / fb.width) * 1000) / 10,
        Math.round(((b.top - fb.top) / fb.height) * 1000) / 10,
        h.dataset.status,
      ];
    });
    return { dots };
  });

  const clip = await page.evaluate(() => {
    const f = document.querySelector('.body-view .figure').getBoundingClientRect();
    return { x: f.x, y: f.y, width: f.width, height: f.height };
  });
  await page.screenshot({ path: 'docs/images/screenshots/render-grid.png', clip });
  return info;
}
