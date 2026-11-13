/**
 * DashboardView: the one-screen dashboard.
 *
 * Hierarchy (top to bottom): greeting + status headline, KPI cards + status
 * donut, then the hero visuals (body scanner and the trend/guidance column).
 *
 * Every number here comes from the engine output. The only UI-only state is
 * the status filter from the donut.
 */
import { useMemo, useState } from 'react';
import type { MetricKey } from '../content/types';
import type { DayEvaluation } from '../engine';
import { chipKey, type ChipKey } from './statusMeta';
import { BodyScanner } from './BodyScanner';
import { GuidanceCard } from './GuidanceCard';
import { guidanceActionIds } from './guidanceActions';
import { KpiCard } from './KpiCard';
import { ScanOverlay } from './ScanOverlay';
import { StatusDonut } from './StatusDonut';
import { StatusHeadline } from './StatusHeadline';
import { buildHeadline } from './headline';
import { TrendChart } from './TrendChart';
import { VitalChipRow } from './VitalChip';
import { useAppStore, useCompletedActions } from '../store/store';
import { ActionsList } from './ActionsList';
import { useScanSequence } from './useScanSequence';

/** The four primary KPI metrics, in display order. */
const KPI_METRICS: MetricKey[] = ['hr', 'sys', 'sleep', 'mood'];
/** The compact secondary row. */
const SECONDARY_METRICS: MetricKey[] = ['spo2', 'temp', 'glu', 'ex'];

export interface DashboardViewProps {
  evaluation: DayEvaluation;
  onOpenDrawer: (metric: MetricKey) => void;
  onMeasure: (metric: MetricKey) => void;
  onOpenReport: () => void;
}

export function DashboardView({
  evaluation,
  onOpenDrawer,
  onMeasure,
  onOpenReport,
}: DashboardViewProps) {
  const history = useAppStore((s) => s.history);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const selectedRegion = useAppStore((s) => s.selectedRegion);
  const selectRegion = useAppStore((s) => s.selectRegion);
  const announce = useAppStore((s) => s.announce);
  const completed = useCompletedActions();
  const toggleAction = useAppStore((s) => s.toggleAction);
  const crewName = useAppStore((s) => s.crewName);
  const [filter, setFilter] = useState<ChipKey | null>(null);

  const scan = useScanSequence(() => {
    announce(
      `Scan complete. Overall status: ${['Normal', 'Watch', 'Act'][evaluation.overall.status]}.`,
    );
  }, reducedMotion);

  const headline = useMemo(() => buildHeadline(evaluation), [evaluation]);
  const byMetric = useMemo(
    () => new Map(evaluation.indicators.map((i) => [i.metric, i])),
    [evaluation.indicators],
  );

  /** Apply the donut filter to a metric list. */
  const applyFilter = (metrics: MetricKey[]): MetricKey[] => {
    if (filter === null) return metrics;
    return metrics.filter((m) => {
      const ind = byMetric.get(m);
      return ind ? chipKey(ind.measured, ind.status) === filter : false;
    });
  };

  const kpiMetrics = applyFilter(KPI_METRICS);
  const secondary = applyFilter(SECONDARY_METRICS);
  const drawing = true; // Bars draw in on mount and after a scan.

  const onPrimary = () => {
    if (headline.action === 'report') {
      onOpenReport();
      return;
    }
    scan.start();
  };

  return (
    <div className="dash">
      <div className="dash__head">
        <div className="dash__head-text">
          <h1 className="greeting">Good morning, {crewName}.</h1>
          <p className="greeting__sub">
            Mission day {evaluation.day}.{' '}
            {history.length > 0 ? 'Your last check-in is shown below.' : 'No check-in yet.'}
          </p>
        </div>
        <StatusHeadline
          headline={headline}
          scanning={scan.phase === 'scanning'}
          onPrimary={onPrimary}
        />
      </div>

      <div className="dash__kpis">
        <div className="kpi-row">
          {kpiMetrics.length === 0 ? (
            <p className="empty">
              No {filter === 'none' ? 'unmeasured' : 'matching'} vitals to show. Clear the filter
              in the status overview.
            </p>
          ) : (
            kpiMetrics.map((metric) => {
              const indicator = byMetric.get(metric);
              if (!indicator) return null;
              return (
                <KpiCard
                  key={metric}
                  indicator={indicator}
                  history={history}
                  onOpen={onOpenDrawer}
                  onMeasure={onMeasure}
                  drawIn={drawing}
                />
              );
            })
          )}
        </div>
        <VitalChipRow
          indicators={secondary
            .map((m) => byMetric.get(m))
            .filter((i): i is NonNullable<typeof i> => Boolean(i))}
          onOpen={onOpenDrawer}
          onMeasure={onMeasure}
          label="Other vitals"
        />
      </div>

      <div className="dash__donut">
        <StatusDonut indicators={evaluation.indicators} filter={filter} onFilter={setFilter} />
      </div>

      <section className="dash__scanner" aria-label="Body scanner">
        <div className="card scanner-card" data-scanning={scan.phase === 'scanning'}>
          <div className="card__head">
            <h2 className="card__title">Body scanner</h2>
            <span className="spacer" />
            {scan.phase === 'scanning' ? (
              <span className="label">SCAN INITIALIZING</span>
            ) : scan.phase === 'complete' ? (
              <span className="mono-tag label">SCAN COMPLETE</span>
            ) : null}
          </div>
          <BodyScanner
            regions={evaluation.regions}
            selected={selectedRegion}
            onSelect={selectRegion}
            scanning={scan.phase === 'scanning'}
            locked={scan.locked}
            reducedMotion={reducedMotion}
          />
          <ScanOverlay phase={scan.phase} progress={scan.progress} onSkip={scan.skip} />
        </div>
      </section>

      <div className="dash__right">
        <div className="card">
          <div className="card__head">
            <h2 className="card__title">Trend</h2>
            <span className="spacer" />
            <span className="card__time">14 days</span>
          </div>
          <TrendChart
            metric="sleep"
            history={history}
            trend={byMetric.get('sleep')?.trend ?? null}
            days={14}
          />
        </div>

        {/* Guidance and today's actions share the lower row of the right column. */}
        <div className="dash__right-lower">
          <GuidanceCard evaluation={evaluation} />
          <ActionsList
            evaluation={evaluation}
            completed={completed}
            onToggle={toggleAction}
            limit={2}
            exclude={guidanceActionIds(evaluation)}
          />
        </div>
      </div>
    </div>
  );
}
