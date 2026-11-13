# Backlog

Ideas that are **not** in the current phase. Nothing here is built until it is
moved into `docs/scope.md` deliberately.

## Deferred from the must-have list

- Encrypted export (password-protected JSON) for the crew data file. Phase 4
  exports plain JSON/CSV; encryption is an open residual risk in `PRIVACY.md`.
- **IndexedDB (Dexie) for longer histories** — optional in Phase 4 and not
  built. `localStorage` holds about 5 MB, which is roughly a few years of daily
  check-ins; Dexie would remove that ceiling.
- **Merging two imports** — Phase 4 import replaces the history. Merging by day,
  with a conflict rule, is not offered.
- Multi-crew support on one device (currently one crew member per device).
- Printable one-page report for a handover between crew members.

## Deferred from Phase 5 (UI_PROMPT v2)

- Detail drawer (section 11) with tabs and a focus trap.
- Check-in stepper (section 12): one question per step.
- Full scan timeline (section 9): stage expansion, FLIP glide, count-up.
- Starfield canvas background.

## Deferred from Phase 4 (testing)

- Storage-quota tests on Firefox and Safari. Only Chromium is currently tested.

## Optional features (Phases 3, 8, 9)

- Web Bluetooth Heart Rate Profile adapter with a device picker.
- CSV/JSON file import with schema validation and size limits.
- Experimental camera PPG pulse estimator, labeled "experimental".
- Ground-side FastAPI service, surgeon dashboard, communication-delay model.
- Small-sample ML: change-point detection, regularized logistic regression,
  mixed-effects model, exponential smoothing, exported as `model.json`.

## Ideas for after the event

- Analog-mission usability study with classmates or a habitat analog.
- Clinician review of every threshold, with a signed review record.
- Localization (the UI is English-only today).
- Voice input for gloved use.
- Integration with a real flight-qualified sensor suite.
- A "what changed since yesterday" digest for the flight surgeon.
