# Changelog

All notable changes to this project are documented here. One entry per phase.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the
project uses [Semantic Versioning](https://semver.org/).

> This is a demonstration and decision support tool, **not a medical device**.
> Thresholds are illustrative Earth references and have not been tested with
> astronauts.

---

## [Unreleased]

### Phase 4 - State and safe storage (2026-11-13)

Completes the storage phase. The store itself existed from Phase 5; this phase
adds the data-safety path, the tests and the privacy document.

**Added**

- `src/store/export.ts`: versioned JSON export, CSV export, validated import,
  `normaliseHistory`, `exportFileName`, `downloadFile`.
- `src/components/DataSection.tsx`: export JSON/CSV, import a file, reset
  personal baseline (confirmed), retry blocked storage.
- `src/tests/store.test.ts`: 41 tests covering the storage wrappers, simulated
  storage failure, export shapes, import validation and both round-trips.
- `PRIVACY.md`: what data exists, where it lives, retention, export/import,
  what is sent to Earth, who sees it, risks and residual risks.
- `scripts/verify-phase4.mjs`: the gate driven in a real browser.

**Changed**

- `src/store/store.ts`: added `importHistory`, `resetBaseline`, `retryStorage`.
- `src/App.tsx`: Settings and Guide are reachable with no check-in data, and
  the no-data card offers "Import a saved file".
- `SettingsPanel`: `Clear history` became the confirmed "Reset personal
  baseline".
- Imported files are untrusted input: 1 MB / 1,100-record limits, per-value
  range checks, unknown fields discarded, out-of-range values dropped with a
  warning rather than clamped.

**Fixed**

- Importing the app's own JSON export failed (the importer only read metrics at
  the top level of a row). It now reads the nested `values` object first.
- A record whose readings were all out of range was accepted as an empty day.
- Clearing the history made **Import unreachable**, because the shell fell
  through to the no-data card and the file picker could not be opened.

**Gate results (run on 2026-11-13)**

| Check                              | Result                                                                                  |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run lint`                     | pass, 0 problems                                                                        |
| `npm run typecheck`                | pass, 0 errors                                                                          |
| `npm test`                         | pass, 6 files, 258 tests                                                                |
| `npm run build`                    | pass, 72 modules, 328.66 kB JS / 101.49 kB gzip                                         |
| Storage failure (unit)             | pass: every storage call throws, app still adds a check-in and records a readable error |
| Storage blocked (browser)          | pass: 4 KPI cards, scanner, SYNTHETIC DEMO DATA label, 0 app errors                     |
| Export/import round-trip (unit)    | pass: JSON and CSV both return the original records                                     |
| Export/import round-trip (browser) | pass: 94 exported, 0 after reset, 94 restored                                           |

**Known gaps**

- Optional IndexedDB (Dexie) not implemented; recorded in `docs/BACKLOG.md`.
- Import replaces the history rather than merging.
- The export file is not encrypted; residual risk documented in `PRIVACY.md`.
- Only Chromium was tested; Firefox and Safari quota behaviour is unverified.

### Phase 5 - Frontend UI, "Orbital Scan" v2 (2026-11-13)

**Presentation-only redesign.** Engine logic, thresholds, escalation and storage
were not changed, except one sanctioned additive output (below).

**Added**

- New visual language: deep-space palette, glass cards (16px radius, top-edge
  highlight), 20px grid gap, calm by default with alarm red only for real ACT.
- Bundled OFL fonts (Inter, Space Grotesk) as `.woff2` in `public/fonts`, loaded
  by `@font-face`. No CDN, no Google Fonts. Body text is sans; monospace is
  reserved for the MET clock and small tags.
- `StatusHeadline` + pure `buildHeadline()`: one plain-words sentence answering
  "Am I OK?", with an icon + kicker + a single primary action.
- `KpiCard`: four primary cards (HR, BP, Sleep, Mood) with icon tile, big
  number, status chip, a plain-words comparison against the person's usual and
  a 14-day bar strip.
- `VitalChip` row for SpO2, temperature, glucose and exercise.
- `StatusDonut` + pure `countStatuses()`: segmented ACT / WATCH / NORMAL /
  NO DATA counts with a "need attention" centre. Replaces the readiness ring.
- `FooterDisclaimer`: persistent footer strip plus an accessible dialog with
  the full safety text.
- One-screen dashboard layout (`DashboardView`) that fits 1440x900 without
  scrolling; Trends and Guide are lazy-loaded.
- `Card` primitive; `GuidanceCard` and `ActionsList` rewritten on it with
  scrollable bodies.
- 13 UI-logic tests (`src/tests/ui-logic.test.ts`) for the headline wording and
  the donut counts.

**Changed**

- `src/styles/tokens.css` rewritten for v2 (legacy token names kept as aliases).
- `src/styles/hud.css` reduced to the components still in use; the entire old
  shell layout was deleted because it overrode the new one.
- Scanner SVG is sized from its own aspect ratio and centred, so it no longer
  stretches or overflows its card. The figure is rebuilt from overlapping
  rounded rectangles and ellipses (solid fills) so limbs no longer float.
- Region callouts moved into two fixed gutters with leader lines.
- Status chips gained a fourth state, **NO DATA** (grey, dashed circle).
- `IndicatorResult` gained `measured: boolean` (additive; `status` unchanged).

**Gate results (run on 2026-11-13)**

| Command             | Result                                                          |
| ------------------- | --------------------------------------------------------------- |
| `npm run lint`      | pass, 0 problems                                                |
| `npm run typecheck` | pass, 0 errors                                                  |
| `npm test`          | pass, 5 files, 217 tests                                        |
| `npm run build`     | pass, 70 modules, 319.71 kB JS / 98.73 kB gzip                  |
| Browser check       | 0 console errors, 0 failed requests, no page scroll at 1440x900 |

**Known gaps**

- Detail drawer (section 11) and the check-in stepper (section 12) are not
  built; the single-page check-in form is still in use.
- The scan timeline is a working state machine but not the full 5-stage
  animation.
- Not verified: grayscale readability, a full contrast audit, and 1024 / 390 px
  screenshots after the last change.
- See `docs/CHANGES_PHASE_5.md` for the full acceptance report.

### Phase 2 - Decision engine (pure functions) + unit tests (2026-11-12)

**Added**

- `src/engine/engine.ts`: `classify` (0 normal, 1 watch, 2 act, inclusive
  ranges), `classifyMetric`, `isPlausible`, `personalBaseline` (previous 14
  records, minimum 8, `|z| > 2` unusual, exercise readings excluded for
  resting-only metrics), `persistence` (missing breaks the run), `trend`,
  `evaluateIndicator`, `evaluateRegion` (worst indicator wins) and
  `overallStatus`.
- `src/engine/combinations.ts`: stress flag (raised resting HR + poor sleep +
  low mood), fever persistence (2+ days), nutrition/bone risk (low intake + low
  exercise + poor sleep).
- `src/engine/escalation.ts`: `decideEscalation` (act value, 3+ days outside
  normal, any combination flag) and `delayNotice` (2x one-way delay).
- `src/engine/report.ts`: plain-text flight-surgeon report with values, trends,
  flags, data-quality labels and a synthetic-data label.
- `src/engine/index.ts`: `evaluateDay`, `evaluateLatest`, `firstDayAtOrAbove`.
- `src/tests/engine.test.ts`: 148 tests covering every boundary of every
  indicator, baseline rules, persistence, trends, combinations, escalation,
  Sara's day-94 scenario, decline detection and the stable control.
- Docs: `docs/HOW_IT_WORKS.md`, `docs/TESTING.md`, `docs/CHANGES_PHASE_2.md`.

**Changed**

- `CheckIn.meta` now carries an optional `duringExercise` flag per metric, so
  context gating works for resting-only baselines.
- `src/data/synthetic.ts`: the control profile uses a tighter noise spread so it
  stays inside the normal ranges (0 flagged days out of 94); optional metrics
  (SpO2, respiratory rate, CO2, vision, cognitive) are now measured on some days
  only, so missing data is exercised. Sara's healthy month is quieter, so the
  decline is the only sustained signal.
- The report lists trends for abnormal indicators first, then the largest
  changes, and labels the missing list "NOT MEASURED TODAY".

**Gate results (run on 2026-11-12)**

| Command             | Result                   |
| ------------------- | ------------------------ |
| `npm run lint`      | pass, 0 problems         |
| `npm run typecheck` | pass, 0 errors           |
| `npm test`          | pass, 4 files, 185 tests |
| `npm run build`     | pass                     |

**Known gaps**

- HR 98 in Sara's scenario is NORMAL by the brief's own thresholds (60-100).
  The heart region is WATCH because systolic and diastolic are WATCH. The
  stress combination rule therefore does not fire on day 94; escalation comes
  from the act-level sleep and mood values. This is documented in
  `docs/HOW_IT_WORKS.md`.
- No ML layer yet; rules are the only source of truth.

### Phase 1 - Content, thresholds and data model (2026-11-12)

**Added**

- `src/content/thresholds.json`: 16 indicators with inclusive normal and watch
  ranges, `act = outside-watch`, a `source` and
  `reviewStatus: "illustrative, needs clinician approval"` on every row, plus a
  `plausibleRange` table used to reject impossible values (e.g. 900 bpm).
- `src/content/explanations.json`: three layers per indicator (what it is, how
  to measure it step by step, why it matters in space) linked to the five
  hazards.
- `src/content/actions.json`: 18 preventive actions and 7 action rules covering
  the five required groups (low mood + poor sleep, little exercise, rising BP,
  low-grade fever, low intake) plus raised resting HR and low SpO2.
- `src/content/environments.json`: transit, station, rover, Moon base and Mars
  base with gravity, emphasized hazards, one-way delay and a delay label.
- `src/content/regions.json`: Brain, Heart, Immune, Metabolism, Bones and
  muscles, each with indicators and hazards; cabin CO2 is listed as
  `environmental` context rather than a body region.
- `src/content/sources.json`: 9 source records, including the NASA HRP, Human
  Research Roadmap, NASA-STD-3001, Twins Study, Spaceflight Standard Measures,
  Artemis II and the Bluetooth Heart Rate Profile.
- `src/content/types.ts`: `Reading`, `CheckIn`, `Quality`, `ReadingSource`,
  `StatusLevel`, `HazardKey`, `RegionKey`, `EnvironmentKey`, threshold,
  explanation, action, environment, region and source types, plus
  `minimumReplySeconds()` (2x one-way delay) and `formatDelay()`.
- `src/content/index.ts`: typed loader that validates every content file at
  import time and throws a readable `ContentError` on a malformed file
  (unknown metric, unknown source, overlapping watch ranges, a metric with no
  region, a missing explanation).
- `src/data/synthetic.ts`: deterministic generator (Mulberry32 + Box-Muller) for
  Sara (94 days, decline from day 90) and a stable control, plus the pinned
  `SARA_DAY_94` scenario and `generateSaraScenario()`.
- Tests: `src/tests/content.test.ts` (21 tests) and
  `src/tests/synthetic.test.ts` (14 tests).
- Docs: `docs/THRESHOLDS.md`, `docs/DATA_DICTIONARY.md`,
  `docs/SCIENCE_BACKGROUND.md`, `docs/DATA_CARD.md`,
  `docs/CHANGES_PHASE_1.md`.

**Changed**

- `src/content/regions.json` gained an `environmental` list so cabin CO2 is
  modeled as context instead of being forced onto a body region. The loader
  now requires every metric to be in exactly one region **or** environmental.

**Gate results (run on 2026-11-12)**

| Command             | Result                  |
| ------------------- | ----------------------- |
| `npm run typecheck` | pass, 0 errors          |
| `npm test`          | pass, 4 files, 38 tests |
| `npm run lint`      | pass, 0 problems        |
| `npm run build`     | pass                    |

**Known gaps**

- Thresholds are illustrative Earth references and need clinician approval.
- The sleep and exercise upper bounds (12 h, 300 min) are project-defined to
  close the normal interval; they are not clinical claims.
- The generator models one decline pattern only.

### Phase 0 - Research, scope and project setup (2026-11-12)

**Added**

- Repository layout: `src/` (components, content, engine, sensors, quality,
  store, ml, data, styles, tests), `backend/` (FastAPI + SQLite, empty until
  Phase 8), `notebooks/`, `data/` (raw read-only, processed), `scripts/`,
  `docs/`, `public/`, `standalone/`, `.github/`.
- Vite + React + TypeScript (strict) scaffold with Zustand, Vitest, ESLint,
  Prettier and `vite-plugin-pwa` installed and pinned in `package-lock.json`.
- `tsconfig.json` (app, composite) and `tsconfig.node.json` (tooling) with
  `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `verbatimModuleSyntax`.
- `vite.config.ts` with a relative `base` so the build can be hosted in a
  sub-folder; `vitest.config.ts` with jsdom and a coverage scope over the engine,
  quality, sensors and store modules.
- `eslint.config.js` (flat config) with TypeScript, React Hooks and React Refresh
  rules.
- Minimal app shell (`src/App.tsx`, `src/main.tsx`, `src/styles/tokens.css`) that
  renders the product name and the safety disclaimer.
- Tests: `src/tests/app.test.tsx` (shell renders, disclaimer present) and a
  placeholder `src/tests/engine.test.ts` harness.
- `docs/scope.md` with the must-have list, the optional list, the explicit
  out-of-scope list and the feature freeze.
- `docs/references.md` citing NASA HRP and the Human Research Roadmap, the NASA
  Twins Study (Garrett-Bakelman et al., Science 2019), NASA-STD-3001, Spaceflight
  Standard Measures (Hardy et al., npj Microgravity 2025), Artemis II Standard
  Measures / hrpdatachallenge.org, and the Bluetooth SIG Heart Rate Profile.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `LICENSE` (MIT), `.gitignore`,
  `.env.example` (placeholders only), `.editorconfig`, `.prettierrc`,
  `.prettierignore`.
- CI workflow `.github/workflows/ci.yml` (lint, typecheck, test, build; backend
  job skipped until `backend/requirements.txt` exists), issue templates and a
  pull request template.
- `docs/CHANGES_PHASE_0.md` describing exactly what changed in this phase.

**Changed**

- TypeScript pinned to `5.9.3` instead of `7.0.2`: `typescript-eslint@8.72.2`
  declares a peer range of `>=4.8.4 <6.1.0`, so TypeScript 7 cannot be used with
  the current linter. Recorded as an assumption in the phase report.

**Gate results (run on 2026-11-12, Windows, Node v24.21.0, npm 11.19.0)**

| Command                | Result                                              |
| ---------------------- | --------------------------------------------------- |
| `npm run lint`         | pass, 0 problems                                    |
| `npm run typecheck`    | pass, 0 errors                                      |
| `npm test`             | pass, 2 files, 3 tests                              |
| `npm run build`        | pass, `dist/` written (220.02 kB JS, 68.87 kB gzip) |
| `npm run format:check` | pass                                                |
| `npm run dev`          | starts, `http://localhost:5173/` returns HTTP 200   |

**Known gaps**

- No decision engine, content, sensors or UI yet; those are Phases 1, 2, 3 and 5.
- The backend, notebooks and data folders are empty placeholders.
- Thresholds are not yet written; they arrive in Phase 1 with sources and
  `reviewStatus`.
