/**
 * RegionPanel: function, latest values, trend, the three explanation layers
 * (what / how to measure / why in space), recommended actions and escalation.
 */
import { content } from '../content';
import { HAZARD_LABELS, type MetricKey } from '../content/types';
import type { DayEvaluation, RegionResult } from '../engine';
import { HudPanel } from './HudPanel';
import { StatusChip } from './StatusChip';

export interface RegionPanelProps {
  region: RegionResult;
  evaluation: DayEvaluation;
  onSelectMetric: (metric: MetricKey) => void;
}

/** Action rules that apply to this region's indicators. */
function rulesFor(region: RegionResult): typeof content.actionRules {
  const metrics = new Set(region.indicators.map((i) => i.metric));
  return content.actionRules.filter((rule) => rule.indicators.some((m) => metrics.has(m)));
}

export function RegionPanel({ region, evaluation, onSelectMetric }: RegionPanelProps) {
  const def = content.regions[region.region];
  const measured = region.indicators.filter((i) => i.value !== null);
  const primary = measured[0];
  const explanation = primary ? content.explanations[primary.metric] : null;
  const rules = rulesFor(region);
  const actions = rules.flatMap((r) => r.actions.map((id) => content.actions[id])).filter(Boolean);
  const uniqueActions = Array.from(new Map(actions.map((a) => [a!.id, a!])).values()).slice(0, 3);

  return (
    <HudPanel
      title={`${def.label} detail`}
      status={region.status}
      statusContext={def.label}
      headingLevel={3}
    >
      <h3 className="region-panel__title">{def.label}</h3>
      <p className="region-panel__function">{def.function}</p>

      <div className="region-panel__values">
        {region.indicators.map((ind) => {
          const t = content.thresholds[ind.metric];
          return (
            <button
              key={ind.metric}
              type="button"
              className="value-pill"
              data-status={ind.status}
              onClick={() => onSelectMetric(ind.metric)}
              style={{ borderColor: 'var(--status, var(--line))' }}
            >
              <span>{t.shortLabel}</span>
              <strong className="num">
                {ind.value === null ? '—' : ind.value.toFixed(t.precision)}
              </strong>
              <span>{t.unit}</span>
              <StatusChip status={ind.status} />
            </button>
          );
        })}
      </div>

      {primary?.trend ? (
        <div className="region-panel__section">
          <h4>Trend</h4>
          <p>{primary.trend.sentence}</p>
        </div>
      ) : null}

      {explanation ? (
        <>
          <div className="region-panel__section">
            <h4>What it is</h4>
            <p>{explanation.what}</p>
          </div>
          <div className="region-panel__section">
            <h4>How to measure it</h4>
            <ol>
              {explanation.howToMeasure.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="region-panel__section">
            <h4>Why it matters in space</h4>
            <p>{explanation.whyInSpace}</p>
            <p className="label" style={{ marginTop: 4 }}>
              Hazards: {explanation.hazards.map((h) => HAZARD_LABELS[h]).join(', ')}
            </p>
          </div>
        </>
      ) : null}

      <div className="region-panel__section">
        <h4>Recommended actions</h4>
        {uniqueActions.length === 0 ? (
          <p className="empty">No specific action for this region today.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '1.1em' }}>
            {uniqueActions.map((a) => (
              <li key={a.id}>
                <strong>{a.title}.</strong> {a.detail}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="region-panel__section">
        <h4>Escalation</h4>
        <p>{evaluation.escalation.message}</p>
      </div>
    </HudPanel>
  );
}
