/**
 * TEMPORARY: measure where the hotspot dots actually land versus where the
 * image actually is, then screenshot the figure at full resolution.
 */
export default async function run(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.dash__scanner');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    [...document.querySelectorAll('.nav-rail__item')]
      .find((b) => /body/i.test(b.textContent ?? ''))
      ?.click();
  });
  await page.waitForSelector('.body-view .scanner__stage');
  await page.waitForTimeout(500);

  // Finish the scan immediately so every dot is at full strength.
  await page.evaluate(() => {
    [...document.querySelectorAll('.body-view__controls button')]
      .find((b) => /start scan/i.test(b.textContent ?? ''))
      ?.click();
  });
  await page.waitForTimeout(6000);

  const measured = await page.evaluate(() => {
    const figure = document.querySelector('.body-view .figure');
    const img = document.querySelector('.body-view .figure__img--base');
    const fb = figure.getBoundingClientRect();
    const ib = img.getBoundingClientRect();
    const dots = [...document.querySelectorAll('.body-view .hotspot')].map((d) => {
      const b = d.getBoundingClientRect();
      return {
        inFigure: [
          Math.round(((b.left - fb.left) / fb.width) * 1000) / 10,
          Math.round(((b.top - fb.top) / fb.height) * 1000) / 10,
        ],
      };
    });
    return {
      figureBox: [Math.round(fb.width), Math.round(fb.height)],
      imageBox: [Math.round(ib.width), Math.round(ib.height)],
      boxMatchesImage: Math.abs(fb.width - ib.width) < 2 && Math.abs(fb.height - ib.height) < 2,
      objectFit: getComputedStyle(img).objectFit,
      dots,
    };
  });

  const clip = await page.evaluate(() => {
    const f = document.querySelector('.body-view .figure').getBoundingClientRect();
    return { x: f.x, y: f.y, width: f.width, height: f.height };
  });
  await page.screenshot({ path: 'docs/images/screenshots/body-hotspots.png', clip });

  // Hide every overlay so the raw image can be measured on its own, then draw a
  // 10% grid over it so the organ centres can be read off and compare with the
  // hotspot config.
  await page.evaluate(() => {
    const stage = document.querySelector('.body-view .scanner__stage');
    for (const sel of ['.hotspot', '.callout-anchor', '.scan-beam', '.figure__platform', '.radar']) {
      stage.querySelectorAll(sel).forEach((el) => {
        el.style.display = 'none';
      });
    }
    const fig = stage.querySelector('.figure');
    fig.querySelectorAll('.figure__img--lit').forEach((el) => {
      el.style.display = 'none';
    });
    const base = fig.querySelector('.figure__img--base');
    base.style.opacity = '1';
    base.style.filter = 'none';
    const grid = document.createElement('div');
    grid.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    for (let i = 0; i <= 10; i += 1) {
      const v = document.createElement('div');
      v.style.cssText = `position:absolute;left:${i * 10}%;top:0;bottom:0;width:1px;background:rgba(255,0,0,.55)`;
      const h = document.createElement('div');
      h.style.cssText = `position:absolute;top:${i * 10}%;left:0;right:0;height:1px;background:rgba(255,255,0,.55)`;
      grid.append(v, h);
    }
    fig.appendChild(grid);
  });
  await page.screenshot({ path: 'docs/images/screenshots/body-grid.png', clip });
  return measured;
}
