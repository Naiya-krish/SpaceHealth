/**
 * CheckInsTable: the most recent check-ins, with status per row.
 */
import { content } from '../content';
import type { CheckIn } from '../content/types';
import { evaluateDay } from '../engine';
import { HudPanel } from './HudPanel';
import { StatusChip } from './StatusChip';

export interface CheckInsTableProps {
  history: readonly CheckIn[];
  limit?: number;
}

export function CheckInsTable({ history, limit = 6 }: CheckInsTableProps) {
  const start = Math.max(0, history.length - limit);
  const rows = history.slice(start).map((record, offset) => ({
    record,
    evaluation: evaluateDay(history, start + offset),
  }));

  return (
    <HudPanel title="Recent check-ins" headingLevel={3}>
      {rows.length === 0 ? (
        <p className="empty">No check-ins yet.</p>
      ) : (
        <table className="table">
          <caption className="sr-only">Most recent check-ins with overall status</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">HR</th>
              <th scope="col">BP</th>
              <th scope="col">Sleep</th>
              <th scope="col">Mood</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.reverse().map(({ record, evaluation }) => (
              <tr key={record.day}>
                <td className="table__num">{record.day}</td>
                <td className="table__num">{record.values.hr ?? '—'}</td>
                <td className="table__num">
                  {record.values.sys !== undefined
                    ? `${record.values.sys}/${record.values.dia ?? '—'}`
                    : '—'}
                </td>
                <td className="table__num">
                  {record.values.sleep !== undefined
                    ? `${record.values.sleep.toFixed(1)} h`
                    : '—'}
                </td>
                <td className="table__num">
                  {record.values.mood !== undefined ? `${record.values.mood}/10` : '—'}
                </td>
                <td>
                  <StatusChip status={evaluation.overall.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="label" style={{ marginTop: 8 }}>
        Normal ranges: HR {content.thresholds.hr.normal.join('-')} bpm, sleep{' '}
        {content.thresholds.sleep.normal[0]}+ h, mood {content.thresholds.mood.normal[0]}+.
      </p>
    </HudPanel>
  );
}
