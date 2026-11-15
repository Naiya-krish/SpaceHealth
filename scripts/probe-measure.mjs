/**
 * TEMPORARY: measure organ centres in the rendered figure, in % of the figure
 * box, by sampling the image's own pixels. Prints a coarse ASCII map of the
 * body plus the centre of the warm (heart/liver) pixels, so the hotspot values
 * can be set from data instead of guesswork.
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

    const at = (x, y) => {
      const i = (Math.round(y) * W + Math.round(x)) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    };
    const lum = (x, y) => {
      const [r, g, b] = at(x, y);
      return (r + g + b) / 3;
    };

    // 1. Body bounding box: pixels brighter than the background.
    let minX = W, maxX = 0, minY = H, maxY = 0;
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        if (lum(x, y) > 45) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    // 2. Warm pixels = the heart (red clearly above blue).
    let wx = 0, wy = 0, wc = 0, wminY = H, wmaxY = 0, wminX = W, wmaxX = 0;
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        const [r, g, b] = at(x, y);
        if (r > 90 && r > b + 30 && r >= g) {
          wx += x; wy += y; wc += 1;
          if (y < wminY) wminY = y;
          if (y > wmaxY) wmaxY = y;
          if (x < wminX) wminX = x;
          if (x > wmaxX) wmaxX = x;
        }
      }
    }

    // 3. A coarse ASCII map (44 x 40 cells) for the overall silhouette.
    const cols = 44;
    const rows = 40;
    const cw = W / cols;
    const ch = H / rows;
    const ramp = ' .:-=+*#%@';
    const map = [];
    for (let r = 0; r < rows; r += 1) {
      let line = '';
      for (let col = 0; col < cols; col += 1) {
        let sum = 0;
        let n = 0;
        for (let y = r * ch; y < (r + 1) * ch; y += 2) {
          for (let x = col * cw; x < (col + 1) * cw; x += 2) {
            sum += lum(x, y);
            n += 1;
          }
        }
        const v = sum / n;
        line += ramp[Math.min(9, Math.floor((v / 190) * 9))];
      }
      map.push(line);
    }

    const pct = (v, total) => Math.round((v / total) * 1000) / 10;

    return {
      bodyBox: {
        x: [pct(minX, W), pct(maxX, W)],
        y: [pct(minY, H), pct(maxY, H)],
      },
      warm: wc
        ? {
          pixels: wc,
          centre: [pct(wx / wc, W), pct(wy / wc, H)],
          y: [pct(wminY, H), pct(wmaxY, H)],
          x: [pct(wminX, W), pct(wmaxX, W)],
          top: pct(wminY, H),
        }
        : null,
      map,
    };
  });
}
