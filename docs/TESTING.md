# Testing

How the project is tested, how to run the tests, and the real results.

> Results below were produced by running the commands on this machine. They are
> not estimates. Re-run them after any change.

## 1. How to run

```bash
npm test              # run all tests once
npm run test:watch    # watch mode
npm run test:coverage # coverage over engine, quality, sensors and store
npm run lint
npm run typecheck
npm run build
```

## 2. Test matrix

| Area            | File                          | What it covers                                                                                                           | Status    |
| --------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------- |
| App shell       | `src/tests/app.test.tsx`      | Renders, disclaimer present                                                                                              | passing   |
| Content         | `src/tests/content.test.ts`   | Exact boundaries, provenance, explanations, actions, environments, regions, sources                                      | passing   |
| Synthetic data  | `src/tests/synthetic.test.ts` | Determinism, shape, plausible values, Sara decline, control, day-94 pin                                                  | passing   |
| Decision engine | `src/tests/engine.test.ts`    | Every boundary of every indicator, baseline rules, persistence, trends, combinations, escalation, Sara, decline, control | passing   |
| Data quality    | `src/tests/quality.test.ts`   | Phase 3                                                                                                                  | not built |
| Sensors         | `src/tests/sensors.test.ts`   | Phase 3                                                                                                                  | not built |
| Store           | `src/tests/store.test.ts`     | Phase 4/5                                                                                                                | not built |
| Scenarios       | `src/tests/scenarios.test.ts` | Phase 5                                                                                                                  | not built |
| Accessibility   | `src/tests/a11y.test.ts`      | Phase 5                                                                                                                  | not built |
| Backend API     | `backend/tests/test_api.py`   | Phase 8                                                                                                                  | not built |

## 3. Engine test coverage (Phase 2)

The engine receives the most tests because a wrong boundary silently produces
wrong advice.

### Boundary values

Every boundary of every indicator is tested, for example:

| Indicator   | Values tested                                  | Expected               |
| ----------- | ---------------------------------------------- | ---------------------- |
| Heart rate  | 49, 50, 59, 60, 100, 101, 110, 111             | 2, 1, 1, 0, 0, 1, 1, 2 |
| Systolic    | 84, 85, 89, 90, 129, 130, 139, 140             | 2, 1, 1, 0, 0, 1, 1, 2 |
| Temperature | 35.4, 35.5, 36.0, 36.1, 37.2, 37.3, 37.9, 38.0 | 2, 1, 1, 0, 0, 1, 1, 2 |
| Sleep       | 5.4, 5.5, 6.99, 7, 12                          | 2, 1, 1, 0, 0          |
| Mood        | 3, 4, 5, 6, 10                                 | 2, 1, 1, 0, 0          |

All 16 indicators are covered (a test asserts that every metric key appears).

### Baseline rules

- Returns `null` below 8 records.
- Computes at exactly 8 records.
- Uses at most the previous 14 records.
- Computes `z = (x - mean) / sd` correctly.
- Flags `|z| > 2` as unusual.
- Returns `z = null` when the spread is zero.
- Excludes exercise readings from resting-only baselines.

### No escalation on a single unusual normal value

A value inside normal limits but more than 2 SD from the person's own mean is
marked **informational** and does **not** escalate.

### Persistence

- Counts consecutive days outside normal.
- Stops at the first normal day.
- Breaks the run on a missing value.
- Escalates at 3 days, not at 2.

### Combination rules

- Stress flag fires for raised resting HR + poor sleep + low mood.
- Stress flag does **not** fire when the HR reading was during exercise.
- Stress flag does **not** fire with only two of the three.
- Fever persistence fires after 2 days, not after 1.
- Nutrition/bone flag fires for low intake + low exercise + poor sleep.
- Nutrition/bone flag does not fire when intake is adequate.

### Escalation

- Escalates on any act-level value.
- States that act results need on-board action while waiting.
- Does not escalate a fully normal day.
- Uses the environment delay in the notice (station vs Mars).

### Sara's day-94 scenario

| Check                                                   | Result |
| ------------------------------------------------------- | ------ |
| Values are exactly HR 98, BP 135/88, sleep 4.5, mood 3  | pass   |
| Heart region is WATCH                                   | pass   |
| Brain region is ACT                                     | pass   |
| HR 98 is NORMAL (inside 60-100) and informational       | pass   |
| Systolic and diastolic are WATCH                        | pass   |
| Sleep and mood are ACT                                  | pass   |
| Mood trend note present ("Mood has fallen")             | pass   |
| Suggests contacting the flight surgeon                  | pass   |
| Report has values, quality labels and a synthetic label | pass   |

### Decline detection and the stable control

- Sara's decline is detected within 4 days of onset (day 90).
- The stable control has **no** flagged day across all 94 days.

## 4. Real results (2026-11-12)

Environment: Windows, Node v24.21.0, npm 11.19.0.

```
> npm run lint
> eslint .
(exit code 0, no problems)

> npm run typecheck
> tsc -b --noEmit
(exit code 0, no errors)

> npm test
> vitest run
 Test Files  4 passed (4)
      Tests  185 passed (185)

> npm run build
> tsc -b && vite build
✓ built
```

## 5. What these tests do NOT prove

- They prove the **behaviour of the design**, not clinical validity.
- Thresholds are illustrative Earth references, not clinician-approved limits.
- The synthetic data is not a model of any real astronaut.
- No test has been run with astronauts or analog-mission crews.
