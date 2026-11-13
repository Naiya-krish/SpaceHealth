/**
 * Crop just the figure at high zoom to judge the silhouette.
 *   SHOT_OUT=figure-zoom.png node <skill>/browser.mjs <url> --script scripts/probe-zoom.mjs
 */
export default async function run(page) {
  const out = process.env.SHOT_OUT ?? 'figure-zoom.png';
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);

  const svg = await page.$('.scanner__svg');
  if (!svg) return { error: 'no svg' };

  // Zoom the page so the figure is rendered large, then crop it.
  await page.evaluate(() => {
    document.body.style.zoom = '2';
  });
  await page.waitForTimeout(300);
  const box = await page.$('.scanner__svg');
  await box.screenshot({ path: out });

  const gaps = await page.evaluate(() => {
    const legs = [...document.querySelectorAll('.figure-body--limb')]
      .filter((el) => {
        const b = el.getBBox();
        return b.height > 150;
      })
      .map((el) => {
        const b = el.getBBox();
        return { x: Math.round(b.x), right: Math.round(b.x + b.width) };
      })
      .sort((a, b) => a.x - b.x);
    return {
      legs,
      crotchGap: legs.length === 2 ? legs[1].x - legs[0].right : null,
    };
  });

  return { out, ...gaps };
}
