# Data Dictionary

Every field, unit and range used by the app. Types are defined in
`src/content/types.ts`; content is in `src/content/*.json`.

## 1. `Reading`

A single measurement. A raw sensor value is not a measurement until it has a
source and a quality label.

| Field            | Type            | Unit / values                                                                  | Notes                                                           |
| ---------------- | --------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `metric`         | `MetricKey`     | see section 2                                                                  | Which indicator                                                 |
| `value`          | `number`        | unit of the metric                                                             | Finite number; impossible values are rejected before this point |
| `unit`           | `string`        | e.g. `bpm`, `mmHg`, `C`                                                        | Copied from the threshold definition                            |
| `timestamp`      | `string`        | ISO-8601                                                                       | Stamped on receipt                                              |
| `source`         | `ReadingSource` | `manual`, `simulated`, `ble-heart-rate`, `file-import`, `camera-ppg`, `device` | Where it came from                                              |
| `quality`        | `Quality`       | `good`, `noisy`, `manual`                                                      | Travels into the UI and the report                              |
| `duringExercise` | `boolean?`      |                                                                                | When true, the reading is excluded from resting baselines       |

## 2. `MetricKey`

| Key      | Label                    | Unit        | Precision | Direction | Resting only | Optional |
| -------- | ------------------------ | ----------- | --------- | --------- | ------------ | -------- |
| `hr`     | Heart rate               | bpm         | 0         | high-bad  | yes          | no       |
| `sys`    | Systolic blood pressure  | mmHg        | 0         | high-bad  | yes          | no       |
| `dia`    | Diastolic blood pressure | mmHg        | 0         | high-bad  | yes          | yes      |
| `glu`    | Fasting glucose          | mg/dL       | 0         | high-bad  | no           | no       |
| `temp`   | Body temperature         | C           | 1         | high-bad  | no           | no       |
| `sleep`  | Sleep                    | h           | 1         | low-bad   | no           | no       |
| `mood`   | Mood                     | /10         | 0         | low-bad   | no           | no       |
| `ex`     | Exercise                 | min         | 0         | low-bad   | no           | no       |
| `spo2`   | Blood oxygen saturation  | %           | 0         | low-bad   | yes          | yes      |
| `rr`     | Respiratory rate         | breaths/min | 0         | high-bad  | yes          | yes      |
| `co2`    | Cabin CO2                | ppm         | 0         | high-bad  | no           | yes      |
| `water`  | Water intake             | L           | 1         | low-bad   | no           | yes      |
| `kcal`   | Calorie intake           | kcal        | 0         | low-bad   | no           | yes      |
| `vision` | Vision self-test         | score       | 0         | low-bad   | no           | yes      |
| `cog`    | Cognitive test           | score       | 0         | low-bad   | no           | yes      |
| `social` | Social contact           | min         | 0         | low-bad   | no           | yes      |

`direction` is used for trend wording ("rising" vs "falling"). It does not
change classification, which is symmetric around the normal range.

## 3. `CheckIn`

One day of data. **Missing means missing, never zero.**

| Field       | Type                                              | Notes                                                        |
| ----------- | ------------------------------------------------- | ------------------------------------------------------------ |
| `day`       | `number`                                          | Mission day, 1-based                                         |
| `date`      | `string`                                          | `YYYY-MM-DD`                                                 |
| `values`    | `Partial<Record<MetricKey, number>>`              | Absent key = not measured                                    |
| `meta`      | `Partial<Record<MetricKey, { source, quality }>>` | Absent entry defaults to `manual` / `good`                   |
| `note`      | `string?`                                         | Free text; never rendered as HTML                            |
| `synthetic` | `boolean?`                                        | True for demo data; must be labeled in the UI and the report |

## 4. `IndicatorThreshold`

| Field                 | Type                    | Notes                                            |
| --------------------- | ----------------------- | ------------------------------------------------ |
| `id`                  | `MetricKey`             | Must equal its key in `thresholds.json`          |
| `label`, `shortLabel` | `string`                | Display names                                    |
| `unit`                | `string`                | Display unit                                     |
| `precision`           | `0-3`                   | Decimal places for display                       |
| `direction`           | `high-bad` \| `low-bad` | Trend wording                                    |
| `normal`              | `[min, max]`            | Inclusive                                        |
| `watch`               | `[min, max][]`          | Inclusive, must not overlap normal or each other |
| `act`                 | `'outside-watch'`       | Anything not normal or watch                     |
| `restingOnly`         | `boolean`               | Exclude exercise readings from baselines         |
| `optional`            | `boolean?`              | Not required in a daily check-in                 |
| `source`              | `string`                | Must exist in `sources.json`                     |
| `reviewStatus`        | `string`                | `illustrative, needs clinician approval`         |

## 5. `Explanation`

| Field          | Type          | Notes                                   |
| -------------- | ------------- | --------------------------------------- |
| `what`         | `string`      | Layer 1: what the indicator is          |
| `howToMeasure` | `string[]`    | Layer 2: step-by-step, at least 3 steps |
| `whyInSpace`   | `string`      | Layer 3: why it matters in space        |
| `hazards`      | `HazardKey[]` | Links to the five hazards               |

## 6. `PreventiveAction` and `ActionRule`

| Field             | Type      | Notes                                |
| ----------------- | --------- | ------------------------------------ |
| `id`              | `string`  | Unique                               |
| `title`, `detail` | `string`  | Plain language                       |
| `durationMin`     | `number`  | Estimated minutes                    |
| `completable`     | `boolean` | Can be checked off in the daily loop |
| `source`          | `string`  | Must exist in `sources.json`         |

`ActionRule` maps an early signal (`when`) to a list of action ids. Rules:
`low-mood-poor-sleep`, `little-exercise`, `rising-bp`, `low-grade-fever`,
`low-intake`, `high-heart-rate`, `low-oxygen`.

## 7. `Environment`

| Field                 | Type                                                  | Notes                                             |
| --------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| `id`                  | `transit` \| `station` \| `rover` \| `moon` \| `mars` |                                                   |
| `label`, `shortLabel` | `string`                                              | Display names                                     |
| `gravity`             | `microgravity` \| `partial`                           |                                                   |
| `gravityFraction`     | `number`                                              | 0 to 1 (Moon ~0.166, Mars ~0.375)                 |
| `oneWayDelaySeconds`  | `number`                                              | Station 0, Moon 1.3, Mars/transit 600 (mid-range) |
| `delayLabel`          | `string`                                              | Human-readable, e.g. `3-22 min`                   |
| `emphasis`            | `HazardKey[]`                                         | Risks the UI emphasizes                           |
| `note`                | `string`                                              | One-line description                              |

A reply can never arrive in less than **2x** `oneWayDelaySeconds`
(`minimumReplySeconds()` in `types.ts`).

## 8. `Region`

| Field        | Type                                                      | Notes                                      |
| ------------ | --------------------------------------------------------- | ------------------------------------------ |
| `id`         | `brain` \| `heart` \| `immune` \| `metabolism` \| `bones` |                                            |
| `label`      | `string`                                                  | Display name                               |
| `function`   | `string`                                                  | What the region does                       |
| `indicators` | `MetricKey[]`                                             | Every metric belongs to exactly one region |
| `hazards`    | `HazardKey[]`                                             | Hazards that most affect the region        |

Cabin CO2 is listed under `environmental` in `regions.json`: it is context, not
a body region, and never colors the body map.

## 9. `SourceRef`

| Field                | Type     | Notes                                                   |
| -------------------- | -------- | ------------------------------------------------------- |
| `id`                 | `string` | Referenced by `source` fields                           |
| `title`, `publisher` | `string` | Citation                                                |
| `url`                | `string` | May be empty for project-defined scales                 |
| `reviewStatus`       | `string` | `reference` or `illustrative, needs clinician approval` |
| `note`               | `string` | What it is used for                                     |

## 10. Synthetic data

`src/data/synthetic.ts` produces `CheckIn[]` with `synthetic: true` on every
record. Two profiles:

| Profile           | Days | Seed     | Decline                                    |
| ----------------- | ---- | -------- | ------------------------------------------ |
| `SARA_PROFILE`    | 94   | 20261114 | starts day 90, reaches the day-94 scenario |
| `CONTROL_PROFILE` | 94   | 777001   | none                                       |

`SARA_DAY_94` pins the exact scenario: HR 98, BP 135/88, sleep 4.5, mood 3.
