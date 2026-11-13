/**
 * HeroScanCTA: the greeting and the BEGIN DAILY SCAN button.
 */
import { HelmetIcon } from './icons';

export interface HeroScanCTAProps {
  crewName: string;
  missionDay: number;
  lastScan: string | null;
  scanning: boolean;
  onScan: () => void;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function HeroScanCTA({ crewName, missionDay, lastScan, scanning, onScan }: HeroScanCTAProps) {
  return (
    <div className="hero">
      <div className="hero__text">
        <h1 className="hero__greeting">
          {greeting()}, {crewName}. Mission day {missionDay}
        </h1>
        <p className="hero__sub">
          {lastScan ? `Last scan ${lastScan}.` : 'No scan yet today.'} A check-in takes about two
          minutes.
        </p>
      </div>
      <button
        type="button"
        className="btn btn--primary"
        onClick={onScan}
        disabled={scanning}
        aria-describedby="scan-help"
      >
        <HelmetIcon size={20} />
        {scanning ? 'Scanning…' : 'Begin daily scan'}
      </button>
      <span id="scan-help" className="sr-only">
        Runs a short scan animation, then shows today&apos;s status. Press Escape to skip.
      </span>
    </div>
  );
}
