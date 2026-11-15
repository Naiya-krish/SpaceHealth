/**
 * BodyScanner: the hologram figure with five clickable regions.
 *
 * The figure is the local `public/body/hologram.webp` image (with a PNG
 * fallback), drawn with `mix-blend-mode: screen` so its dark background
 * disappears into the page. The image carries no labels and no status colours:
 * every status colour on the figure is drawn by this component from the real
 * engine output, as a soft radial glow on each hotspot.
 *
 * One status value per region drives the glow through CSS variables
 * (`data-status`), so the map, the callouts and the banner always agree.
 *
 * Positioning: both the hotspots and the label chips are percentages of the
 * FIGURE BOX, from src/config/bodyHotspots.ts, so they stay on the body at any
 * stage size and can be tuned in one place.
 *
 * Accessibility: every region is a focusable button with an accessible name
 * that includes its status and key value, e.g.
 * "Heart, Watch, heart rate 98 beats per minute".
 */
import type { ReactNode, Ref } from 'react';
import {
  BODY_HOTSPOTS,
  FIGURE_ASPECT,
  FIGURE_INTRINSIC,
  FIGURE_PNG,
  FIGURE_WEBP,
} from '../config/bodyHotspots';
import { content } from '../content';
import { STATUS_WORDS, type RegionKey, type StatusLevel } from '../content/types';
import type { RegionResult } from '../engine';
import { StatusChip } from './StatusChip';
import type { ChipKey } from './statusMeta';
import type { ScanPhase } from './useScanSequence';

export interface BodyScannerProps {
  regions: readonly RegionResult[];
  selected: RegionKey;
  onSelect: (region: RegionKey) => void;
  /** True while the scan animation is playing. */
  scanning: boolean;
  /** Regions that have been "locked" by the scan beam. */
  locked: ReadonlySet<RegionKey>;
  reducedMotion: boolean;
  /** Scan state, mirrored to `data-scan-state` for tests and debugging. */
  scanPhase?: ScanPhase;
  /** 0 to 1 scan progress, mirrored to `data-scan-progress`. */
  scanProgress?: number;
  /** The stage element: the scan loop writes `--scan` and `--beam-y` here. */
  stageRef?: Ref<HTMLDivElement>;
  /** Beam and status text, rendered inside the stage so both share one box. */
  overlay?: ReactNode;
}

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
 * Short chip names. Every chip is icon + name + value and must fit a gutter,
 * so names stay to one short word.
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
  scanPhase = 'idle',
  scanProgress = 0,
  stageRef,
  overlay,
}: BodyScannerProps) {
  const byRegion = new Map(regions.map((r) => [r.region, r]));
  const ordered = content.regionOrder;

  return (
    <div
      className="scanner__stage"
      ref={stageRef}
      data-scan-state={scanPhase}
      data-scan-progress={scanProgress.toFixed(3)}
      data-locked={[...locked].join(' ')}
    >
      <div className="radar" aria-hidden="true">
        {!reducedMotion ? <div className="radar__sweep" /> : null}
      </div>
      <div className="crosshair" aria-hidden="true" />

      {/* The figure box: a portrait 3:4 frame that both the image and the
          hotspot percentages are measured against. */}
      <div className="figure" style={{ aspectRatio: String(FIGURE_ASPECT) }}>
        <p className="sr-only">Body scanner. Five regions, each with a status.</p>

        {/* 1. Base figure: dim, the "not scanned yet" state. */}
        <picture>
          <source srcSet={FIGURE_WEBP} type="image/webp" />
          <img
            className="figure__img figure__img--base"
            src={FIGURE_PNG}
            alt=""
            aria-hidden="true"
            /* The REAL intrinsic size: the same ratio as the box, so the body
               fills the box exactly and the hotspot percentages are true. */
            width={FIGURE_INTRINSIC.width}
            height={FIGURE_INTRINSIC.height}
            decoding="async"
          />
        </picture>

        {/* 2. Lit figure: the same image, revealed head to toe by the beam. */}
        <img
          className="figure__img figure__img--lit"
          src={FIGURE_WEBP}
          alt=""
          aria-hidden="true"
          width={FIGURE_INTRINSIC.width}
          height={FIGURE_INTRINSIC.height}
          decoding="async"
        />

        {/* 3. Platform glow under the feet, on the figure's centre line. */}
        <div className="figure__platform" aria-hidden="true" />

        {/* 4. Hotspot glows and ring markers, all positioned from the config. */}
        {ordered.map((key) => {
          const region = byRegion.get(key);
          if (!region) return null;
          const spot = BODY_HOTSPOTS[key];
          const isLocked = !scanning || locked.has(key);
          return (
            <span
              key={key}
              className="hotspot"
              data-status={regionChip(region)}
              data-selected={selected === key}
              data-locked={isLocked}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              aria-hidden="true"
            >
              <span className="hotspot__glow" />
              <span className="hotspot__ring" />
            </span>
          );
        })}

        {/* 5. The real buttons: invisible over each hotspot, so a click, Enter
            or Space opens the region and the accessible name carries the data. */}
        {ordered.map((key) => {
          const region = byRegion.get(key);
          if (!region) return null;
          const spot = BODY_HOTSPOTS[key];
          return (
            <button
              key={key}
              type="button"
              className="region"
              data-status={regionChip(region)}
              data-selected={selected === key}
              aria-pressed={selected === key}
              aria-label={accessibleName(region)}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => onSelect(key)}
            >
              <span className="sr-only">{region.label}</span>
            </button>
          );
        })}

      </div>

      {/* 6. Label chips: a layer spanning the whole stage, so a chip can sit at
          the stage's gutter edge while its leader line points back at the
          figure. Inside the figure box they overlapped the body. */}
      <div className="callout-layer">
        {ordered.map((key) => {
          const region = byRegion.get(key);
          if (!region) return null;
          const spot = BODY_HOTSPOTS[key];
          // The hook locks a region only once the beam has crossed it, so the
          // chips pop in one by one instead of all at once when the scan starts.
          const isLocked = !scanning || locked.has(key);
          return (
            <div
              key={key}
              className="callout-anchor"
              data-side={spot.side}
              data-locked={isLocked}
              style={{ top: `${spot.chipY}%` }}
              aria-hidden="true"
            >
              <span className="callout-anchor__line" />
              <button
                type="button"
                className="callout"
                data-status={regionChip(region)}
                data-side={spot.side}
                data-locked={isLocked}
                onClick={() => onSelect(key)}
                tabIndex={-1}
              >
                <StatusChip status={regionChip(region)} />
                <span className="callout__name">{CHIP_NAMES_FOR_REGION[key]}</span>
                <span className="callout__value">{keyValue(region)}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Beam, trail and scan status text, inside the stage so `top` is the stage. */}
      {overlay}
    </div>
  );
}

export type { StatusLevel };
