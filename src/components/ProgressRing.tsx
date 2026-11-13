/**
 * ProgressRing: the crew readiness score, 0 to 100.
 * The score is built transparently from the status levels (see readiness.ts),
 * and clicking the ring shows how it was computed.
 */
import type { ReactNode } from 'react';

export interface ProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  caption: string;
  color?: string;
  children?: ReactNode;
}

export function ProgressRing({
  value,
  max = 100,
  size = 132,
  stroke = 8,
  caption,
  color,
  children,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(max, value));
  const offset = circumference * (1 - clamped / max);

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg
        className="ring__svg"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${caption}: ${Math.round(clamped)} out of ${max}`}
      >
        <circle className="ring__track" cx={size / 2} cy={size / 2} r={radius} />
        <circle
          className="ring__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={color ? { stroke: color } : undefined}
        />
      </svg>
      <div className="ring__center" aria-hidden="true">
        <div className="ring__number">{Math.round(clamped)}</div>
        <div className="ring__caption">{caption}</div>
        {children}
      </div>
    </div>
  );
}
