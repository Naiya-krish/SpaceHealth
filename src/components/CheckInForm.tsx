/**
 * CheckInForm: the daily check-in. Large touch targets, sliders and number
 * inputs, range validation, and a completion time of about two minutes.
 *
 * Validation uses the plausible ranges from content, so an impossible value
 * (e.g. 900 bpm) is rejected before it can reach the engine.
 */
import { useMemo, useState } from 'react';
import { content } from '../content';
import { CORE_METRICS, type MetricKey } from '../content/types';
import { isPlausible } from '../engine';
import { HudPanel } from './HudPanel';

export interface CheckInFormProps {
  onSubmit: (values: Partial<Record<MetricKey, number>>, note?: string) => void;
  onCancel: () => void;
}

type Draft = Partial<Record<MetricKey, string>>;

const SLIDER_METRICS: MetricKey[] = ['mood', 'sleep', 'ex'];

export function CheckInForm({ onSubmit, onCancel }: CheckInFormProps) {
  const [draft, setDraft] = useState<Draft>({});
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Partial<Record<MetricKey, string>>>({});

  const fields = useMemo(() => CORE_METRICS, []);

  const setValue = (metric: MetricKey, raw: string) => {
    setDraft((d) => ({ ...d, [metric]: raw }));
    setErrors((e) => ({ ...e, [metric]: undefined }));
  };

  const validate = (): Partial<Record<MetricKey, number>> | null => {
    const values: Partial<Record<MetricKey, number>> = {};
    const nextErrors: Partial<Record<MetricKey, string>> = {};
    for (const metric of fields) {
      const raw = draft[metric];
      if (raw === undefined || raw.trim() === '') continue;
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        nextErrors[metric] = 'Enter a number.';
        continue;
      }
      if (!isPlausible(metric, value)) {
        const [lo, hi] = content.plausibleRange[metric];
        nextErrors[metric] = `Must be between ${lo} and ${hi} ${content.thresholds[metric].unit}.`;
        continue;
      }
      values[metric] = value;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;
    if (Object.keys(values).length === 0) {
      setErrors({ hr: 'Enter at least one value.' });
      return null;
    }
    return values;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const values = validate();
    if (!values) return;
    onSubmit(values, note.trim() || undefined);
  };

  return (
    <HudPanel title="Today's measurements" headingLevel={2}>
      <form onSubmit={submit} noValidate>
        <p className="hero__sub" style={{ marginTop: 0 }}>
          Enter the measured values here you take that now.
        </p>
        <div className="form-grid">
          {fields.map((metric) => {
            const t = content.thresholds[metric];
            const id = `field-${metric}`;
            const error = errors[metric];
            const isSlider = SLIDER_METRICS.includes(metric);
            const [lo, hi] = content.plausibleRange[metric];
            return (
              <div className="field" key={metric}>
                <label className="field__label" htmlFor={id}>
                  <span>{t.label}</span>
                  <span>
                    {t.normal[0]}-{t.normal[1]} {t.unit} normal
                  </span>
                </label>
                <div className="field__row">
                  {isSlider ? (
                    <input
                      id={id}
                      type="range"
                      min={lo}
                      max={hi}
                      step={metric === 'sleep' ? 0.5 : 1}
                      value={draft[metric] ?? String(t.normal[0])}
                      onChange={(e) => setValue(metric, e.target.value)}
                      aria-describedby={error ? `${id}-error` : undefined}
                      aria-invalid={Boolean(error)}
                    />
                  ) : (
                    <input
                      id={id}
                      type="number"
                      inputMode="decimal"
                      step={t.precision === 0 ? 1 : 0.1}
                      min={lo}
                      max={hi}
                      value={draft[metric] ?? ''}
                      onChange={(e) => setValue(metric, e.target.value)}
                      aria-describedby={error ? `${id}-error` : undefined}
                      aria-invalid={Boolean(error)}
                      placeholder="—"
                    />
                  )}
                  <span className="label">{t.unit}</span>
                </div>
                {isSlider ? (
                  <span className="field__hint">
                     {draft[metric] === undefined
                        ? 'Not set. Move the slider to record a value.'
                           : `Current: ${draft[metric]} ${t.unit}`}
                  </span>
                      ) : null}
                {error ? (
                  <span className="field__error" id={`${id}-error`} role="alert">
                    {error}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
            <p className="field__hint">Ranges shown are illustrative Earth references.</p>
        <div className="field" style={{ marginTop: 16 }}>
          <label className="field__label" htmlFor="field-note">
            <span>Note (optional)</span>
          </label>
          <input
            id="field-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={280}
            placeholder="Anything you want the flight surgeon to know"
            style={{
              minHeight: 48,
              background: 'rgba(4,7,12,0.6)',
              border: '1px solid var(--line)',
              borderRadius: 4,
              color: 'var(--text)',
              padding: '0 12px',
              fontFamily: 'var(--font-ui)',
            }}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            Save check-in and scan
          </button>
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </HudPanel>
  );
}
