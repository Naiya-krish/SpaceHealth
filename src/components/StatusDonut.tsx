/**
 * StatusDonut: replaces the confusing readiness ring.
 *
 * A segmented donut of ACT / WATCH / NORMAL / NO DATA counts. The centre shows
 * how many items need attention ("2 need attention"), never a made-up score.
 * The legend carries icon + word. Clicking a segment filters the KPI and chip
 * rows. Counts come straight from the engine output, so the donut, the KPI
 * cards and the body regions cannot disagree.
 */
import { useMemo } from 'react';
import type { IndicatorResult } from '../engine';
import { DONUT_ORDER, countStatuses } from './donutCounts';
import { CHIP_COLOR, CHIP_NAMES, type ChipKey } from './statusMeta';
import { StatusChipIcon } from './StatusChip';

export interface StatusDonutProps {
  indicators: readonly IndicatorResult[];
  /** Currently filtered state, or null for "show everything". */
  filter: ChipKey | null;
  onFilter: (key: ChipKey | null) => void;
}

export function StatusDonut({ indicators, filter, onFilter }: StatusDonutProps) {
  const counts = useMemo(() => countStatuses(indicators), [indicators]);
  const size = 132;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const values: Record<ChipKey, number> = {
    2: counts.act,
    1: counts.watch,
    0: counts.normal,
    none: counts.none,
  };

  // Each segment's offset is the sum of the lengths before it, so nothing is
  // mutated while mapping. A zero-count segment is not drawn.
  const lengths = DONUT_ORDER.map((key) =>
    counts.total === 0 ? 0 : (values[key] / counts.total) * circumference,
  );
  const segments = DONUT_ORDER.map((key, index) => ({
    key,
    value: values[key],
    length: lengths[index] ?? 0,
    offset: lengths.slice(0, index).reduce((sum, l) => sum + l, 0),
  }));

  const centerNumber = counts.needAttention;
  const centerLabel = centerNumber === 1 ? 'NEEDS ATTENTION' : 'NEED ATTENTION';

  return (
    <section className="donut-card" aria-labelledby="donut-title">
      <h2 className="card__title" id="donut-title">
        Status overview
      </h2>
      <div className="donut__figure">
        <svg
          className="donut__svg"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Status overview: ${counts.act} act, ${counts.watch} watch, ${counts.normal} normal, ${counts.none} with no data. ${centerNumber} ${centerLabel.toLowerCase()}.`}
        >
          <circle
            className="donut__track"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
          />
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {segments.map((seg) =>
              seg.value === 0 ? null : (
                <circle
                  key={String(seg.key)}
                  className="donut__segment"
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  strokeWidth={filter === null || filter === seg.key ? stroke : 8}
                  stroke={CHIP_COLOR[seg.key]}
                  strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                  strokeDashoffset={-seg.offset}
                  data-active={filter === seg.key}
                />
              ),
            )}
          </g>
          <text
            className="donut__center-number"
            x={size / 2}
            y={size / 2 + 2}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {centerNumber}
          </text>
          <text
            className="donut__center-label"
            x={size / 2}
            y={size / 2 + 24}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {centerLabel}
          </text>
        </svg>

        <div className="donut__legend" role="group" aria-label="Filter by status">
          {DONUT_ORDER.map((key) => {
            const active = filter === key;
            return (
              <button
                key={String(key)}
                type="button"
                className="donut__legend-item"
                data-status={key}
                aria-pressed={active}
                onClick={() => onFilter(active ? null : key)}
                aria-label={`${CHIP_NAMES[key]}: ${values[key]}. ${
                  active ? 'Clear filter' : 'Filter by this status'
                }.`}
              >
                {/* Dot + icon + word: the word is the visible label here, so
                    the legend reads even in grayscale. */}
                <span className="donut__legend-icon" aria-hidden="true">
                  <StatusChipIcon status={key} size={11} />
                </span>
                <span className="donut__legend-word">{CHIP_NAMES[key]}</span>
                <span className="donut__legend-count">{values[key]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
