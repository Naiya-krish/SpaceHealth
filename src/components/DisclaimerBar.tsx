/**
 * DisclaimerBar: the visible safety statement. Always present, never dismissible.
 */
import { InfoIcon } from './icons';

export function DisclaimerBar({ compact = false }: { compact?: boolean }) {
  return (
    <div className="disclaimer-bar" role="note">
      <InfoIcon size={14} />
      <span>
        <strong>Decision support only.</strong> Not a medical device. Thresholds are
        illustrative Earth references and have not been tested with astronauts.
        {compact ? null : ' If you are unsure, contact the flight surgeon.'}
      </span>
    </div>
  );
}
