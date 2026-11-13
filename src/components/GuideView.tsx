/**
 * GuideView: the astronaut-facing guide. Plain language, no medical training
 * assumed. Explains the status words, how to take each measurement, and what
 * to do on ACT.
 */
import { content } from '../content';
import { HAZARD_LABELS, METRIC_KEYS } from '../content/types';
import { HudPanel } from './HudPanel';
import { StatusChip } from './StatusChip';

export function GuideView() {
  return (
    <div className="stack">
      <HudPanel title="How to use this app" headingLevel={2}>
        <div className="stack">
          <p>
            This app helps you check your own health on a long mission. It does three things:
            <strong> collect</strong> what you measure, <strong>show</strong> your status on a body
            map, and <strong>guide</strong> you on what it means and what to do next.
          </p>
          <p>
            It is decision support, not a diagnosis, and not a medical device. When it is unsure,
            it tells you to contact the flight surgeon.
          </p>
        </div>
      </HudPanel>

      <HudPanel title="What the status words mean" headingLevel={2}>
        <div className="stack">
          <div className="row">
            <StatusChip status={0} size="md" />
            <span>
              <strong>Normal.</strong> Inside the expected range. Continue your routine.
            </span>
          </div>
          <div className="row">
            <StatusChip status={1} size="md" />
            <span>
              <strong>Watch.</strong> Slightly out of range, or worsening over several days. Take
              the suggested action and keep monitoring.
            </span>
          </div>
          <div className="row">
            <StatusChip status={2} size="md" />
            <span>
              <strong>Act.</strong> Far outside the range, a sudden change, or a persistent problem.
              Act now and contact the flight surgeon.
            </span>
          </div>
          <p className="label" style={{ textTransform: 'none', letterSpacing: 0 }}>
            Status is always shown as colour, icon and word together, so it stays readable in any
            light and for colour-blind users.
          </p>
        </div>
      </HudPanel>

      <HudPanel title="How to take each measurement" headingLevel={2}>
        <div className="stack">
          {METRIC_KEYS.map((metric) => {
            const t = content.thresholds[metric];
            const e = content.explanations[metric];
            return (
              <details key={metric} className="why">
                <summary>
                  {t.label} ({t.unit})
                </summary>
                <div>
                  <p>{e.what}</p>
                  <ol>
                    {e.howToMeasure.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p>
                    <strong>Why it matters in space:</strong> {e.whyInSpace}
                  </p>
                  <p className="label" style={{ textTransform: 'none', letterSpacing: 0 }}>
                    Hazards: {e.hazards.map((h) => HAZARD_LABELS[h]).join(', ')}. Normal range:{' '}
                    {t.normal[0]}-{t.normal[1]} {t.unit} (illustrative Earth reference).
                  </p>
                </div>
              </details>
            );
          })}
        </div>
      </HudPanel>

      <HudPanel title="What to do on ACT" headingLevel={2}>
        <ol className="stack" style={{ paddingLeft: '1.2em' }}>
          <li>Follow the on-board protocol for that problem.</li>
          <li>Send the prepared report to the flight surgeon.</li>
          <li>
            Keep acting on the on-board protocol while you wait. A reply cannot arrive in less than
            twice the one-way delay.
          </li>
          <li>Repeat the measurement and record it, so the trend is clear.</li>
        </ol>
      </HudPanel>

      <HudPanel title="Sending a report and exporting data" headingLevel={2}>
        <div className="stack">
          <p>
            Open <strong>Report</strong> to see the summary prepared for the flight surgeon. Use
            <strong> Copy report</strong> to copy it, or <strong>Queue send</strong> to hold it until
            a link is available.
          </p>
          <p>
            Your data stays on this device. If you clear your browser data, the records are lost, so
            export a copy regularly.
          </p>
        </div>
      </HudPanel>
    </div>
  );
}
