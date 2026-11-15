/**
 * TEMPORARY: screenshot the Body page after a completed scan, with the label
 * chips visible, and report each ring's position and computed colour so the
 * five markers can be checked against the body.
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
    const fig = document.querySelector('.body-view .figure');
    const fb = fig.getBoundingClientRect();
    return [...fig.querySelectorAll('.hotspot')].map((h) => {
      const b = h.getBoundingClientRect();
      const ring = h.querySelector('.hotspot__ring');
      const rs = getComputedStyle(ring);
      return {
        at: [
          Math.round(((b.left + b.width / 2 - fb.left) / fb.width) * 1000) / 10,
          Math.round(((b.top + b.height / 2 - fb.top) / fb.height) * 1000) / 10,
        ],
        status: h.dataset.status,
        border: rs.borderTopColor,
        size: Math.round(parseFloat(rs.width)),
      };
    });
  });

  const clip = await page.evaluate(() => {
    const f = document.querySelector('.body-view .figure').getBoundingClientRect();
    return { x: f.x, y: f.y, width: f.width, height: f.height };
  });
  await page.screenshot({ path: 'docs/images/screenshots/body-rings.png', clip });
  return info;
}
