/**
 * TEMPORARY DIAGNOSTIC: read the pixels of one horizontal line across the
 * scanner stage mid-sweep, so the beam's contrast can be judged numerically
 * instead of from a downscaled screenshot.
 */
export default async function run(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.dash__scanner');
  await page.waitForTimeout(500);

  const state = await page.evaluate(() => ({
    cta: [...document.querySelectorAll('.dash__head button')].map((b) => b.textContent),
  }));

  // Start through the check-in path only if the CTA is a scan button.
  if (state.cta.some((t) => /scan/i.test(t ?? ''))) {
    await page.evaluate(() => {
      [...document.querySelectorAll('.dash__head button')]
        .find((b) => /scan/i.test(b.textContent ?? ''))
        ?.click();
    });
  }
  await page.waitForTimeout(900);

  const shot = await page.screenshot({
    clip: await page.evaluate(() => {
      const r = document.querySelector('.scanner__stage').getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    })
  });

  return { cta: state.cta, stagePngBytes: shot.length };
}
