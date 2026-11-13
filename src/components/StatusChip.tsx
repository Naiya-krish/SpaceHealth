/**
 * StatusChip: status is ALWAYS colour + icon + word.
 *
 * NORMAL  = green + check-circle  "NORMAL"
 * WATCH   = amber + triangle      "WATCH"
 * ACT     = red   + octagon       "ACT"
 * NO DATA = grey  + dashed circle "NO DATA"
 *
 * Never colour alone, so it stays readable in grayscale and for colour-blind
 * users. A missing reading is NOT normal: pass status="none".
 */
import { CheckCircleIcon, DashedCircleIcon, OctagonIcon, TriangleIcon } from './icons';
import { CHIP_WORDS, type ChipKey } from './statusMeta';

const STATUS_ICONS = {
  0: CheckCircleIcon,
  1: TriangleIcon,
  2: OctagonIcon,
} as const;

export interface StatusChipProps {
  status: ChipKey;
  /** Optional extra context for screen readers, e.g. "Heart". */
  context?: string;
  size?: 'sm' | 'md';
}

/** The status icon alone, for compact places that already show the word. */
export function StatusChipIcon({ status, size = 12 }: { status: ChipKey; size?: number }) {
  const Icon = status === 'none' ? DashedCircleIcon : STATUS_ICONS[status];
  return <Icon size={size} />;
}

export function StatusChip({ status, context, size = 'sm' }: StatusChipProps) {
  const isNone = status === 'none';
  const Icon = isNone ? DashedCircleIcon : STATUS_ICONS[status];
  const word = CHIP_WORDS[status];
  return (
    <span
      className={`status-chip${isNone ? ' status-chip--none' : ''}`}
      data-status={status}
      title={context ? `${context}: ${word}` : word}
    >
      <Icon size={size === 'sm' ? 12 : 14} />
      <span>{word}</span>
      {context ? <span className="sr-only"> for {context}</span> : null}
    </span>
  );
}
