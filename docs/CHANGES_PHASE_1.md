# Changes - Phase 1: Content, thresholds and data model

Date: 2026-11-12
Status: **gate passed** (results at the bottom)

This file records exactly what Phase 1 added. `CHANGELOG.md` holds the summary.

---

## 1. What was built

### Content files (`src/content/`)

| File                | Contents                                                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `thresholds.json`   | 16 indicators, each with `normal`, `watch`, `act: "outside-watch"`, `direction`, `precision`, `restingOnly`, `optional`, `source`, `reviewStatus`. Plus `plausibleRange` for every metric. |
| `explanations.json` | Three layers per indicator: `what`, `howToMeasure` (3-5 steps), `whyInSpace`, and `hazards`.                                                                                               |
| `actions.json`      | 18 preventive actions and 7 action rules.                                                                                                                                                  |
| `environments.json` | 5 environments with gravity, delay, emphasized hazards and a note.                                                                                                                         |
| `regions.json`      | 5 body regions, an `order` list, and an `environmental` list for cabin CO2.                                                                                                                |
| `sources.json`      | 9 source records with title, publisher, URL, review status and note.                                                                                                                       |

### Code

| File                    | Purpose                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `src/content/types.ts`  | All data-model types and constants. Pure: no React, no DOM.                               |
| `src/content/index.ts`  | Typed loader with runtime validation. Throws `ContentError` on a malformed file.          |
| `src/data/synthetic.ts` | Deterministic generator for Sara and the stable control, plus the pinned day-94 scenario. |

### Tests

| File                          | Tests | What they prove                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/tests/content.test.ts`   | 21    | Exact Phase 1 boundaries; every threshold has a known source and review status; resting-only flags; plausible ranges wider than act; three explanation layers; no diagnosis language; the five action groups; 10-minute breathing session; environment delays and gravity; region assignment; required references |
| `src/tests/synthetic.test.ts` | 14    | Same seed gives identical output; different seed differs; PRNG determinism; date arithmetic; 94 days numbered from 1; every record labeled synthetic; values finite and plausible; Sara declines after onset; control does not; day-94 values pinned                                                              |

## 2. Threshold table (as implemented)

| Indicator               | Normal    | Watch                | Act             |
| ----------------------- | --------- | -------------------- | --------------- |
| Heart rate (bpm)        | 60-100    | 50-59, 101-110       | < 50, > 110     |
| Systolic (mmHg)         | 90-129    | 85-89, 130-139       | < 85, > 139     |
| Fasting glucose (mg/dL) | 70-99     | 60-69, 100-125       | < 60, > 125     |
| Temperature (C)         | 36.1-37.2 | 35.5-36.0, 37.3-37.9 | < 35.5, >= 38.0 |
| Sleep (h)               | 7-12      | 5.5-6.99             | < 5.5           |
| Mood (1-10)             | 6-10      | 4-5                  | <= 3            |
| Exercise (min)          | 60-300    | 30-59                | < 30            |

Optional: diastolic BP, SpO2, respiratory rate, cabin CO2, water, calories,
vision, cognitive test, social contact. Full table in `docs/THRESHOLDS.md`.

## 3. Decisions and assumptions

1. **`act` is derived, not listed.** The brief says "act outside" the normal and
   watch ranges, so `act: "outside-watch"` is stored and the engine computes it.
   This removes any chance of a gap or overlap between zones.
2. **Sleep upper bound 12 h and exercise upper bound 300 min** are project-defined
   to close the normal interval. The brief only defines the lower bounds. They
   are not clinical claims and are documented as such.
3. **Cabin CO2 is environmental, not a body region.** The first validation run
   failed with `metric "co2" must belong to exactly one region, found 0`. Rather
   than force an environmental reading onto a body part, `regions.json` gained an
   `environmental` list and the loader now requires each metric to be in exactly
   one region **or** environmental.
4. **Vision belongs to the Brain region** (SANS is a neuro-ocular effect). The
   second validation run caught that vision had no region.
5. **Validation runs at import time.** A malformed content file fails fast with a
   readable message instead of silently producing wrong advice.
6. **The generator is pure.** No `Math.random`, no `Date.now`; the same seed
   always produces the same history, so tests and screenshots are stable.
7. **Sara's decline starts on day 90** and ramps over 4 days to the day-94
   scenario. A smooth ramp looks like a real drift rather than a single-day jump.

## 4. Gate results (real output)

Environment: Windows, Node v24.21.0, npm 11.19.0.

```
> npm run typecheck
> tsc -b --noEmit
(exit code 0, no errors)

> npm test
> vitest run
 ✓ src/tests/content.test.ts (21 tests) 72ms
 ✓ src/tests/synthetic.test.ts (14 tests) 257ms
 ✓ src/tests/app.test.tsx (2 tests) 845ms
 ✓ src/tests/engine.test.ts (1 test) 8ms
 Test Files  4 passed (4)
      Tests  38 passed (38)

> npm run lint
> eslint .
(exit code 0, no problems)

> npm run build
> tsc -b && vite build
✓ built
```

## 5. Known gaps

- Thresholds are illustrative Earth references and need clinician approval.
- The generator models one decline pattern; it does not cover every way a crew
  member can become unwell.
- No engine yet: classification, baselines, persistence, combinations and
  escalation are Phase 2.
- No UI yet: the content is not visible in the app until Phase 5.

## 6. Next phase

Phase 2: Decision engine (pure functions) + unit tests.
