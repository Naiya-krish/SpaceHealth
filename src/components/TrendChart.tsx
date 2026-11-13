/**
 * TrendChart: a hand-drawn SVG line chart with a shaded normal band, a trend
 * arrow and a trend sentence. Every chart has a text summary and a data-table
 * toggle, so it is readable without seeing the picture.
 */
import { useId, useState } from 'react';
import { content } from '../content';
import type { CheckIn, MetricKey } from '../content/types';
import type { Trend } from '../engine';
import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon } from './icons';

export interface TrendChartProps {
  metric: MetricKey;
  history: readonly CheckIn[];
  trend: Trend | null;
  days?: number;
  height?: number;
}

export function TrendChart({ metric, history, trend, days = 14, height = 116 }: TrendChartProps) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const t = content.thresholds[metric];

  const rows = history.slice(-days);
  const points = rows
    .map((r, i) => ({ day: r.day, value: r.values[metric], i }))
    .filter((p): p is { day: number; value: number; i: number } => p.value !== undefined);

  const width = 320;
  const padL = 34;
  const padR = 8;
  const padT = 10;
  const padB = 20;

  const values = points.map((p) => p.value);
  /*
   * Scale to the data, not to the whole normal band. When every value sits at
   * the edge of a wide band, scaling to the band flattens the line and hides a
   * real decline. The band is still drawn; it is simply clipped to the view.
   */
  const dataLo = values.length ? Math.min(...values) : t.normal[0];
  const dataHi = values.length ? Math.max(...values) : t.normal[1];
  // Include the band edges only when they are within one band-width of the data.
  const bandSpan = t.normal[1] - t.normal[0];
  const rawLo = Math.max(Math.min(dataLo, dataHi), t.normal[1] - bandSpan * 1.4);
  const rawHi = Math.min(Math.max(dataLo, dataHi), t.normal[0] + bandSpan * 1.4);
  const padding = Math.max((rawHi - rawLo) * 0.12, 0.2);
  const lo = rawLo - padding;
  const hi = rawHi + padding;
  const span = hi - lo || 1;
  const x = (i: number) =>
    padL + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (width - padL - padR));
  const y = (v: number) => padT + (1 - (v - lo) / span) * (height - padT - padB);

  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];

  const Arrow =
    trend?.direction === 'rising' ? ArrowUpIcon : trend?.direction === 'falling' ? ArrowDownIcon : ArrowRightIcon;

  const summary =
    trend?.sentence ??
    (points.length === 0
      ? `No ${t.label.toLowerCase()} readings in the last ${days} days.`
      : `${t.label}: ${points.length} readings in the last ${days} days.`);

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="chart__arrow">
          <Arrow size={14} /> {trend ? trend.direction : 'no trend'}
        </span>
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((v) => !v)}
        >
          {showTable ? 'Hide table' : 'Data table'}
        </button>
      </div>

      <svg
        className="chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${t.label} over the last ${days} days. ${summary}`}
      >
        {/* Normal band */}
        <rect
          className="chart__band"
          x={padL}
          y={y(t.normal[1])}
          width={width - padL - padR}
          height={Math.max(1, y(t.normal[0]) - y(t.normal[1]))}
        />
        <line className="chart__band-line" x1={padL} x2={width - padR} y1={y(t.normal[1])} y2={y(t.normal[1])} />
        <line className="chart__band-line" x1={padL} x2={width - padR} y1={y(t.normal[0])} y2={y(t.normal[0])} />

        {/* Axes */}
        <line className="chart__axis" x1={padL} x2={width - padR} y1={height - padB} y2={height - padB} />
        <text className="chart__tick" x={2} y={y(t.normal[1]) + 3}>
          {t.normal[1]}
        </text>
        <text className="chart__tick" x={2} y={y(t.normal[0]) + 3}>
          {t.normal[0]}
        </text>

        {/* Line */}
        {points.length > 1 ? <path className="chart__line" d={d} /> : null}
        {last ? <circle className="chart__point" cx={x(points.length - 1)} cy={y(last.value)} r={3.5} /> : null}

        {/* Day ticks */}
        {points.length > 0 ? (
          <>
            <text className="chart__tick" x={padL} y={height - 6}>
              D{points[0]!.day}
            </text>
            <text className="chart__tick" x={width - padR - 22} y={height - 6}>
              D{last!.day}
            </text>
          </>
        ) : null}
      </svg>

      <p className="chart__summary">{summary}</p>

      {showTable ? (
        <table className="table" id={tableId}>
          <caption className="sr-only">{t.label} readings</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">{t.label} ({t.unit})</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.day}>
                <td className="table__num">{p.day}</td>
                <td className="table__num">{p.value.toFixed(t.precision)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
