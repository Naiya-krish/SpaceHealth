/**
 * Crops the body scanner panel to its own PNG so the figure can be judged on
 * its own without the rest of the dashboard.
 *   SHOT_OUT=figure.png node <skill>/browser.mjs <url> --script scripts/probe-figure.mjs
 */
export default async function run(page) {
  const out = process.env.SHOT_OUT ?? 'figure.png';
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(500);

  const panel = await page.$('.dash__scanner');
  if (!panel) return { error: 'scanner panel not found' };

  await panel.screenshot({ path: out });

  const box = await page.evaluate(() => {
    const el = document.querySelector('.scanner__svg .figure-body--torso');
    if (!el) return null;
    const b = el.getBBox();
    const r = el.getBoundingClientRect();
    return {
      bbox: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)],
      rendered: [Math.round(r.width), Math.round(r.height)],
    };
  });

  return { out, torso: box };
}
