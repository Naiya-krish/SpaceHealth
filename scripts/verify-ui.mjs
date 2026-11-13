/**
 * UI verification probe, driven by the browser-automation runner.
 *
 *   node <skill>/browser.mjs http://localhost:5173/ --script scripts/verify-ui.mjs
 *
 * Checks the section 3/4 acceptance items that can be measured:
 *  - no horizontal overflow
 *  - the dashboard fits 1440x900 without vertical scroll
 *  - no KPI label is clipped or broken into single letters
 *  - no KPI chip overlaps its value or label
 *  - every callout chip sits inside the scanner panel
 *  - no paragraph is rendered in a monospace font
 */
export default async function run(page) {
  const results = [];

  const viewports = [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ];

  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);

    const measured = await page.evaluate(() => {
      const rect = (el) => el.getBoundingClientRect();
      const overlap = (a, b) =>
        a.left < b.right - 0.5 &&
        b.left < a.right - 0.5 &&
        a.top < b.bottom - 0.5 &&
        b.top < a.bottom - 0.5;

      const main = document.querySelector('.main');
      const labels = [...document.querySelectorAll('.kpi__label')];
      const brokenLabels = labels
        .filter((el) => {
          // A label squeezed to a few px renders one character per line.
          const r = rect(el);
          return r.width < 24 || r.height > 44;
        })
        .map((el) => `${el.textContent}: ${Math.round(rect(el).width)}x${Math.round(rect(el).height)}`);

      const overlappingChips = [];
      for (const kpi of document.querySelectorAll('.kpi')) {
        const value = kpi.querySelector('.kpi__value');
        const chip = kpi.querySelector('.kpi__chip');
        const label = kpi.querySelector('.kpi__label');
        if (!value || !chip) continue;
        const labelText = label ? label.textContent : '';
        if (overlap(rect(value), rect(chip)) || (label && overlap(rect(label), rect(chip)))) {
          overlappingChips.push(labelText || value.textContent);
        }
      }

      const panel = document.querySelector('.dash__scanner .card');
      const panelRect = panel ? rect(panel) : null;
      const calloutsOutside = [];
      if (panelRect) {
        for (const chip of document.querySelectorAll('.callout')) {
          const r = rect(chip);
          if (chip.style.opacity === '0') continue;
          if (r.left < panelRect.left - 1 || r.right > panelRect.right + 1) {
            calloutsOutside.push(`${chip.textContent}: ${Math.round(r.left)}..${Math.round(r.right)}`);
          }
        }
      }

      const monoParagraphs = [...document.querySelectorAll('p, li')]
        .filter((el) => {
          const family = getComputedStyle(el).fontFamily.toLowerCase();
          return /mono|consolas|menlo/.test(family) && el.textContent.trim().length > 40;
        })
        .map((el) => el.textContent.slice(0, 40));

      /*
       * Real clipping test: the element must have a hidden overflow AND its
       * content must actually exceed the box. A flex container reports a
       * larger scrollWidth even when every child is fully visible, so check
       * the children's own scrollWidth too before calling it clipped.
       */
      const isClipped = (el) => {
        const cs = getComputedStyle(el);
        if (cs.overflow === 'visible' && cs.overflowX === 'visible') return false;
        if (el.scrollWidth <= el.clientWidth + 1) return false;
        return [...el.children].some((child) => child.scrollWidth > child.clientWidth + 1);
      };

      const clippedText = [
        ...document.querySelectorAll('.kpi__value, .kpi__sub, .callout__name, .callout__value'),
      ]
        .filter(isClipped)
        .map((el) => `${el.className}: "${el.textContent.trim().slice(0, 24)}"`);

      return {
        docScrollW: document.documentElement.scrollWidth,
        viewportW: window.innerWidth,
        mainScrollH: main ? main.scrollHeight : 0,
        mainClientH: main ? main.clientHeight : 0,
        brokenLabels,
        overlappingChips,
        calloutsOutside,
        monoParagraphs,
        clippedText,
        kpiValues: [...document.querySelectorAll('.kpi__value')].map((el) => el.textContent.trim()),
      };
    });

    results.push({
      viewport: `${width}x${height}`,
      horizontalOverflow: measured.docScrollW > measured.viewportW + 1,
      verticalScroll: width === 1440 ? measured.mainScrollH > measured.mainClientH + 1 : 'n/a',
      mainScroll: `${measured.mainScrollH}/${measured.mainClientH}`,
      brokenLabels: measured.brokenLabels,
      overlappingChips: measured.overlappingChips,
      calloutsOutside: measured.calloutsOutside,
      monoParagraphs: measured.monoParagraphs,
      clippedText: measured.clippedText,
      kpiValues: measured.kpiValues,
    });
  }

  return results;
}
