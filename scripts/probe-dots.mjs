/** TEMPORARY: report every hotspot's status, colour, opacity and position. */
export default async function run(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.dash__scanner');
  await page.evaluate(() => {
    [...document.querySelectorAll('.nav-rail__item')].find((b) => /body/i.test(b.textContent ?? ''))?.click();
  });
  await page.waitForSelector('.body-view .scanner__stage');
  await page.evaluate(() => {
    [...document.querySelectorAll('.body-view__controls button')]
      .find((b) => /start scan/i.test(b.textContent ?? ''))
      ?.click();
  });
  await page.waitForTimeout(6000);

  return page.evaluate(() => {
    const fig = document.querySelector('.body-view .figure').getBoundingClientRect();
    return [...document.querySelectorAll('.body-view .hotspot')].map((h) => {
      const ring = h.querySelector('.hotspot__ring');
      const glow = h.querySelector('.hotspot__glow');
      const rs = getComputedStyle(ring);
      const gs = getComputedStyle(glow);
      const b = h.getBoundingClientRect();
      return {
        status: h.dataset.status,
        locked: h.dataset.locked,
        at: [
          Math.round(((b.left - fig.left) / fig.width) * 1000) / 10,
          Math.round(((b.top - fig.top) / fig.height) * 1000) / 10,
        ],
        ringColor: rs.borderTopColor,
        ringOpacity: rs.opacity,
        ringSize: rs.width,
        glowBg: gs.backgroundImage.slice(0, 60),
        glowOpacity: gs.opacity,
      };
    });
  });
}
