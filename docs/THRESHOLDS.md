# Thresholds

Every threshold in the app lives in `src/content/thresholds.json`. Nothing is
hardcoded in a component or in the engine.

> **Review status: `illustrative, needs clinician approval`.**
> These are common adult **Earth** reference ranges used for demonstration.
> They are **not medical advice**. Spaceflight shifts several normal values
> (fluid shifts, cardiovascular deconditioning, altered sleep), so population
> ranges are a starting point only. Before any real use, every row must be
> replaced with a clinician-approved, mission-specific limit and the
> `reviewStatus` updated.

## How classification works

For each indicator the engine compares a value with three zones:

| Zone           | Meaning                                                         | Crew response                          |
| -------------- | --------------------------------------------------------------- | -------------------------------------- |
| **NORMAL** (0) | Inside the expected range                                       | Continue routine                       |
| **WATCH** (1)  | Slightly out of range, or worsening over several days           | Take preventive action and monitor     |
| **ACT** (2)    | Far outside the range, a sudden change, or a persistent problem | Act now and contact the flight surgeon |

Ranges are **inclusive** on both ends. `act` is defined as "anything outside
normal and watch", so there are no gaps and no overlaps. The content loader
rejects a file where a watch range overlaps the normal range or another watch
range.

## Core indicators

| Indicator        | Key     | Unit  | Normal    | Watch                  | Act               | Resting only |
| ---------------- | ------- | ----- | --------- | ---------------------- | ----------------- | ------------ |
| Heart rate       | `hr`    | bpm   | 60-100    | 50-59 or 101-110       | < 50 or > 110     | yes          |
| Systolic BP      | `sys`   | mmHg  | 90-129    | 85-89 or 130-139       | < 85 or > 139     | yes          |
| Fasting glucose  | `glu`   | mg/dL | 70-99     | 60-69 or 100-125       | < 60 or > 125     | no           |
| Body temperature | `temp`  | C     | 36.1-37.2 | 35.5-36.0 or 37.3-37.9 | < 35.5 or >= 38.0 | no           |
| Sleep            | `sleep` | h     | 7-12      | 5.5-6.99               | < 5.5             | no           |
| Mood             | `mood`  | /10   | 6-10      | 4-5                    | <= 3              | no           |
| Exercise         | `ex`    | min   | 60-300    | 30-59                  | < 30              | no           |

## Optional indicators

| Indicator        | Key      | Unit        | Normal    | Watch          | Act          | Resting only |
| ---------------- | -------- | ----------- | --------- | -------------- | ------------ | ------------ |
| Diastolic BP     | `dia`    | mmHg        | 60-84     | 55-59 or 85-89 | < 55 or > 89 | yes          |
| SpO2             | `spo2`   | %           | 95-100    | 90-94          | < 90         | yes          |
| Respiratory rate | `rr`     | breaths/min | 12-20     | 10-11 or 21-24 | < 10 or > 24 | yes          |
| Cabin CO2        | `co2`    | ppm         | 0-1000    | 1001-5000      | > 5000       | no           |
| Water intake     | `water`  | L           | 2-5       | 1-1.99         | < 1          | no           |
| Calorie intake   | `kcal`   | kcal        | 2000-3500 | 1500-1999      | < 1500       | no           |
| Vision self-test | `vision` | score       | 8-10      | 6-7            | < 6          | no           |
| Cognitive test   | `cog`    | score       | 8-10      | 6-7            | < 6          | no           |
| Social contact   | `social` | min         | 30-600    | 10-29          | < 10         | no           |

## Plausible ranges (rejected before the engine)

A value outside its plausible range is physically impossible or a transcription
error. The quality layer (Phase 3) rejects it; it never reaches the engine and
never causes an alarm.

| Key      | Plausible range | Example rejected |
| -------- | --------------- | ---------------- |
| `hr`     | 20-250 bpm      | 900 bpm          |
| `sys`    | 50-260 mmHg     | 0                |
| `dia`    | 30-160 mmHg     | 300              |
| `glu`    | 20-600 mg/dL    | 2000             |
| `temp`   | 30-43 C         | 50               |
| `sleep`  | 0-24 h          | 30               |
| `mood`   | 1-10            | 0                |
| `ex`     | 0-600 min       | 1000             |
| `spo2`   | 50-100 %        | 120              |
| `rr`     | 4-60            | 0                |
| `co2`    | 0-20000 ppm     | 100000           |
| `water`  | 0-10 L          | 50               |
| `kcal`   | 0-8000          | 20000            |
| `vision` | 0-10            | 11               |
| `cog`    | 0-10            | 11               |
| `social` | 0-1440 min      | 2000             |

## Sources and review status

| Source id                | What it covers                                                           | Review status                          |
| ------------------------ | ------------------------------------------------------------------------ | -------------------------------------- |
| `src-illustrative-earth` | Heart rate, BP, glucose, temperature, sleep, SpO2, respiratory rate, CO2 | illustrative, needs clinician approval |
| `src-project-scale`      | Mood, exercise, water, calories, vision, cognitive, social               | illustrative, needs clinician approval |

The full reference list is in `docs/references.md`. The machine-readable source
records are in `src/content/sources.json`.

## Notes on specific choices

- **Sleep upper bound (12 h).** The brief only defines the lower bound
  (`>= 7` normal, `5.5 to < 7` watch, `< 5.5` act). A 12 h upper bound is added
  so the normal range is a closed interval; it is not a clinical claim.
- **Exercise upper bound (300 min).** Same reason: the brief defines
  `>= 60` normal and `30-59` watch. 300 min is a project-defined ceiling.
- **Mood and exercise are project-defined scales**, not validated clinical
  instruments. They are labeled `src-project-scale`.
- **Temperature act boundary is `>= 38.0`**, matching the brief ("act < 35.5 or
  > = 38.0"). 37.9 is the top of the watch range.
- **Resting-only indicators** (heart rate, blood pressure, SpO2, respiratory
  rate) are excluded from personal baselines when the reading is marked as taken
  during exercise (context gating, Phase 2/3).

## How to change a threshold

1. Edit `src/content/thresholds.json`.
2. Update the table in this file.
3. Add or update the source in `src/content/sources.json` and
   `docs/references.md`.
4. Run `npm test`; the content tests check that every threshold has a known
   source and a review status, and that watch ranges do not overlap.
5. Record the change in `CHANGELOG.md`.
