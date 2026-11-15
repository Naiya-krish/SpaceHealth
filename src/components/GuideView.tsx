
import { useState } from 'react';
import { content } from '../content';
import { HAZARD_LABELS, METRIC_KEYS } from '../content/types';
import { StatusChip } from './StatusChip';

interface MeasurementGuideItemProps {
  metric: (typeof METRIC_KEYS)[number];
}

function MeasurementGuideItem({ metric }: MeasurementGuideItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const threshold = content.thresholds[metric];
  const explanation = content.explanations[metric];
  const instructionsId = `guide-${metric}-instructions`;

  return (
    <article className="guide-measurement">
      <div className="guide-measurement__head">
        <h3 className="guide-measurement__title">
          {threshold.label} ({threshold.unit})
        </h3>

        <button
          aria-label={`${isOpen ? 'Hide' : 'Show'} instructions for ${threshold.label}`}
          aria-expanded={isOpen}
          aria-controls={instructionsId}
          className="btn btn--ghost btn--sm guide-measurement__toggle"
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          {isOpen ? 'Hide instructions' : 'Show instructions'}
        </button>
      </div>

      <div
        className="guide-measurement__instructions"
        hidden={!isOpen}
        id={instructionsId}
      >
        <p>
          <strong>What it is:</strong> {explanation.what}
        </p>

        <div>
          <strong>What to do:</strong>
          <ol>
            {explanation.howToMeasure.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <p>
          <strong>What to look for:</strong>{' '}
          {threshold.normal[0]}-{threshold.normal[1]} {threshold.unit}{' '}
          is the illustrative Earth reference range. Record the value
          shown by your device or test.
        </p>

        <p>
          <strong>Why it matters in space:</strong>{' '}
          {explanation.whyInSpace}
        </p>

        <p className="guide-measurement__hazards">
          Space hazards:{' '}
          {explanation.hazards
            .map((hazard) => HAZARD_LABELS[hazard])
            .join(', ')}.
        </p>
      </div>
    </article>
  );
}

export function GuideView() {
  return (
    <div className="guide-page">

      {/* Introduction */}
      <section className="guide-section">
        <h2 className="guide-section__title">
          How to use this app
        </h2>

        <p className="guide-intro">
          This app helps you check your own health on a long mission.
          It does three things: <strong>collect</strong> what you measure,
          <strong> show</strong> your status on a body map, and
          <strong> guide</strong> you on what it means and what to do next.
        </p>

        <p className="guide-disclaimer">
          It is decision support, not a diagnosis, and not a medical
          device. When it is unsure, it tells you to contact the
          flight surgeon.
        </p>
      </section>

      {/* Status explanation */}
      <section className="guide-section">
        <h2 className="guide-section__title">
          What the status words mean
        </h2>

        <div className="guide-status-list">
          <div className="guide-status-row">
            <StatusChip status={0} size="md" />
            <p>
              <strong>Normal.</strong> Inside the expected range.
              Continue your routine.
            </p>
          </div>

          <div className="guide-status-row">
            <StatusChip status={1} size="md" />
            <p>
              <strong>Watch.</strong> Slightly out of range, or
              worsening over several days. Take the suggested action
              and keep monitoring.
            </p>
          </div>

          <div className="guide-status-row">
            <StatusChip status={2} size="md" />
            <p>
              <strong>Act.</strong> Far outside the range, a sudden
              change, or a persistent problem. Act now and contact
              the flight surgeon.
            </p>
          </div>
        </div>

        <p className="guide-note">
          Status is always shown as colour, icon and word together,
          so it stays readable in any light and for colour-blind users.
        </p>
      </section>

      {/* Measurement instructions */}
      <section className="guide-section">
        <h2 className="guide-section__title">
          How to take each measurement
        </h2>

        <div className="guide-measurements">
          {METRIC_KEYS.map((metric) => (
            <MeasurementGuideItem
              key={metric}
              metric={metric}
            />
          ))}
        </div>
      </section>

      {/* ACT instructions */}
      <section className="guide-section">
        <h2 className="guide-section__title">
          What to do on ACT
        </h2>

        <ol className="guide-action-list">
          <li>Follow the on-board protocol for that problem.</li>
          <li>Send the prepared report to the flight surgeon.</li>
          <li>
            Keep acting on the on-board protocol while you wait.
            A reply cannot arrive in less than twice the one-way delay.
          </li>
          <li>
            Repeat the measurement and record it, so the trend is clear.
          </li>
        </ol>
      </section>

      {/* Report and export */}
      <section className="guide-section">
        <h2 className="guide-section__title">
          Sending a report and exporting data
        </h2>

        <div className="guide-report-content">
          <p>
            Open <strong>Report</strong> to see the summary prepared
            for the flight surgeon. Use <strong>Copy report</strong> to
            copy it, or <strong>Queue send</strong> to hold it until
            a link is available.
          </p>

          <p>
            Your data stays on this device. If you clear your browser
            data, the records are lost, so export a copy regularly.
          </p>
        </div>
      </section>

    </div>
  );
}
