/**
 * SettingsPanel: crew name, environment, theme, colour-blind-safe palette,
 * text size, reduced motion, scanlines, and data controls.
 *
 * Every control is a real button or input with a visible label, so the whole
 * panel is keyboard operable.
 */
import { content } from '../content';
import type { EnvironmentKey } from '../content/types';
import { useAppStore, type Palette, type TextScale } from '../store/store';
import { HudPanel } from './HudPanel';
import { DataSection } from './DataSection';

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="toggle-row">
      <div>
        <div style={{ fontSize: 'var(--fs-sm)' }}>{label}</div>
        <div className="label" style={{ textTransform: 'none', letterSpacing: 0 }}>
          {description}
        </div>
      </div>
      <button
        type="button"
        className="switch"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
    </div>
  );
}

export function SettingsPanel() {
  const s = useAppStore();

  return (
    <HudPanel title="Settings" headingLevel={2}>
      <div className="settings-grid">
        <div className="setting">
          <label className="field__label" htmlFor="crew-name">
            <span>Crew member</span>
          </label>
          <input
            id="crew-name"
            type="text"
            value={s.crewName}
            maxLength={40}
            onChange={(e) => s.setCrewName(e.target.value)}
          />
        </div>

        <div className="setting">
          <label className="field__label" htmlFor="settings-env">
            <span>Environment</span>
          </label>
          <select
            id="settings-env"
            value={s.environment}
            onChange={(e) => s.setEnvironment(e.target.value as EnvironmentKey)}
          >
            {Object.values(content.environments).map((env) => (
              <option key={env.id} value={env.id}>
                {env.label} ({env.delayLabel})
              </option>
            ))}
          </select>
        </div>

        <div className="setting">
          <label className="field__label" htmlFor="settings-theme">
            <span>Theme</span>
          </label>
          <select
            id="settings-theme"
            value={s.theme}
            onChange={(e) => s.setTheme(e.target.value as 'dark' | 'light')}
          >
            <option value="dark">Dark (default)</option>
            <option value="light">Light</option>
          </select>
        </div>

        <div className="setting">
          <label className="field__label" htmlFor="settings-palette">
            <span>Status palette</span>
          </label>
          <select
            id="settings-palette"
            value={s.palette}
            onChange={(e) => s.setPalette(e.target.value as Palette)}
          >
            <option value="default">Default (green / amber / red)</option>
            <option value="cb-safe">Colour-blind safe (blue / orange / magenta)</option>
          </select>
        </div>

        <div className="setting">
          <label className="field__label" htmlFor="settings-text">
            <span>Text size</span>
          </label>
          <select
            id="settings-text"
            value={s.textScale}
            onChange={(e) => s.setTextScale(Number(e.target.value) as TextScale)}
          >
            <option value={100}>100%</option>
            <option value={125}>125%</option>
            <option value={150}>150%</option>
          </select>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <Toggle
          label="Reduced motion"
          description="No scan beam, no rotation, no scrolling ECG."
          checked={s.reducedMotion}
          onChange={s.setReducedMotion}
        />
        <Toggle
          label="Scanlines"
          description="Faint overlay on the whole app. Decoration only."
          checked={s.scanlines}
          onChange={s.setScanlines}
        />
      </div>

      <DataSection />

      <div className="form-actions">
        <button type="button" className="btn btn--sm btn--ghost" onClick={s.resetToDemo}>
          Reset to synthetic demo
        </button>
      </div>

      <p className="label" style={{ marginTop: 12, textTransform: 'none', letterSpacing: 0 }}>
        Storage: {s.storageBlocked ? 'blocked, running in memory' : 'on this device'}.
        {s.storageError ? ` Last error: ${s.storageError}.` : ''} Health data stays on this device
        unless you send a report.
      </p>
    </HudPanel>
  );
}
