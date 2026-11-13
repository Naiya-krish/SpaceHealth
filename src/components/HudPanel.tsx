/**
 * HudPanel: the glass panel with corner brackets and a tiny uppercase header.
 * Every panel in the app uses this, so the HUD look stays consistent.
 */
import type { ReactNode } from 'react';
import type { StatusLevel } from '../content/types';
import { StatusChip } from './StatusChip';

export interface HudPanelProps {
  title: string;
  status?: StatusLevel;
  statusContext?: string;
  timestamp?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Heading level for the panel title. Defaults to 2. */
  headingLevel?: 2 | 3;
  id?: string;
}

export function HudPanel({
  title,
  status,
  statusContext,
  timestamp,
  actions,
  children,
  className,
  headingLevel = 2,
  id,
}: HudPanelProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section
      className={`hud-panel${className ? ` ${className}` : ''}`}
      aria-labelledby={id ? `${id}-title` : undefined}
    >
      <header className="hud-panel__head">
        <Heading className="hud-panel__title" id={id ? `${id}-title` : undefined}>
          {title}
        </Heading>
        {status !== undefined ? <StatusChip status={status} context={statusContext} /> : null}
        <span className="hud-panel__spacer" />
        {timestamp ? <span className="hud-panel__time">{timestamp}</span> : null}
        {actions}
      </header>
      {children}
    </section>
  );
}
