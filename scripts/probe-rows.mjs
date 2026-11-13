/**
 * Height breakdown of the dashboard rows, to find what overflows.
 *   SHOT_W=1280 SHOT_H=720 node <skill>/browser.mjs <url> --script scripts/probe-rows.mjs
 */
export default async function run(page) {
  const width = Number(process.env.SHOT_W ?? 1280);
  const height = Number(process.env.SHOT_H ?? 720);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(400);

  return page.evaluate(() => {
    const h = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      return Math.round(el.getBoundingClientRect().height);
    };
    const scrollable = [...document.querySelectorAll('.dash *')]
      .filter((el) => el.scrollHeight > el.clientHeight + 4 && getComputedStyle(el).overflowY !== 'visible')
      .slice(0, 8)
      .map((el) => ({
        cls: String(el.className).slice(0, 40),
        scrollH: el.scrollHeight,
        clientH: el.clientHeight,
      }));

    return {
      viewport: [innerWidth, innerHeight],
      main: h('.main'),
      mainScrollH: document.querySelector('.main').scrollHeight,
      dash: h('.dash'),
      head: h('.dash__head'),
      kpis: h('.dash__kpis'),
      donut: h('.dash__donut'),
      scanner: h('.dash__scanner'),
      right: h('.dash__right'),
      trendCard: h('.dash__right > .card'),
      actionsBlock: h('.dash__right > .stack'),
      gridRows: getComputedStyle(document.querySelector('.dash')).gridTemplateRows,
      scrollable,
    };
  });
}
