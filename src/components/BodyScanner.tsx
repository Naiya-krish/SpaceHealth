/**
 * BodyScanner: an original inline SVG wireframe figure with five clickable
 * regions. No third-party anatomy images, no 3D model, no agency insignia.
 *
 * One status value per region drives the fill through CSS variables
 * (`data-status`), so the map, the callouts and the banner always agree.
 *
 * Accessibility: every region is a focusable button with an accessible name
 * that includes its status and key value, e.g.
 * "Heart, Watch, heart rate 98 beats per minute".
 */
import { useId } from 'react';
import { content } from '../content';
import { STATUS_WORDS, type RegionKey, type StatusLevel } from '../content/types';
import type { RegionResult } from '../engine';
import { StatusChip } from './StatusChip';
import type { ChipKey } from './statusMeta';

export interface BodyScannerProps {
  regions: readonly RegionResult[];
  selected: RegionKey;
  onSelect: (region: RegionKey) => void;
  /** True while the scan animation is playing. */
  scanning: boolean;
  /** Regions that have been "locked" by the scan beam. */
  locked: ReadonlySet<RegionKey>;
  reducedMotion: boolean;
}

/**
 * Where each region sits on the 200x320 figure, which side its callout is on,
 * and how far down the stage that callout sits. Chips are spread down the two
 * gutters so they never collide with each other.
 *
 * Anatomy on this viewBox:
 *   head     y   7..45     torso   y  58..174
 *   chest    y  76..120    abdomen y 122..160
 *   legs     y 150..290
 *
 * The heart sits LEFT of centre and the lungs flank the sternum, so the heart
 * is not hidden inside the lungs. The stomach is lower, in the abdomen.
 */
const LAYOUT: Record<
  RegionKey,
  { cx: number; cy: number; side: 'left' | 'right'; chipY: number }
> = {
  // Anatomy on the 200x278 viewBox: head 6..44, chest 76..112,
  // abdomen 112..156, legs 156..252. Chips are spread down the gutters.
  brain: { cx: 100, cy: 24, side: 'left', chipY: 9 },
  heart: { cx: 88, cy: 84, side: 'right', chipY: 29 },
  immune: { cx: 110, cy: 86, side: 'left', chipY: 50 },
  metabolism: { cx: 94, cy: 122, side: 'right', chipY: 71 },
  bones: { cx: 100, cy: 100, side: 'left', chipY: 91 },
};

/**
 * A region has no status at all when nothing in it was measured. That must be
 * shown as NO DATA, never as green NORMAL.
 */
function regionHasData(region: RegionResult): boolean {
  return region.indicators.some((i) => i.measured);
}

/** The chip state for a region: NO DATA when nothing in it was measured. */
function regionChip(region: RegionResult): ChipKey {
  return regionHasData(region) ? region.status : 'none';
}

/**
 * The key value shown in a callout: the driving indicator, else the first
 * measured one. Kept to value + short unit so the chip fits its gutter.
 */
function keyValue(region: RegionResult): string {
  const driver = region.driver
    ? region.indicators.find((i) => i.metric === region.driver)
    : region.indicators.find((i) => i.measured);
  if (!driver || driver.value === null) return '—';
  const t = content.thresholds[driver.metric];
  // Short units only, so the chip always fits its gutter.
  const unit =
    driver.metric === 'sys' || driver.metric === 'dia'
      ? ''
      : driver.metric === 'spo2'
        ? '%'
        : t.unit;
  return `${driver.value.toFixed(t.precision)}${unit ? ` ${unit}` : ''}`;
}

function accessibleName(region: RegionResult): string {
  if (!regionHasData(region)) return `${region.label}, no data, not measured today`;
  const driver = region.driver
    ? region.indicators.find((i) => i.metric === region.driver)
    : region.indicators.find((i) => i.measured);
  const status = STATUS_WORDS[region.status];
  if (!driver || driver.value === null) return `${region.label}, ${status}, no reading today`;
  const t = content.thresholds[driver.metric];
  return `${region.label}, ${status}, ${t.label.toLowerCase()} ${driver.value.toFixed(t.precision)} ${t.unit}`;
}

/**
 * Short chip names. Every chip is icon + name + value and must fit a 190px
 * gutter, so names stay to one short word.
 */
const CHIP_NAMES_FOR_REGION: Record<RegionKey, string> = {
  brain: 'Brain',
  heart: 'Heart',
  immune: 'Immune',
  metabolism: 'Metabolic',
  bones: 'Bones',
};

export function BodyScanner({
  regions,
  selected,
  onSelect,
  scanning,
  locked,
  reducedMotion,
}: BodyScannerProps) {
  const titleId = useId();
  const byRegion = new Map(regions.map((r) => [r.region, r]));

  return (
    <div className="scanner__stage">
      <div className="radar" aria-hidden="true">
        {!reducedMotion ? <div className="radar__sweep" /> : null}
      </div>
      <div className="crosshair" aria-hidden="true" />

      <svg
        className="scanner__svg"
        viewBox="0 0 200 278"
        role="group"
        aria-labelledby={titleId}
      >
        <title id={titleId}>Body scanner. Five regions, each with a status.</title>

        {/*
         * Original front-view silhouette: head, neck, shoulders, torso, arms and
         * legs as one smooth outline. Decoration only; drawing authored here, no
         * third-party anatomy image.
         */}
        <defs>
          <linearGradient id="figure-glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(56,214,255,0.10)" />
            <stop offset="100%" stopColor="rgba(56,214,255,0.02)" />
          </linearGradient>
        </defs>
        <g aria-hidden="true">
          {/*
           * Front-view figure, centred on x = 100. Built from rounded rectangles
           * and ellipses only: their geometry is exact by construction.
           *
           * Key overlaps (this is what makes it read as one body):
           *   arms  x 54..74 and 126..146  -> the torso starts at x 62, so each
           *         arm is INSIDE the torso edge by 8 units at the shoulder.
           *   legs  x 72..96 and 104..128  -> the torso ends at y 152, so the
           *         legs start 10 units inside the hip.
           *   neck  x 92..108, y 42..60    -> overlaps head (bottom y 43) and
           *         torso (top y 56) at both ends.
           *
           *   head   circle  cx100 cy24  r19
           *   torso  rect    x62 y56 w76 h96  rx16
           *   arms   rect    x54/x126  y60  w20 h108  rx10
           *   legs   rect    x72/x104  y142 w24 h104  rx9
           *   feet   ellipse cx84/cx116 cy248 rx15 ry6
           */}
          <ellipse className="figure-platform" cx="100" cy="250" rx="52" ry="6" />

          {/*
           * Draw order matters. The arms and legs are painted FIRST and the torso
           * LAST, so the torso's fill covers every inner edge and the limbs read
           * as growing out of the body rather than lying on top of it.
           */}

          {/*
           * Arms: they tuck 16 units INTO the torso (arm x 60..78 against a
           * torso starting at x 62), and the torso is painted after them, so the
           * inner edge is hidden and the arm reads as part of the body.
           */}
          <rect className="figure-body figure-body--limb" x="60" y="72" width="18" height="94" rx="9" />
          <rect className="figure-body figure-body--limb" x="122" y="72" width="18" height="94" rx="9" />

          {/*
           * Legs: 20 wide, from the hip (y 150) to the ankle (y 236), with a
           * 12-unit crotch gap (x 94..106). The gap runs the FULL length, so the
           * two legs never fuse.
           */}
          <rect className="figure-body figure-body--limb" x="74" y="150" width="20" height="92" rx="7" />
          <rect className="figure-body figure-body--limb" x="106" y="150" width="20" height="92" rx="7" />

          {/* Feet: one sole per leg, centred exactly under each leg (74..94 and
              106..126), so neither is offset. */}
          <rect className="figure-body figure-body--limb" x="70" y="236" width="28" height="11" rx="5" />
          <rect className="figure-body figure-body--limb" x="102" y="236" width="28" height="11" rx="5" />

          {/* Torso: painted last so it covers the inner shoulder and hip edges. */}
          <rect className="figure-body figure-body--torso" x="62" y="56" width="76" height="96" rx="16" />

          {/* Neck, bridging head and torso. */}
          <rect className="figure-body figure-body--neck" x="92" y="42" width="16" height="18" rx="4" />

          {/* Head. */}
          <circle className="figure-body figure-body--head" cx="100" cy="24" r="19" />

          {/*
           * Faint contour lines inside the torso width. Each row is narrower
           * than the outline at that height, so the mesh reads as being inside
           * the body rather than crossing it.
           */}
          <g className="figure-contours">
            {[
              [78, 66, 134],
              [96, 58, 142],
              [116, 56, 144],
              [140, 54, 146],
              [166, 54, 146],
              [196, 58, 142],
              [226, 66, 134],
              [260, 74, 126],
              [300, 76, 124],
              [340, 76, 124],
              [376, 78, 122],
            ].map(([y, x1, x2]) => (
              <line key={y} x1={x1} y1={y} x2={x2} y2={y} />
            ))}
          </g>
        </g>

        {/* Regions. Each is a focusable button with a status-driven fill. */}
        {content.regionOrder.map((key) => {
          const region = byRegion.get(key);
          if (!region) return null;
          const pos = LAYOUT[key];
          const isLocked = !scanning || locked.has(key);
          return (
            <g
              key={key}
              className="region"
              data-status={regionChip(region)}
              data-selected={selected === key}
              data-locked={isLocked}
              role="button"
              tabIndex={0}
              aria-label={accessibleName(region)}
              aria-pressed={selected === key}
              onClick={() => onSelect(key)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(key);
                }
              }}
            >
              {/*
               * Original organ glyphs, each drawn at the region's own anchor.
               * They are intentionally simple silhouettes at this size.
               */}

              {/*
               * Brain: two rounded lobes with a central fissure. Sized to sit
               * INSIDE the head outline (head r 19, glyph half-width 13), so the
               * head reads as a head and the brain as the organ inside it.
               */}
              {key === 'brain' ? (
                <g>
                  <path
                    className="glyph"
                    d={`M${pos.cx - 11} ${pos.cy + 3}
                        C${pos.cx - 14} ${pos.cy - 6} ${pos.cx - 7} ${pos.cy - 12} ${pos.cx - 1} ${pos.cy - 10}
                        C${pos.cx + 2} ${pos.cy - 14} ${pos.cx + 10} ${pos.cy - 11} ${pos.cx + 11} ${pos.cy - 4}
                        C${pos.cx + 14} ${pos.cy + 1} ${pos.cx + 11} ${pos.cy + 7} ${pos.cx + 5} ${pos.cy + 7}
                        L${pos.cx - 4} ${pos.cy + 7}
                        C${pos.cx - 9} ${pos.cy + 7} ${pos.cx - 12} ${pos.cy + 6} ${pos.cx - 11} ${pos.cy + 3}
                        Z`}
                  />
                  <path
                    className="glyph glyph--stroke"
                    d={`M${pos.cx} ${pos.cy - 11} L${pos.cx} ${pos.cy + 6}`}
                  />
                </g>
              ) : null}

              {/* Heart: two lobes and an aorta stub, in the chest. */}
              {key === 'heart' ? (
                <g>
                  <path
                    className="glyph"
                    d={`M${pos.cx} ${pos.cy - 4}
                        C${pos.cx - 3} ${pos.cy - 10} ${pos.cx - 11} ${pos.cy - 8} ${pos.cx - 10} ${pos.cy + 1}
                        C${pos.cx - 9} ${pos.cy + 7} ${pos.cx - 4} ${pos.cy + 11} ${pos.cx} ${pos.cy + 13}
                        C${pos.cx + 4} ${pos.cy + 11} ${pos.cx + 9} ${pos.cy + 7} ${pos.cx + 10} ${pos.cy + 1}
                        C${pos.cx + 11} ${pos.cy - 8} ${pos.cx + 3} ${pos.cy - 10} ${pos.cx} ${pos.cy - 4}
                        Z`}
                  />
                  <path
                    className="glyph glyph--stroke"
                    d={`M${pos.cx + 1} ${pos.cy - 8} l3 -5`}
                  />
                </g>
              ) : null}

              {/* Immune: a pair of lungs flanking the sternum. */}
              {key === 'immune' ? (
                <g>
                  <path
                    className="glyph"
                    d={`M${pos.cx - 3} ${pos.cy - 10}
                        C${pos.cx - 10} ${pos.cy - 10} ${pos.cx - 12} ${pos.cy - 3} ${pos.cx - 11} ${pos.cy + 4}
                        C${pos.cx - 10} ${pos.cy + 9} ${pos.cx - 6} ${pos.cy + 11} ${pos.cx - 3} ${pos.cy + 9}
                        Z`}
                  />
                  <path
                    className="glyph"
                    d={`M${pos.cx + 3} ${pos.cy - 10}
                        C${pos.cx + 10} ${pos.cy - 10} ${pos.cx + 12} ${pos.cy - 3} ${pos.cx + 11} ${pos.cy + 4}
                        C${pos.cx + 10} ${pos.cy + 9} ${pos.cx + 6} ${pos.cy + 11} ${pos.cx + 3} ${pos.cy + 9}
                        Z`}
                  />
                  <path
                    className="glyph glyph--stroke"
                    d={`M${pos.cx} ${pos.cy - 13} L${pos.cx} ${pos.cy + 11}`}
                    opacity={0.6}
                  />
                </g>
              ) : null}

              {/*
               * Metabolism: a stomach, drawn as a single closed bean shape.
               * The oesophagus enters at the top right, the pylorus exits at the
               * bottom left; the outline never crosses itself.
               */}
              {key === 'metabolism' ? (
                <g>
                  <path
                    className="glyph"
                    d={`M${pos.cx + 3} ${pos.cy - 12}
                        C${pos.cx - 2} ${pos.cy - 13} ${pos.cx - 9} ${pos.cy - 10} ${pos.cx - 11} ${pos.cy - 3}
                        C${pos.cx - 13} ${pos.cy + 5} ${pos.cx - 9} ${pos.cy + 11} ${pos.cx - 2} ${pos.cy + 12}
                        C${pos.cx + 5} ${pos.cy + 13} ${pos.cx + 11} ${pos.cy + 8} ${pos.cx + 12} ${pos.cy + 1}
                        C${pos.cx + 13} ${pos.cy - 5} ${pos.cx + 9} ${pos.cy - 11} ${pos.cx + 3} ${pos.cy - 12}
                        Z`}
                  />
                  <path
                    className="glyph glyph--stroke"
                    d={`M${pos.cx + 3} ${pos.cy - 12} L${pos.cx + 2} ${pos.cy - 18}`}
                  />
                </g>
              ) : null}

              {/*
               * Bones: the spine with ribs. Ribs are drawn only above the
               * stomach (up to y 128), so the ladder never crosses the abdomen
               * glyph and the two region icons stay legible.
               */}
              {key === 'bones' ? (
                <g>
                  <path
                    className="glyph glyph--stroke"
                    d={`M${pos.cx} ${pos.cy - 30} L${pos.cx} ${pos.cy + 18}`}
                  />
                  {[-26, -20, -14, -8].map((dy) => (
                    <path
                      key={dy}
                      className="glyph glyph--stroke"
                      d={`M${pos.cx - 11} ${pos.cy + dy + 3} Q${pos.cx} ${pos.cy + dy - 3} ${pos.cx + 11} ${pos.cy + dy + 3}`}
                    />
                  ))}
                </g>
              ) : null}

            </g>
          );
        })}
      </svg>

      {/* Callout chips with leader lines, like the reference layout. */}
      {content.regionOrder.map((key) => {
        const region = byRegion.get(key);
        if (!region) return null;
        const pos = LAYOUT[key];
        const isLocked = !scanning || locked.has(key);
        return (
          <div
            key={key}
            className="callout-anchor"
            data-side={pos.side}
            style={{
              /*
               * Anchors sit at the edge of the figure's column, which is the
               * gutter boundary, so a left chip grows leftward inside the
               * gutter and a right chip grows rightward inside the other.
               */
              /*
               * Anchor at the edge of the figure's column. A left chip grows
               * leftward from here and a right chip grows rightward, so chips
               * stay in the gutters and never cross the body.
               */
              left: pos.side === 'left' ? 'calc(50% - 76px)' : 'calc(50% + 76px)',
              top: `${pos.chipY}%`,
            }}
          >
            <button
              type="button"
              className="callout"
              data-status={regionChip(region)}
              data-side={pos.side}
              data-locked={isLocked}
              style={{ opacity: isLocked ? 1 : 0, transform: isLocked ? 'translateY(-50%)' : 'translateY(calc(-50% + 4px))' }}
              onClick={() => onSelect(key)}
              tabIndex={-1}
              aria-hidden="true"
            >
              <StatusChip status={regionChip(region)} />
              <span className="callout__name">{CHIP_NAMES_FOR_REGION[key]}</span>
              <span className="callout__value">{keyValue(region)}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export type { StatusLevel };
