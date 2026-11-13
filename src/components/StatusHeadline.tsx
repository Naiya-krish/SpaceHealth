/**
 * StatusHeadline: answers "Am I OK?" in one sentence, in plain words.
 *
 * The sentence and the button label come from buildHeadline() in headline.ts,
 * which reads the real engine output. The kicker line carries icon + word so
 * status never relies on colour, and the left accent bar repeats it visually.
 */
import type { Headline } from './headline';
import {
  CheckCircleIcon,
  DashedCircleIcon,
  HelmetIcon,
  OctagonIcon,
  TriangleIcon,
} from './icons';

const ICONS = {
  act: OctagonIcon,
  watch: TriangleIcon,
  ok: CheckCircleIcon,
  incomplete: DashedCircleIcon,
} as const;

const STATUS_ATTR: Record<Headline['state'], string> = {
  act: '2',
  watch: '1',
  ok: '0',
  incomplete: 'none',
};

export interface StatusHeadlineProps {
  headline: Headline;
  scanning: boolean;
  onPrimary: () => void;
}

export function StatusHeadline({ headline, scanning, onPrimary }: StatusHeadlineProps) {
  const Icon = ICONS[headline.state];
  const isReport = headline.action === 'report';
  return (
    <section
      className="stat-headline"
      data-status={STATUS_ATTR[headline.state]}
      aria-labelledby="status-headline-text"
    >
      <span className="stat-headline__icon" aria-hidden="true">
        <Icon size={24} />
      </span>
      <div className="stat-headline__body">
        <span className="stat-headline__kicker">{headline.kicker}</span>
        <p className="stat-headline__text" id="status-headline-text">
          {headline.text}
        </p>
      </div>
      <button type="button" className="btn btn--primary" onClick={onPrimary} disabled={scanning}>
        {isReport && !scanning ? <OctagonIcon size={18} /> : <HelmetIcon size={18} />}
        {scanning ? 'Scanning…' : isReport ? 'Prepare report' : 'Begin daily scan'}
      </button>
    </section>
  );
}
