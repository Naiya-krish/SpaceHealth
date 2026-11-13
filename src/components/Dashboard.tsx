/**
 * Dashboard: the main Mission Control screen.
 *
 * Layout (desktop): vital tiles | body scanner | heart + readiness + guidance,
 * then a bottom row of charts, actions, check-ins and the report.
 * Mobile: body scanner first, vital tiles as a horizontal scroll.
 */
import { useMemo, useState } from 'react';
import { content } from '../content';
import { CORE_METRICS, type MetricKey, type RegionKey } from '../content/types';
import type { DayEvaluation } from '../engine';
import { useAppStore, useCompletedActions } from '../store/store';
import { ActionsList } from './ActionsList';
import { BodyScanner } from './BodyScanner';
import { CheckInsTable } from './CheckInsTable';
import { EcgTrace } from './EcgTrace';
import { GuidanceCard } from './GuidanceCard';
import { HeroScanCTA } from './HeroScanCTA';
import { HudPanel } from './HudPanel';
import { ProgressRing } from './ProgressRing';
import { RegionPanel } from './RegionPanel';
import { ReportCard } from './ReportCard';
import { ScanOverlay } from './ScanOverlay';
import { useScanSequence } from './useScanSequence';
import { StatusChip } from './StatusChip';
import { TrendChart } from './TrendChart';
import { VitalTile } from './VitalTile';
import { HeartIcon } from './icons';
import { readiness } from './readiness';

export interface DashboardProps {
  evaluation: DayEvaluation;
}

export function Dashboard({ evaluation }: DashboardProps) {
  const history = useAppStore((s) => s.history);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const selectedRegion = useAppStore((s) => s.selectedRegion);
  const selectRegion = useAppStore((s) => s.selectRegion);
  const announce = useAppStore((s) => s.announce);
  const completed = useCompletedActions();
  const toggleAction = useAppStore((s) => s.toggleAction);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('hr');
  const [showReadiness, setShowReadiness] = useState(false);

  const scan = useScanSequence(() => {
    announce(`Scan complete. Overall status: ${['Normal', 'Watch', 'Act'][evaluation.overall.status]}.`);
  }, reducedMotion);

  const region = evaluation.regions.find((r) => r.region === selectedRegion) ?? evaluation.regions[0]!;
  const heart = evaluation.regions.find((r) => r.region === 'heart')!;
  const hr = evaluation.indicators.find((i) => i.metric === 'hr');
  const bpm = hr?.value ?? null;
  const beatPeriod = bpm && bpm > 0 ? 60 / bpm : 0.9;
  const score = useMemo(() => readiness(evaluation.indicators), [evaluation.indicators]);
  const metricIndicator = evaluation.indicators.find((i) => i.metric === selectedMetric)!;

  const onSelectMetric = (metric: MetricKey) => {
    setSelectedMetric(metric);
    const owner = content.regionOrder.find((r) => content.regions[r].indicators.includes(metric));
    if (owner) selectRegion(owner);
  };

  return (
    <div className="stack">
      <HeroScanCTA
        crewName={useAppStore.getState().crewName}
        missionDay={evaluation.day}
        lastScan={null}
        scanning={scan.phase === 'scanning'}
        onScan={scan.start}
      />

      <div className="dashboard">
        {/* Left: vital tiles */}
        <div className="col col--left">
          <HudPanel title="Vitals" headingLevel={2}>
            <div className="vital-grid">
              {CORE_METRICS.map((metric) => {
                const indicator = evaluation.indicators.find((i) => i.metric === metric);
                if (!indicator) return null;
                return (
                  <VitalTile
                    key={metric}
                    indicator={indicator}
                    history={history}
                    onSelect={onSelectMetric}
                  />
                );
              })}
            </div>
          </HudPanel>
        </div>

        {/* Center: the body scanner */}
        <div className="col scanner-col">
          <HudPanel
            title="Body scanner"
            status={evaluation.overall.status}
            statusContext="Overall"
            className="scanner"
            actions={
              scan.phase === 'complete' ? (
                <span className="label" aria-hidden="true">
                  SCAN COMPLETE
                </span>
              ) : null
            }
          >
            <div className="scanner" data-scanning={scan.phase === 'scanning'}>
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
          </HudPanel>

          <RegionPanel region={region} evaluation={evaluation} onSelectMetric={onSelectMetric} />
        </div>

        {/* Right: heart, readiness, guidance */}
        <div className="col col--right">
          <HudPanel title="Heart" status={heart.status} statusContext="Heart" headingLevel={3}>
            <div className="heart-card">
              <div className="heart-card__row">
                <HeartIcon
                  size={40}
                  className="heart-icon"
                  style={{ ['--beat-period' as string]: `${beatPeriod}s` }}
                />
                <div>
                  <div className="heart-card__bpm num">{bpm === null ? '—' : bpm.toFixed(0)}</div>
                  <div className="heart-card__unit">beats per minute</div>
                </div>
                <span className="hud-panel__spacer" />
                <StatusChip status={hr?.status ?? 0} context="Heart rate" />
              </div>
              <EcgTrace bpm={bpm} reducedMotion={reducedMotion} />
              <p className="chart__summary">{hr?.reason}</p>
            </div>
          </HudPanel>

          <HudPanel title="Crew readiness" headingLevel={3}>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setShowReadiness((v) => !v)}
                aria-expanded={showReadiness}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                aria-label={`Crew readiness ${score.score} out of 100. Show how it was computed.`}
              >
                <ProgressRing
                  value={score.score}
                  caption="READINESS"
                  color={
                    score.act > 0 ? 'var(--act)' : score.watch > 0 ? 'var(--watch)' : 'var(--ok)'
                  }
                />
              </button>
            </div>
            {showReadiness ? (
              <div className="animate-fade" style={{ marginTop: 8 }}>
                <p className="chart__summary">
                  Each measured indicator starts at 100 and loses 12 for WATCH or 30 for ACT. The
                  score is the mean over {score.measured} measured indicators. Missing indicators
                  are excluded, not counted as zero.
                </p>
                <ul className="label" style={{ margin: 0, paddingLeft: '1.1em', textTransform: 'none' }}>
                  {score.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="chart__summary" style={{ textAlign: 'center' }}>
                {score.normal} normal, {score.watch} watch, {score.act} act. Select the ring to see
                the calculation.
              </p>
            )}
          </HudPanel>

          <GuidanceCard evaluation={evaluation} />
        </div>
      </div>

      {/* Bottom row */}
      <div className="bottom-row">
        <HudPanel title={`Trend: ${content.thresholds[selectedMetric].label}`} headingLevel={3}>
          <TrendChart
            metric={selectedMetric}
            history={history}
            trend={metricIndicator.trend}
            days={14}
          />
        </HudPanel>

        <HudPanel title="Blood pressure" status={heart.status} statusContext="Blood pressure" headingLevel={3}>
          <TrendChart
            metric="sys"
            history={history}
            trend={evaluation.indicators.find((i) => i.metric === 'sys')?.trend ?? null}
            days={14}
          />
        </HudPanel>

        <HudPanel title="Exercise" headingLevel={3}>
          <TrendChart
            metric="ex"
            history={history}
            trend={evaluation.indicators.find((i) => i.metric === 'ex')?.trend ?? null}
            days={14}
          />
        </HudPanel>

        <ActionsList evaluation={evaluation} completed={completed} onToggle={toggleAction} />
        <CheckInsTable history={history} />
        <ReportCard evaluation={evaluation} />
      </div>
    </div>
  );
}

export type { RegionKey };
