/**
 * ReportCard: the flight-surgeon report text, a copy button, and a simulated
 * send that is queued with the environment's communication-delay notice.
 *
 * The report is plain text. It is rendered in a <textarea>, never as HTML, so
 * there is no injection surface.
 */
import { useState } from 'react';
import { content } from '../content';
import { formatDelay, minimumReplySeconds } from '../content/types';
import type { DayEvaluation } from '../engine';
import { useAppStore } from '../store/store';
import { HudPanel } from './HudPanel';
import { CopyIcon, SendIcon } from './icons';

export interface ReportCardProps {
  evaluation: DayEvaluation;
}

export function ReportCard({ evaluation }: ReportCardProps) {
  const environment = useAppStore((s) => s.environment);
  const [copied, setCopied] = useState(false);
  const [queued, setQueued] = useState(false);
  const env = content.environments[environment];
  const reply = minimumReplySeconds(env.oneWayDelaySeconds);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(evaluation.report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <HudPanel
      title="Flight surgeon report"
      status={evaluation.escalation.escalate ? 1 : 0}
      statusContext="Report"
      headingLevel={3}
    >
      <textarea
        className="report-text"
        readOnly
        value={evaluation.report}
        aria-label="Flight surgeon report text"
        rows={12}
      />
      <div className="report-actions">
        <button type="button" className="btn btn--sm" onClick={copy}>
          <CopyIcon size={14} />
          {copied ? 'Copied' : 'Copy report'}
        </button>
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={() => setQueued(true)}
          disabled={queued}
        >
          <SendIcon size={14} />
          {queued ? 'Queued' : 'Queue send'}
        </button>
      </div>
      <p className="delay-note">
        {queued
          ? `Report queued locally. It will send when a link is available. `
          : ''}
        {env.label}: one-way delay {env.delayLabel}. A reply cannot arrive in less than{' '}
        {reply === 0 ? 'a few minutes' : formatDelay(reply)} (2x the one-way delay). Act on the
        on-board protocol while you wait.
      </p>
    </HudPanel>
  );
}
