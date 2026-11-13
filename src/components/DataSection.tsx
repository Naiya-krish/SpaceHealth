/**
 * DataSection: export, import and baseline reset.
 *
 * Export protects against cleared browser data. Import accepts only a validated
 * Astronaut Health file; an untrusted file is refused with a plain-language
 * reason and never partially applied.
 */
import { useRef, useState } from 'react';
import { useAppStore } from '../store/store';
import {
  downloadFile,
  exportFileName,
  importData,
  toCsv,
  toJson,
  type ExportFormat,
} from '../store/export';

type Message = { kind: 'ok' | 'warn' | 'error'; text: string } | null;

export function DataSection() {
  const history = useAppStore((s) => s.history);
  const crewName = useAppStore((s) => s.crewName);
  const environment = useAppStore((s) => s.environment);
  const importHistory = useAppStore((s) => s.importHistory);
  const resetBaseline = useAppStore((s) => s.resetBaseline);
  const retryStorage = useAppStore((s) => s.retryStorage);
  const storageBlocked = useAppStore((s) => s.storageBlocked);

  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const doExport = (format: ExportFormat) => {
    const content =
      format === 'json'
        ? toJson({ crewName, environment, history, exportedAt: new Date().toISOString() })
        : toCsv(history);
    const fileName = exportFileName(crewName, format, today);
    const mime = format === 'json' ? 'application/json' : 'text/csv';
    const ok = downloadFile(content, fileName, mime);
    setMessage(
      ok
        ? { kind: 'ok', text: `Saved ${fileName} (${history.length} records).` }
        : { kind: 'error', text: 'The download was blocked by the browser.' },
    );
  };

  const doImport = async (file: File) => {
    // A second guard on size, before the file is even read.
    if (file.size > 1_000_000) {
      setMessage({ kind: 'error', text: 'That file is too large (limit 1 MB).' });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ kind: 'error', text: 'The file could not be read.' });
      return;
    }
    const format: ExportFormat = file.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json';
    const result = importData(text, format, { crewName, environment });

    if (!result.ok || !result.data) {
      setMessage({ kind: 'error', text: result.errors.join(' ') });
      return;
    }
    const count = importHistory(result.data);
    if (result.warnings.length > 0) {
      setMessage({
        kind: 'warn',
        text: `Imported ${count} records. ${result.warnings.length} item(s) were skipped or adjusted: ${result.warnings
          .slice(0, 3)
          .join('; ')}${result.warnings.length > 3 ? '…' : ''}`,
      });
    } else {
      setMessage({ kind: 'ok', text: `Imported ${count} records.` });
    }
  };

  return (
    <section className="data-section" aria-labelledby="data-title">
      <h2 className="card__title" id="data-title">
        Your data
      </h2>

      <p className="data-section__note">
        Your health data stays on this device. Clearing browser data deletes it, so export a copy
        regularly. An export contains only the readings you entered and your settings.
      </p>

      <div className="data-section__row">
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => doExport('json')}
          disabled={history.length === 0}
        >
          Export JSON
        </button>
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => doExport('csv')}
          disabled={history.length === 0}
        >
          Export CSV
        </button>
        <button type="button" className="btn btn--sm" onClick={() => fileRef.current?.click()}>
          Import file…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          className="sr-only"
          aria-label="Choose an Astronaut Health export to import"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void doImport(file);
          }}
        />
      </div>

      {message ? (
        <p className={`data-section__message data-section__message--${message.kind}`} role="status">
          {message.text}
        </p>
      ) : null}

      <div className="data-section__row data-section__row--danger">
        {confirmReset ? (
          <>
            <span className="data-section__note">
              This deletes every record on this device. Export first if you want a copy.
            </span>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--sm data-section__danger"
              onClick={() => {
                resetBaseline();
                setConfirmReset(false);
                setMessage({
                  kind: 'ok',
                  text: 'History cleared. Your personal baseline was reset.',
                });
              }}
            >
              Yes, delete my history
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => setConfirmReset(true)}
          >
            Reset personal baseline
          </button>
        )}
      </div>

      {storageBlocked ? (
        <p className="data-section__message data-section__message--warn">
          Storage is blocked, so records are kept in memory only and will be lost on reload.{' '}
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => {
              const ok = retryStorage();
              setMessage(
                ok
                  ? { kind: 'ok', text: 'Storage is available again. Saving is on.' }
                  : { kind: 'error', text: 'Storage is still blocked.' },
              );
            }}
          >
            Try again
          </button>
        </p>
      ) : null}
    </section>
  );
}
