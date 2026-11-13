# Disclaimer

**This software is a demonstration and a decision-support tool. It is not a
medical device, and it does not diagnose, treat, cure or prevent any disease.**

## What this means in practice

- The app shows what was measured, how it compares with a reference range and
  with the person's own recent values, and what actions are commonly
  recommended. It never says "you have X".
- Every recommendation is a suggestion to consider, not an instruction. The
  crew member and the flight surgeon remain responsible for medical decisions.
- When the app is uncertain, it escalates conservatively and advises contacting
  the flight surgeon.

## Thresholds are illustrative

- All thresholds are **common adult Earth reference ranges used for
  illustration**. They carry the review status
  `illustrative, needs clinician approval`.
- Spaceflight shifts several normal values (fluid shifts, cardiovascular
  deconditioning, altered sleep), so population ranges are a starting point
  only. Personal baselines are preferred.
- Before any real use, every threshold must be replaced with a
  clinician-approved, mission-specific limit and recorded in
  `docs/THRESHOLDS.md`.

## Not tested with astronauts

- This tool has **not** been tested with astronauts or analog-mission crews.
- Sensor accuracy in microgravity and under mission conditions is **not
  established** here. Real missions must use flight-qualified devices.
- Synthetic scenarios demonstrate the behaviour of the design. They do **not**
  prove clinical validity.

## Approximate figures

Bone-loss rates, communication delays, gravity fractions and orbit altitudes
quoted in the documentation are approximate and must be verified in the primary
sources. See `docs/references.md`.

## Data

- The repository contains **no real personal health data**. All demo data is
  synthetic and labeled as such wherever it appears.
- Health data stays on the device by default. See `PRIVACY.md`.

## No warranty

The software is provided "as is", without warranty of any kind, under the MIT
License. See `LICENSE`.
