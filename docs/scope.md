# Scope: Astronaut Self-Health Monitor

Status: **Phase 0 (research, scope, project setup)**. This file is the contract for
what is in and out of the build. Anything not listed under "Must have" is out of
scope until it is moved here deliberately.

Product: an offline-first, visual self-health monitoring tool for astronauts on
long-duration missions (transit, station, rover, Moon base, Mars base). It does
three jobs: **Collect** health indicators, **Show** status clearly, and **Guide**
what it means and what to do next, including when to contact the flight surgeon.

It is **decision support, never diagnosis**, and a **demonstration, not a medical
device**.

---

## 1. Must have (feature freeze list)

These are frozen. They are the only features that may be built in Phases 1-7.

### Collect

- [ ] Daily check-in form: heart rate, systolic/diastolic BP, SpO2, fasting glucose,
      temperature, sleep hours, mood (1-10), exercise minutes.
- [ ] Optional indicators: respiratory rate, cabin CO2, water/calorie intake,
      vision self-test, short cognitive test, social contact.
- [ ] Every reading carries `{ metric, value, unit, timestamp, source, quality }`
      with `quality` in `good | noisy | manual`.
- [ ] Manual entry and a simulated sensor adapter always work with no hardware.
- [ ] Range validation rejects impossible values (e.g. 900 bpm).

### Show

- [ ] Interactive SVG body map with five regions: Brain, Heart, Immune,
      Metabolism, Bones and muscles.
- [ ] Status is always **color + icon + word** (NORMAL / WATCH / ACT).
- [ ] Trend charts with a shaded normal band, trend arrow and trend sentence.
- [ ] Overall status banner and a crew readiness score built transparently from
      the status levels.
- [ ] Environment modes: transit, station, rover, Moon base, Mars base.

### Guide

- [ ] Three explanation layers per indicator: what it is, how to measure it,
      why it matters in space (linked to the five hazards).
- [ ] Preventive actions table (low mood + poor sleep, little exercise, rising BP,
      low-grade fever, low intake).
- [ ] Escalation: contact the flight surgeon on any Act value, 3+ consecutive days
      outside normal, or any combination flag.
- [ ] Flight-surgeon report: plain-text summary with values, trends, flags,
      data-quality labels and a synthetic-data label.

### Decision engine

- [ ] Pure TypeScript functions, no React imports.
- [ ] Threshold classification (0 normal, 1 watch, 2 act).
- [ ] Personal baseline z-score over the previous 14 records, only when >= 8 exist,
      `|z| > 2` = unusual for this person, never escalates alone.
- [ ] Persistence counting and combination rules (stress flag, fever persistence,
      nutrition/bone risk flag).
- [ ] Resting heart rate only; exercise values excluded from baselines.

### Daily loop and engagement

- [ ] Time-based and data-based reminders.
- [ ] Streaks and badges that **never** penalize honest reporting of illness.
- [ ] Guided breathing session (10 minutes) as a completable action.
- [ ] The 9-step Sara loop works end to end offline in under two minutes.

### Offline

- [ ] Installable PWA (service worker + manifest), no CDNs, no external fonts,
      no remote images, no API calls in the crew app.
- [ ] Single-file `standalone/index.html` fallback that opens from disk.
- [ ] JSON/CSV export and import.
- [ ] Storage failures never crash the app; labeled synthetic demo data is the
      fallback.

### Accessibility and safety

- [ ] WCAG AA contrast, full keyboard flow, visible focus, 48px touch targets.
- [ ] `prefers-reduced-motion` respected plus an in-app toggle.
- [ ] Live-region announcements and chart text summaries.
- [ ] Visible disclaimer in the app and in the README.
- [ ] Every threshold has a `source` and `reviewStatus`.

---

## 2. Optional (only after the must-haves pass their gates)

- [ ] Web Bluetooth Heart Rate Profile adapter (feature-detected, graceful fallback).
- [ ] CSV/JSON file import adapter.
- [ ] Experimental camera PPG pulse estimator, labeled "experimental".
- [ ] Optional ground-side FastAPI + SQLite service with a surgeon dashboard and a
      communication-delay model.
- [ ] Small-sample ML: personal baselines, change-point detection, regularized
      logistic regression, mixed-effects model, exponential smoothing, exported as
      `model.json` and evaluated in TypeScript.
- [ ] Color-blind-safe alternate palette in Settings.
- [ ] Text size scale (100/125/150%).

---

## 3. Explicitly out of scope (do not build)

- Diagnosis, treatment prescriptions, or any wording that says "you have X".
- Deep neural networks, LLMs as a medical decision maker, or any model that
  overrides escalation rules.
- Any measurement that cannot be taken on board: bathroom scale, MRI, CT,
  full laboratory analyzers, in-person specialist consultation.
- Facial emotion estimation as a measurement.
- Required cloud services, CDNs, external fonts, remote images, third-party APIs.
- Server-rendered frameworks, microservices, containers, orchestration.
- 3D body models (an original SVG figure is used instead).
- NASA logo, worm logo or any agency insignia; third-party anatomy images.
- Real personal health data anywhere in the repository.
- Accounts, social features, or crew-to-crew messaging beyond the optional
  crew challenge.
- Native mobile apps (the PWA is the delivery vehicle).

---

## 4. Constraints that shape every decision

| Constraint                             | Consequence                                                             |
| -------------------------------------- | ----------------------------------------------------------------------- |
| Delayed or absent communication        | No required cloud dependency; the app never waits for ground input      |
| Few astronauts in available datasets   | Simple, personalized models and honest validation                       |
| Hackathon time limit (Nov 14-15, 2026) | No infrastructure that does not appear on screen                        |
| Medical risk                           | Conservative escalation, visible limitations, sourced thresholds        |
| Gloved, tired users                    | Large targets, few taps, calm palette, alarm colors only when warranted |

Communication delay model used throughout: station ~0 s, Moon ~1.3 s,
Mars/deep space ~3-22 min one-way. A reply can never arrive in less than
**2x the one-way delay**.

---

## 5. Build order

Priority order for the event: **Phases 0, 1, 2, 5, 6, 7** (working check-in,
tested rules, body map, daily loop, offline PWA), then **3, 8, 9, 11** as time
allows. Phase 4 (state and safe storage) is folded into the store work needed by
Phases 5-7. Phase 10 (QA, security, deployment) is executed as the final gate.

Never trade the offline demo for an extra feature.

---

## 6. Definition of done for the whole project

- Fresh clone, then the README quick start works with no undocumented steps.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` all pass.
- The six-step offline procedure passes on the demo device.
- The Sara day-94 scenario reproduces exactly as scripted.
- Every threshold has a source and review status; synthetic data is labeled
  everywhere; the disclaimer is visible.
- No secrets or real health data in the repo or its history.
- Accessibility audit has no critical failures.
