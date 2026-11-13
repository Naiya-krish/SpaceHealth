/**
 * Checks that the guidance and actions cards scroll INSIDE their own bodies
 * while the page itself never scrolls.
 *   node <skill>/browser.mjs <url> --script scripts/probe-scroll2.mjs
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
    out.push(
      await page.evaluate(
        ({ label }) => {
          const main = document.querySelector('.main');
          const box = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            return {
              clientH: el.clientHeight,
              scrollH: el.scrollHeight,
              innerScrolls: el.scrollHeight > el.clientHeight + 2,
            };
          };
          const bodies = [...document.querySelectorAll('.card__scroll')].map((el) => ({
            label: el.getAttribute('aria-label'),
            clientH: el.clientHeight,
            scrollH: el.scrollHeight,
            innerScrolls: el.scrollHeight > el.clientHeight + 2,
          }));
          const clipped = [...document.querySelectorAll('.card--fill')].filter((card) => {
            const r = card.getBoundingClientRect();
            const body = card.querySelector('.card__scroll');
            if (!body) return false;
            const br = body.getBoundingClientRect();
            // The body must stay inside the card, not spill past its bottom.
            return br.bottom > r.bottom + 1;
          }).length;
          return {
            viewport: label,
            pageScrolls: document.documentElement.scrollHeight > innerHeight + 1,
            mainScrolls: main.scrollHeight > main.clientHeight + 1,
            horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
            mainDetail: `${main.scrollHeight}/${main.clientHeight}`,
            bodies,
            bodiesSpillingOutOfCard: clipped,
          };
        },
        { label: `${w}x${h}` },
      ),
    );
  }
  return out;
}
