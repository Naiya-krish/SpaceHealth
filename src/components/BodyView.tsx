/**
 * BodyView: the dedicated /body page. This is the only place with the scanner.
 *
 * Layout: a page header (title, overall status, scan progress, Start/Replay),
 * the large hologram stage, and the region detail underneath. The scan plays
 * with the real engine values: the beam reveals the figure head to toe, locks
 * each hotspot as it crosses it and pops its chip in. Nothing is randomised.
 *
 * The Dashboard keeps only a still preview that links here (BodyPreview).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MetricKey, RegionKey } from '../content/types';
import type { DayEvaluation } from '../engine';
import { useAppStore } from '../store/store';
import { BodyScanner } from './BodyScanner';
import { RegionPanel } from './RegionPanel';
import { ScanOverlay } from './ScanOverlay';
import { StatusChip } from './StatusChip';
import { useScanSequence } from './useScanSequence';
import { chipKey } from './statusMeta';

export interface BodyViewProps {
  evaluation: DayEvaluation;
  /** Opens the region's metric in the detail drawer. */
  onSelectMetric?: (metric: MetricKey) => void;
}

/** hh:mm, for "SCAN COMPLETE hh:mm". */
function clockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function BodyView({ evaluation, onSelectMetric }: BodyViewProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const selectedRegion = useAppStore((s) => s.selectedRegion);
  const selectRegion = useAppStore((s) => s.selectRegion);
  const announce = useAppStore((s) => s.announce);
  const lastScan = useAppStore((s) => s.lastScan);
  const setLastScan = useAppStore((s) => s.setLastScan);
  const [completedAt, setCompletedAt] = useState<string | null>(lastScan);
  const stageRef = useRef<HTMLDivElement>(null);

  const scan = useScanSequence(
    () => {
      const at = clockTime(new Date());
      setCompletedAt(at);
      setLastScan(at);
      const status = ['Normal', 'Watch', 'Act'][evaluation.overall.status];
      announce(`Scan complete. Overall status: ${status}.`);
    },
    // The in-app Motion toggle decides, not the OS preference.
    !reducedMotion,
    stageRef,
  );

  const region =
    evaluation.regions.find((r) => r.region === selectedRegion) ?? evaluation.regions[0]!;
  // No reading anywhere means NO DATA, never a green overall status.
  const anyMeasured = evaluation.indicators.some((i) => i.measured);
  const overall = chipKey(anyMeasured, evaluation.overall.status);
  const progressPct = Math.round(scan.progress * 100);

  const startScan = useCallback(() => {
    scan.reset();
    scan.start();
  }, [scan]);

  // "Begin daily scan" on the Dashboard navigates here with autoStart set, so
  // the operator presses one button and watches the scan on the Body page.
  useEffect(() => {
    const autoStart = useAppStore.getState().autoScan;
    if (!autoStart) return;
    useAppStore.setState({ autoScan: false });
    const id = window.setTimeout(() => startScan(), 120);
    return () => window.clearTimeout(id);
  }, [startScan]);

  const statusText =
    scan.phase === 'scanning'
      ? `SCANNING ${progressPct}%`
      : scan.phase === 'complete'
        ? `SCAN COMPLETE ${completedAt ?? clockTime(new Date())}`
        : 'SCAN READY';

  return (
    <div className="view body-view">
      <header className="body-view__head">
        <div>
          <h1 className="view__title">Body scanner</h1>
          <p className="view__sub">
            Five regions, each with the status of its own indicators. Nothing here is a diagnosis.
          </p>
        </div>
        <div className="body-view__controls">
          <StatusChip status={overall} context="Overall" size="md" />
          <span className="mono-tag label" aria-live="polite">
            {statusText}
          </span>
          <button
            type="button"
            className="btn btn--primary"
            onClick={startScan}
            disabled={scan.phase === 'scanning'}
          >
            {scan.phase === 'complete' ? 'Replay scan' : 'Start scan'}
          </button>
        </div>
      </header>

      <section className="card body-view__stage-card" aria-label="Body scanner">
        <div className="card__head">
          <h2 className="card__title">Hologram</h2>
          <span className="spacer" />
          <span className="card__time">Synthetic demo data</span>
        </div>
        <BodyScanner
          regions={evaluation.regions}
          selected={selectedRegion}
          onSelect={selectRegion}
          scanning={scan.phase === 'scanning'}
          locked={scan.locked}
          reducedMotion={reducedMotion}
          scanPhase={scan.phase}
          scanProgress={scan.progress}
          stageRef={stageRef}
          overlay={<ScanOverlay phase={scan.phase} onSkip={scan.skip} />}
        />
      </section>

      {/* Under 900px the chips move into a list under the figure. */}
      <ul className="body-view__legend" aria-label="Regions">
        {evaluation.regions.map((r) => (
          <li key={r.region}>
            <button type="button" className="value-pill" onClick={() => selectRegion(r.region as RegionKey)}>
              <strong>{r.label}</strong>
              <StatusChip status={chipKey(r.indicators.some((i) => i.measured), r.status)} />
            </button>
          </li>
        ))}
      </ul>

      <RegionPanel
        region={region}
        evaluation={evaluation}
        onSelectMetric={onSelectMetric ?? (() => undefined)}
      />
    </div>
  );
}
