/**
 * MissionBar: a slim top bar. Helmet logo, mission day, MET clock, environment,
 * delay readout, OFFLINE-READY and SYNTHETIC DEMO DATA chips, theme and
 * settings. The disclaimer is NOT here: it lives in a persistent footer strip.
 */
import { useEffect, useState } from 'react';
import { content } from '../content';
import type { EnvironmentKey } from '../content/types';
import { formatDelay, minimumReplySeconds } from '../content/types';
import { useAppStore } from '../store/store';
import { CheckCircleIcon, HelmetIcon, SettingsIcon } from './icons';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function MissionClock({ day, reducedMotion }: { day: number; reducedMotion: boolean }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  // Mission elapsed time: mission day 1 starts at MET 00:00:00.
  const elapsedDays = Math.max(0, day - 1);
  const seconds = tick % 60;

  return (
    <>
      <span className="bar-item bar-item--day">
        <span className="label">Mission day</span>
        <strong className="clock">{pad(day)}</strong>
      </span>
      <span className="bar-item">
        <span className="label">MET</span>
        <strong className="clock">
          {pad(elapsedDays)}:00:{pad(seconds)}
        </strong>
      </span>
    </>
  );
}

export function MissionBar() {
  const environment = useAppStore((s) => s.environment);
  const setEnvironment = useAppStore((s) => s.setEnvironment);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const setReducedMotion = useAppStore((s) => s.setReducedMotion);
  const history = useAppStore((s) => s.history);
  const synthetic = useAppStore((s) => s.synthetic);
  const setView = useAppStore((s) => s.setView);

  const env = content.environments[environment];
  const day = history[history.length - 1]?.day ?? 1;
  const reply = minimumReplySeconds(env.oneWayDelaySeconds);

  return (
    <header className="mission-bar" aria-label="Mission bar">
      <div className="mission-bar__brand">
        <span className="mission-bar__logo" aria-hidden="true">
          <HelmetIcon size={20} />
        </span>
        <span className="mission-bar__name">Astronaut Health</span>
      </div>

      <span className="mission-bar__sep" aria-hidden="true" />

      <MissionClock day={day} reducedMotion={reducedMotion} />

      <span className="mission-bar__sep" aria-hidden="true" />

      <label className="bar-item bar-item--select">
        <span className="label">Environment</span>
        <select
          id="env-select"
          className="bar-select"
          value={environment}
          onChange={(e) => setEnvironment(e.target.value as EnvironmentKey)}
        >
          {Object.values(content.environments).map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </label>

      <span
        className="bar-item bar-item--delay"
        title="A reply cannot arrive in less than twice the one-way delay"
      >
        <span className="label">Delay</span>
        <strong className="clock">{env.delayLabel}</strong>
      </span>

      <span className="bar-item bar-item--reply">
        <span className="label">Reply &ge;</span>
        <strong className="clock">{reply === 0 ? 'mins' : formatDelay(reply)}</strong>
      </span>

      <span className="mission-bar__spacer" />

      <span className="badge-offline" title="The app runs fully offline">
        <CheckCircleIcon size={12} />
        OFFLINE READY
      </span>
      {synthetic ? (
        <span className="badge-synthetic" title="All data shown is generated for the demo">
          SYNTHETIC DEMO DATA
        </span>
      ) : null}

      <button
        type="button"
        className="btn btn--sm btn--ghost"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-pressed={theme === 'light'}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      >
        {theme === 'dark' ? 'Light' : 'Dark'}
      </button>
      <button
        type="button"
        className="btn btn--sm btn--ghost"
        onClick={() => setReducedMotion(!reducedMotion)}
        aria-pressed={reducedMotion}
        aria-label={reducedMotion ? 'Turn motion on' : 'Turn motion off'}
      >
        {reducedMotion ? 'Motion: off' : 'Motion: on'}
      </button>
      <button
        type="button"
        className="btn btn--sm btn--icon btn--ghost"
        onClick={() => setView('settings')}
        aria-label="Open settings"
      >
        <SettingsIcon size={18} />
      </button>
    </header>
  );
}
