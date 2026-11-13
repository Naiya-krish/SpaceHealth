# Changes - Phase 2: Decision engine (pure functions) + unit tests

Date: 2026-11-12
Status: **gate passed** (results at the bottom)

---

## 1. Files created

| File                         | Purpose                                                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/engine/engine.ts`       | Classification, personal baseline, persistence, trend, per-indicator and per-region evaluation, overall status |
| `src/engine/combinations.ts` | Stress, fever persistence and nutrition/bone combination flags                                                 |
| `src/engine/escalation.ts`   | Escalation decision and the 2x-delay notice                                                                    |
| `src/engine/report.ts`       | Plain-text flight-surgeon report                                                                               |
| `src/engine/index.ts`        | `evaluateDay`, `evaluateLatest`, `firstDayAtOrAbove`, re-exports                                               |
| `src/tests/engine.test.ts`   | 148 engine tests                                                                                               |
| `docs/HOW_IT_WORKS.md`       | Plain-language engine walkthrough                                                                              |
| `docs/TESTING.md`            | Test matrix and real results                                                                                   |
| `docs/CHANGES_PHASE_2.md`    | This file                                                                                                      |

## 2. Engine API

```ts
classify(value, normal, watch): 0 | 1 | 2
classifyMetric(metric, value): 0 | 1 | 2
isPlausible(metric, value): boolean

personalBaseline(history, metric, index): Baseline | null
persistence(history, metric, index): number
trend(history, metric, index, window?, minDelta?): Trend | null

evaluateIndicator(history, metric, index): IndicatorResult
evaluateRegion(history, region, index): RegionResult
overallStatus(regions): OverallStatus

stressFlag(history, index): CombinationFlag | null
feverPersistenceFlag(history, index): CombinationFlag | null
nutritionBoneFlag(history, index): CombinationFlag | null
combinationFlags(history, index): CombinationFlag[]

decideEscalation({ regions, flags, environment, uncertain? }): Escalation
delayNotice(environment): string

generateReport(input): string

evaluateDay(history, index, options?): DayEvaluation
evaluateLatest(history, options?): DayEvaluation
firstDayAtOrAbove(history, target, fromIndex?, options?): number | null
```

## 3. Rules as implemented

| Rule              | Implementation                                                       |
| ----------------- | -------------------------------------------------------------------- |
| Classification    | Inclusive ranges; `act` = outside normal and watch; non-finite = act |
| Baseline          | Previous 14 records, minimum 8, `z = (x - mean) / sd`, `             | z   | > 2` unusual |
| Baseline gating   | Resting-only metrics skip `duringExercise` readings                  |
| Informational     | Unusual but inside normal: never escalates by itself                 |
| Persistence       | Consecutive days outside normal; a missing value breaks the run      |
| Stress flag       | Raised resting HR + poor sleep + low mood on the same day            |
| Fever persistence | Temperature outside normal 2+ consecutive days                       |
| Nutrition/bone    | Low intake (kcal or water) + low exercise + poor sleep               |
| Escalation        | Any act value, 3+ days outside normal, or any combination flag       |
| Delay notice      | Reply cannot arrive in less than 2x the one-way delay                |
| Region status     | Worst status of the region's indicators                              |
| Banner            | Worst region status                                                  |

## 4. Decisions and assumptions

1. **HR 98 is NORMAL, not WATCH.** The brief's own thresholds put 60-100 in
   normal, so 98 is inside it. The heart region is still WATCH because systolic
   135 and diastolic 88 are WATCH. The stress combination rule (which needs a
   _raised_ resting HR) therefore does not fire on day 94; escalation comes from
   the act-level sleep and mood. This is the honest reading of the thresholds and
   is documented in `docs/HOW_IT_WORKS.md` and `docs/TESTING.md`.
2. **`duringExercise` lives on the per-metric meta**, not on the reading, so a
   single day can have a resting HR and an exercise HR.
3. **The control profile uses a tighter noise spread.** The first run flagged 5
   of 94 control days (sleep 6.6-6.7 h, social 29 min, exercise 56 min). A
   "stable control" must produce no flags, so the control's noise was reduced
   and its healthy means moved slightly inside the ranges. Sara's healthy month
   was also quietened so the decline is the only sustained signal.
4. **Optional metrics are measured on some days only** in the generator, so
   missing-data handling is exercised by the tests and the demo.
5. **The report is plain text.** It is never rendered as HTML, so there is no
   injection surface. Trends list abnormal indicators first, then the largest
   changes, capped at six.

## 5. Gate results (real output)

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

## 6. Known gaps

- No ML layer; rules are the only source of truth (Phase 9).
- No UI yet; the engine output is not visible until Phase 5.
- Thresholds remain illustrative Earth references.

## 7. Next phase

Phase 5 (per the priority order): Frontend UI, with `UI_PROMPT.md` overriding the
visual design. Phase 3 (data quality and sensor adapters) follows.
