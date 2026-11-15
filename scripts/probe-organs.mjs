/**
 * TEMPORARY: find the organs in the image by colour, in figure-box percentages.
 * The heart is the warmest (most magenta/orange) organ; the others are cyan, so
 * we report horizontal extents per row band to locate the head, lungs, heart
 * and stomach. Run in the page so the image is already decoded and scaled.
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
  await page.waitForTimeout(500);

  return page.evaluate(async () => {
    const img = document.querySelector('.body-view .figure__img--base');
    await img.decode();
    const W = 440;
    const H = 1296;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, W, H);
    const { data } = ctx.getImageData(0, 0, W, H);

    // Per row: the leftmost/rightmost lit pixel (the body silhouette), and
    // the mean x of the "warm" pixels (the heart is warmer than the cyan mesh).
    const rows = [];
    for (let y = 0; y < H; y += 1) {
      let minX = -1;
      let maxX = -1;
      let warmSum = 0;
      let warmCount = 0;
      for (let x = 0; x < W; x += 1) {
        const i = (y * W + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lit = Math.max(r, g, b) > 60;
        if (lit) {
          if (minX < 0) minX = x;
          maxX = x;
        }
        // Warm = red clearly above blue: the heart and liver, not the cyan mesh.
        if (r > 110 && r > b + 25 && g < r) {
          warmSum += x;
          warmCount += 1;
        }
      }
      rows.push({ y, minX, maxX, warmX: warmCount > 3 ? warmSum / warmCount : null, warmCount });
    }

    const pct = (x) => Math.round((x / W) * 1000) / 10;
    const yPct = (y) => Math.round((y / H) * 1000) / 10;

    // Body silhouette extents.
    const litRows = rows.filter((r) => r.minX >= 0);
    const top = litRows[0]?.y ?? 0;
    const bottom = litRows[litRows.length - 1]?.y ?? H - 1;

    // The warm cluster = the heart.
    const warm = rows.filter((r) => r.warmX !== null);
    const heartTop = warm[0]?.y;
    const heartBottom = warm[warm.length - 1]?.y;
    let hy = null;
    let hx = null;
    if (warm.length) {
      hy = yPct((heartTop + heartBottom) / 2);
      const mid = rows.filter((r) => r.y > (heartTop + heartBottom) / 2 - 20 && r.y < (heartTop + heartBottom) / 2 + 20 && r.warmX !== null);
      hx = pct(mid.reduce((a, r) => a + r.warmX, 0) / Math.max(1, mid.length));
    }

    // Sample widths at key heights so head/torso can be placed.
    const at = (f) => {
      const r = rows[Math.round(top + (bottom - top) * f)];
      return r ? [pct(r.minX), pct(r.maxX)] : null;
    };

    return {
      body: { top: yPct(top), bottom: yPct(bottom) },
      head: { span: at(0.03), at0_06: at(0.06), at0_1: at(0.1) },
      shoulders: at(0.16),
      chest: at(0.25),
      midTorso: at(0.32),
      waist: at(0.4),
      hips: at(0.48),
      heart: { x: hx, y: hy, top: yPct(heartTop), bottom: yPct(heartBottom) },
      warmRowCount: warm.length,
    };
  });
}
