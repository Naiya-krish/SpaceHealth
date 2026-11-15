/**
 * TEMPORARY: decode hologram.png in the page and report the exact bounding box
 * of the lit figure, plus a per-row width profile, in % of the 440x1296 frame.
 */
export default async function run(page) {
  return page.evaluate(async () => {
    const img = new Image();
    img.src = '/body/hologram.png';
    await img.decode();
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // Ignore the very edge: a few watermarked/glow pixels live there.
    const inset = 4;
    const { data } = ctx.getImageData(0, 0, W, H);
    const lum = (x, y) => {
      const i = (y * W + x) * 4;
      return Math.max(data[i], data[i + 1], data[i + 2]);
    };

    let minX = W, maxX = 0, minY = H, maxY = 0;
    const rowWidth = [];
    for (let y = inset; y < H - inset; y += 1) {
      let rMin = -1;
      let rMax = -1;
      for (let x = inset; x < W - inset; x += 1) {
        if (lum(x, y) > 55) {
          if (rMin < 0) rMin = x;
          rMax = x;
        }
      }
      if (rMin >= 0) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (rMin < minX) minX = rMin;
        if (rMax > maxX) maxX = rMax;
      }
      rowWidth.push(rMax - rMin);
    }

    const pctX = (x) => Math.round((x / W) * 1000) / 10;
    const pctY = (y) => Math.round((y / H) * 1000) / 10;

    // Width profile at 2% steps, so the head/chest/hip boundaries are visible.
    const profile = [];
    for (let f = 0; f <= 1.0001; f += 0.02) {
      const y = Math.round(f * (H - 1));
      profile.push([Math.round(f * 100), rowWidth[y - inset] ?? 0]);
    }

    // The narrowest row in the top 20% is the neck: that separates head/torso.
    return {
      size: [W, H],
      bodyBox: { x: [pctX(minX), pctX(maxX)], y: [pctY(minY), pctY(maxY)] },
      profile,
    };
  });
}
