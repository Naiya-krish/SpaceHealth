/**
 * BodyPreview: the Dashboard's still preview of the body scanner.
 *
 * The Dashboard is not the place for the scan: it shows one static frame of the
 * same hologram and hands off to the Body page, which owns the animation. The
 * preview shows the region statuses so the dashboard still answers "what is
 * wrong, and where" at a glance.
 */
import {
  BODY_HOTSPOTS,
  FIGURE_ASPECT,
  FIGURE_INTRINSIC,
  FIGURE_PNG,
  FIGURE_WEBP,
} from '../config/bodyHotspots';
import { content } from '../content';
import type { RegionResult } from '../engine';
import { StatusChip } from './StatusChip';
import { chipKey } from './statusMeta';

export interface BodyPreviewProps {
  regions: readonly RegionResult[];
  /** Opens the Body page and starts the scan. */
  onOpen: () => void;
}

export function BodyPreview({ regions, onOpen }: BodyPreviewProps) {
  const byRegion = new Map(regions.map((r) => [r.region, r]));

  return (
    <div className="body-preview">
      {/* A still frame: the same figure, no beam, no rotation. Decorative. */}
      <div className="body-preview__figure" style={{ aspectRatio: String(FIGURE_ASPECT) }} aria-hidden="true">
        <picture>
          <source srcSet={FIGURE_WEBP} type="image/webp" />
          <img
            className="body-preview__img"
            src={FIGURE_PNG}
            alt=""
            width={FIGURE_INTRINSIC.width}
            height={FIGURE_INTRINSIC.height}
            decoding="async"
          />
        </picture>
        {content.regionOrder.map((key) => {
          const region = byRegion.get(key);
          if (!region) return null;
          const spot = BODY_HOTSPOTS[key];
          const chip = chipKey(region.indicators.some((i) => i.measured), region.status);
          return (
            <span
              key={key}
              className="body-preview__dot"
              data-status={chip}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            />
          );
        })}
      </div>

      <div className="body-preview__side">
        <ul className="body-preview__list">
          {content.regionOrder.map((key) => {
            const region = byRegion.get(key);
            if (!region) return null;
            return (
              <li key={key}>
                <span>{region.label}</span>
                <StatusChip
                  status={chipKey(region.indicators.some((i) => i.measured), region.status)}
                />
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn--primary" onClick={onOpen}>
          Open body scanner
        </button>
      </div>
    </div>
  );
}
