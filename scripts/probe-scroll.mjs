/**
 * Scroll check across breakpoints.
 *   node <skill>/browser.mjs <url> --script scripts/probe-scroll.mjs
 */
export default async function run(page) {
  const out = [];
  for (const [w, h] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const main = document.querySelector('.main');
      return {
        docScrollH: document.documentElement.scrollHeight,
        docScrollW: document.documentElement.scrollWidth,
        mainScrollH: main.scrollHeight,
        mainClientH: main.clientHeight,
        bodyOverflow: getComputedStyle(document.body).overflowY,
      };
    });
    out.push({
      viewport: `${w}x${h}`,
      pageScrolls: r.docScrollH > h + 1,
      mainScrolls: r.mainScrollH > r.mainClientH + 1,
      horizontalOverflow: r.docScrollW > w + 1,
      detail: `${r.mainScrollH}/${r.mainClientH}`,
    });
  }
  return out;
}
