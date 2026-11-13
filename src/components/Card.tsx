/**
 * Card: the glass card primitive (16px radius, 20px padding, top highlight).
 * Other views use it; the dashboard composes its own grid of cards.
 */
import type { ReactNode } from 'react';

export interface CardProps {
  title?: string;
  timestamp?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
  id?: string;
}

export function Card({
  title,
  timestamp,
  actions,
  children,
  className,
  headingLevel = 2,
  id,
}: CardProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section
      className={`card${className ? ` ${className}` : ''}`}
      aria-labelledby={title && id ? `${id}-title` : undefined}
    >
      {title ? (
        <div className="card__head">
          <Heading className="card__title" id={id ? `${id}-title` : undefined}>
            {title}
          </Heading>
          <span className="spacer" />
          {timestamp ? <span className="card__time">{timestamp}</span> : null}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}
