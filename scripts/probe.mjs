/**
 * Geometry probe at a fixed viewport, driven by the browser-automation runner.
 *   SHOT_W=1440 SHOT_H=900 node <skill>/browser.mjs <url> --script scripts/probe.mjs
 * Reports whether the KPI numbers actually fit their cards.
 */
export default async function run(page) {
  const width = Number(process.env.SHOT_W ?? 1440);
  const height = Number(process.env.SHOT_H ?? 900);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(500);

  return page.evaluate(() => {
    const main = document.querySelector('.main');
    const cards = [...document.querySelectorAll('.kpi')];
    const vals = [...document.querySelectorAll('.kpi__value')].map((v) => ({
      text: v.textContent.trim(),
      boxW: Math.round(v.getBoundingClientRect().width),
      scrollW: v.scrollWidth,
      clientW: v.clientWidth,
      clipped: v.scrollWidth > v.clientWidth + 1,
    }));
    const callouts = [...document.querySelectorAll('.callout')].map((c) => ({
      text: c.textContent.trim(),
      visible: getComputedStyle(c).opacity !== '0',
      w: Math.round(c.getBoundingClientRect().width),
      clipped: c.scrollWidth > c.clientWidth + 1,
    }));
    return {
      viewport: [innerWidth, innerHeight],
      mainScroll: `${main.scrollHeight}/${main.clientHeight}`,
      fitsWithoutScroll: main.scrollHeight <= main.clientHeight + 1,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
      cardWidths: cards.map((c) => Math.round(c.getBoundingClientRect().width)),
      kpiValues: vals,
      callouts,
      dashCols: getComputedStyle(document.querySelector('.dash')).gridTemplateColumns,
    };
  });
}
