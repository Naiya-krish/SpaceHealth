/**
 * Hotspot and label positions for the hologram body on the Body page.
 *
 * Every value is a percentage of the FIGURE BOX (the image's own width and
 * height, not the page or the stage), so the markers stay on the body when the
 * stage is resized. The figure is portrait (3:4), which is why the x values
 * sit close to 50: the body is narrow inside its box.
 *
 * This is the ONE place to tune them: change a number here, not in a component
 * or a stylesheet.
 *
 * Anatomy reference for the current image (head at the top, feet at the bottom):
 *   head        y   3..13
 *   chest       y  20..33
 *   abdomen     y  34..48
 *   pelvis/legs y  48..92
 */
import type { RegionKey } from '../content/types';

export type HotspotSide = 'left' | 'right';

export interface BodyHotspot {
  /** Centre of the hotspot on the figure box, in percent from the top-left. */
  x: number;
  y: number;
  /** Which gutter the label chip sits in. Labels never overlap the body. */
  side: HotspotSide;
  /** Vertical centre of the label chip, in percent of the figure box. */
  chipY: number;
}

/*
 * Read off the RENDERED figure with a 10% grid drawn over the FIGURE BOX.
 * Reference: docs/images/screenshots/render-grid.png (box == image: 440:1296,
 * object-fit: fill, offset 0,0), so these percentages are true on-body positions.
 *
 * The grid line at x 50% runs down the skull, sternum and spine, so the
 * MIDLINE IS 50%. The figure is much TALLER in the box than a 3:4 body: the
 * crown is at y ~4% and the feet at y ~93%, which is why the first guesses
 * (heart y 20-33) all sat too high or too low.
 *
 *   crown y  3%     skull y 3-9%       shoulders y 11%    feet y 97%
 *   brain   x 53%, y  5%      heart  x 55%, y 20%
 *   lungs   x 42-47%, y 14-21%   left lung centre x 44%, y 17%
 *   stomach x 54%, y 24%      spine x 50%, ribs y 13-23%
 *
 * The head sits slightly RIGHT of the box centre (x ~53%), and the heart and
 * stomach are right of the sternum. chipY is spread down the gutters so the
 * five chips never collide, and it does not move a hotspot.
 */
/*
 * Derived from a measured row-width profile of hologram.png (see
 * scripts/probe-bounds.mjs), which fixes the anatomy for good:
 *
 *   y  4-12%  head      (width ~120-140px of 440)
 *   y  14%    neck      (narrowest row ~121px)
 *   y 16-26%  chest/ribcage (253-339px)
 *   y 28-38%  abdomen   (330-376px)
 *   y 40-56%  hips/thighs (widest, 384-430px)
 *   y 58-98%  legs, feet and platform
 *
 * The torso centre line is x ~44%, NOT 50%: the figure is drawn slightly left
 * of the frame's centre (the head, sternum and spine all sit on x 44). Placing
 * hotspots at 50 put every ring to the right of its organ.
 */
export const BODY_HOTSPOTS: Record<RegionKey, BodyHotspot> = {
  // Brain: inside the skull, a little below the crown.
  brain: { x: 46, y: 6, side: 'right', chipY: 6 },
  // Heart: the heart organ, a little right of the sternum.
  heart: { x: 50, y: 27, side: 'right', chipY: 27 },
  // Immune: the left lung, viewer's LEFT of the midline (x 50).
  immune: { x: 34, y: 26, side: 'left', chipY: 26},
  // Metabolic: the stomach, tucked under the left ribs.
  metabolism: { x: 47, y: 45, side: 'left', chipY: 45},
  // Bones: the ribcage and vertebral column.
  bones: { x: 28, y: 60, side: 'left', chipY: 60 },
};

/**
 * The figure box ratio. This MUST match the image file itself:
 * hologram.webp is 440 x 1296, a tall portrait strip, NOT a plain 3:4 photo.
 * With a mismatched box `object-fit: contain` shrinks the body into the middle
 * of the box and pins it to one edge, so every hotspot percentage lands off the
 * organ even though the number in this file is right.
 */
export const FIGURE_ASPECT = 440 / 1296;
/** The image's intrinsic size, in pixels (width x height). */
export const FIGURE_INTRINSIC = { width: 440, height: 1296 } as const;

/** The local, offline figure. Both files ship in /public/body. */
export const FIGURE_WEBP = '/body/hologram.webp';
export const FIGURE_PNG = '/body/hologram.png';

/**
 * The scan clips the figure head to toe. These are the same 0..1 fractions the
 * hotspot y values use, so the beam crosses a hotspot at its own y.
 */
export const SCAN_TOP = 0.02;
export const SCAN_BOTTOM = 0.98;

/** Where a hotspot locks on, as a 0..1 fraction of the figure height. */
export function lockFraction(key: RegionKey): number {
  return BODY_HOTSPOTS[key].y / 100;
}
