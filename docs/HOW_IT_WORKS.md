# How It Works

A plain-language walkthrough of what happens from a check-in to a body-map
colour. The code is in `src/engine/`; every function there is pure (no React, no
DOM, no I/O), so it can be tested and reused.

> Decision support only. The engine says what was observed and what to consider.
> It never diagnoses.

---

## 1. One check-in, end to end

1. **Collect.** The crew member enters today's values (or a sensor adapter
   supplies them). Each value becomes a `Reading` with a source and a quality
   label.
2. **Validate.** Impossible values (e.g. 900 bpm) are rejected before the engine
   sees them. Missing values stay missing; they are never treated as zero.
3. **Classify.** Each value is compared with its normal and watch ranges:
   0 = NORMAL, 1 = WATCH, 2 = ACT.
4. **Compare with the person.** A personal baseline z-score says whether the
   value is unusual _for this person_.
5. **Count persistence.** How many days in a row has it been outside normal?
6. **Combine.** Do several indicators together suggest a pattern?
7. **Escalate.** Should the crew contact the flight surgeon?
8. **Show.** Each body region takes the worst status of its indicators, and the
   banner takes the worst region.
9. **Report.** A plain-text summary is generated for the flight surgeon.

## 2. Threshold classification

```ts
classify(value, normal, watch); // 0 normal, 1 watch, 2 act
```

Ranges are **inclusive** on both ends. `act` is anything outside normal and
watch, so there are no gaps and no overlaps.

### Worked example: heart rate

| Value | Zone   | Why                            |
| ----- | ------ | ------------------------------ |
| 59    | WATCH  | Inside the watch range 50-59   |
| 60    | NORMAL | Lower edge of normal 60-100    |
| 100   | NORMAL | Upper edge of normal           |
| 101   | WATCH  | Inside the watch range 101-110 |
| 111   | ACT    | Outside normal and watch       |

### Worked example: Sara's day 94

| Indicator  | Value    | Normal | Watch          | Result                     |
| ---------- | -------- | ------ | -------------- | -------------------------- |
| Heart rate | 98 bpm   | 60-100 | 50-59, 101-110 | **NORMAL** (inside 60-100) |
| Systolic   | 135 mmHg | 90-129 | 85-89, 130-139 | **WATCH**                  |
| Diastolic  | 88 mmHg  | 60-84  | 55-59, 85-89   | **WATCH**                  |
| Sleep      | 4.5 h    | 7-12   | 5.5-6.99       | **ACT**                    |
| Mood       | 3 /10    | 6-10   | 4-5            | **ACT**                    |

The heart region is **WATCH** because its worst indicator (systolic and
diastolic) is WATCH. The brain region is **ACT** because sleep and mood are ACT.
The overall banner is **ACT**.

> Note: 98 bpm is inside the normal range, so it is NORMAL, not WATCH. It is
> still flagged as _unusual for Sara_ (z = 2.3) and shown as informational.

## 3. Personal baseline (z-score)

```
z = (x - mean) / sd
```

- The mean and standard deviation come from the person's **previous 14
  records**.
- It is computed **only when at least 8 records exist**.
- `|z| > 2` means "unusual for this person".
- A single unusual value **inside normal limits is informational and never
  escalates by itself**. This is what keeps false alarms down.
- For resting-only indicators (heart rate, blood pressure, SpO2, respiratory
  rate), readings marked `duringExercise` are excluded from the baseline.

Example: Sara's usual resting heart rate is about 70 bpm with a small spread.
98 bpm is inside the normal range but about 2.3 standard deviations above her
own mean, so the app notes it as unusual for her without escalating on that
basis alone.

## 4. Persistence

`persistence(history, metric, index)` counts consecutive records ending today
whose value is outside the normal range. A missing value **breaks the run**,
because missing is not zero.

- 1-2 days outside normal: no escalation from persistence alone.
- **3 or more days**: escalate.

## 5. Combination rules

Single numbers mislead. A heart rate of 98 after exercise is healthy; the same
rate at rest with poor sleep and low mood is a warning.

| Rule                      | Condition                                                              | Flag                |
| ------------------------- | ---------------------------------------------------------------------- | ------------------- |
| **Stress**                | Raised resting HR **and** poor sleep **and** low mood on the same day  | `stress`            |
| **Fever persistence**     | Temperature outside normal for **2+ consecutive days**                 | `fever-persistence` |
| **Nutrition / bone risk** | Low intake (calories or water) **and** low exercise **and** poor sleep | `nutrition-bone`    |

"Raised" and "poor" mean outside the normal range (watch or act). Heart rate is
judged **at rest only**: a reading marked `duringExercise` is ignored by the
stress rule.

## 6. Escalation

The crew is advised to contact the flight surgeon when **any** of these is true:

1. Any **ACT-level** value.
2. **3 or more consecutive days** outside normal.
3. Any **combination flag**.

When uncertain, the engine escalates conservatively. When escalating, the
message states that Act-level results require action under **on-board
protocols** while waiting for a delayed reply, because a reply cannot arrive in
less than **2x the one-way delay**:

| Environment               | One-way delay  | Minimum reply |
| ------------------------- | -------------- | ------------- |
| Station                   | near real time | a few minutes |
| Moon base                 | ~1.3 s         | ~2.6 s        |
| Mars / deep-space transit | 3-22 min       | 6-44 min      |

## 7. How the body-map colour is chosen

1. Each indicator gets a status (0/1/2).
2. Each **region** takes the **worst** status of its indicators, and records
   which indicator drove it.
3. The **banner** takes the worst region status.
4. The UI maps 0/1/2 to green/amber/red **plus** an icon **plus** a word
   (NORMAL / WATCH / ACT). Colour is never the only signal.

Because one status value per region drives the map fill, the chart points and
the banner, they always agree.

## 8. How the report is generated

`generateReport()` produces plain text with:

- Header: crew member, mission day, environment, generation time.
- A **SYNTHETIC DEMO DATA** line when the history is synthetic.
- Overall status.
- Escalation decision and message.
- Region summary with the driving indicator.
- Indicator table: value, status, and **data-quality label** (e.g. "Good
  (Bluetooth heart-rate strap)").
- Combination flags.
- Trends (abnormal indicators first, then the largest changes).
- Values unusual for this person (informational).
- Indicators not measured today.
- A note that this is decision support, not a diagnosis or a medical device.

The text is plain: it is never rendered as HTML, so there is no injection
surface.

## 9. What the ML layer adds (Phase 9, not built yet)

The rules above are the source of truth. A model may add information (for
example a short forecast or a combined-risk score) but **never overrides
escalation** unless it is shown to be better on held-out astronauts. The UI will
show which model version produced a score. Until then, everything above is
rules only.

## 10. Where to look in the code

| File                         | Responsibility                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/engine/engine.ts`       | `classify`, `personalBaseline`, `persistence`, `trend`, `evaluateIndicator`, `evaluateRegion`, `overallStatus` |
| `src/engine/combinations.ts` | `stressFlag`, `feverPersistenceFlag`, `nutritionBoneFlag`                                                      |
| `src/engine/escalation.ts`   | `decideEscalation`, `delayNotice`                                                                              |
| `src/engine/report.ts`       | `generateReport`                                                                                               |
| `src/engine/index.ts`        | `evaluateDay`, `evaluateLatest`, `firstDayAtOrAbove`                                                           |
