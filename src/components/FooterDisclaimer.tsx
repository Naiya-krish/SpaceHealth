/**
 * FooterDisclaimer: a persistent footer strip. Short line plus an info button
 * that opens the full safety text in a small dialog. Never truncated, never
 * dismissible.
 */
import { useEffect, useRef, useState } from 'react';
import { DISCLAIMER_FULL, DISCLAIMER_SHORT } from './disclaimerText';
import { InfoIcon } from './icons';

export function FooterDisclaimer() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <footer className="footer" aria-label="Safety notice">
      <p className="footer__text">{DISCLAIMER_SHORT}</p>
      <button
        ref={buttonRef}
        type="button"
        className="footer__info"
        aria-expanded={open}
        aria-controls="disclaimer-dialog"
        onClick={() => setOpen((v) => !v)}
        aria-label="Read the full safety notice"
      >
        <InfoIcon size={16} />
        <span>Details</span>
      </button>

      {open ? (
        <div
          className="disclaimer-dialog"
          id="disclaimer-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="disclaimer-title"
          tabIndex={-1}
          ref={dialogRef}
        >
          <h2 id="disclaimer-title">Safety notice</h2>
          {DISCLAIMER_FULL.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
          <button
            type="button"
            className="btn btn--sm btn--primary"
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
          >
            Close
          </button>
        </div>
      ) : null}
    </footer>
  );
}
