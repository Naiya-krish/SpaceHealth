# References

Every threshold, explanation and action in this project must trace back to a
source listed here. Where a number is a common Earth reference value used for
illustration, it is marked **illustrative** and must be replaced with
clinician-approved mission limits before any real use.

> **Verification status.** The entries below were compiled from the three
> background papers in `docs/papers/` and from the challenge brief. Bibliographic
> details (volume, page, DOI) have **not** been independently verified against
> the publisher in this repository. Verify each in the primary source before
> citing it in a submission.

---

## 1. NASA Human Research Program and the five hazards

1. **NASA Human Research Program (HRP)** - overview of the five hazards of human
   spaceflight: space radiation, isolation and confinement, distance from Earth,
   altered gravity, hostile closed environments.
   <https://www.nasa.gov/hrp/>
2. **NASA Human Research Roadmap** - specific spaceflight health risks, evidence
   and knowledge gaps.
   <https://humanresearchroadmap.nasa.gov/>
3. **NASA-STD-3001** - NASA Space Flight Human-System Standard, crew health and
   performance and habitability requirements.
   <https://standards.nasa.gov/standard/NASA/NASA-STD-3001>

Used for: the hazard list, the hazard-to-risk mapping, and the framing of
"Earth-independent operations".

## 2. Spaceflight health evidence

4. **Garrett-Bakelman, F.E., et al. (2019).** The NASA Twins Study: a
   multidimensional analysis of a year-long human spaceflight.
   _Science_, 364(6436), eaau8650.
   Used for: multi-system change over a year in space (immune, cardiovascular,
   metabolic, cognitive domains).
5. **Hardy, J.G., Theriot, C.A., Oswald, T., Clement, G. (2025).** Spaceflight
   Standard Measures is a multidisciplinary study that systematically monitors
   risks to astronaut health and performance. _npj Microgravity_. An author
   correction was published in 2026.
   Used for: the domains monitored (cardiovascular, sleep, psychological, bone,
   biochemistry) and the small sample size argument (52 crewmembers described in
   2025).
6. **NASA Artemis II Spaceflight Standard Measures** and the HRP data
   methodology challenge. <https://hrpdatachallenge.org/>
   Used for: the plan to inspect released challenge data for format, size and
   access terms before modeling.

## 3. Sensor and device standards

7. **Bluetooth SIG, Heart Rate Profile and Heart Rate Service specifications.**
   <https://www.bluetooth.com/specifications/specs/heart-rate-profile-1-0/>
   Used for: the optional Web Bluetooth heart-rate adapter (Phase 3).
8. **Web Bluetooth API** (W3C Community Group draft) - Chromium-based browsers
   over HTTPS only.
   <https://webbluetoothcg.github.io/web-bluetooth/>
   Used for: feature detection and graceful fallback.

## 4. Threshold sources (illustrative Earth references)

The threshold table in `src/content/thresholds.json` (Phase 1) uses common adult
Earth reference ranges. They are **illustrative** and carry
`reviewStatus: "illustrative, needs clinician approval"`.

| Indicator       | Illustrative reference | Basis                                            |
| --------------- | ---------------------- | ------------------------------------------------ |
| Heart rate      | 60-100 bpm resting     | Common adult resting reference                   |
| Systolic BP     | 90-129 mmHg            | Common adult reference                           |
| Fasting glucose | 70-99 mg/dL            | Common adult fasting reference                   |
| Temperature     | 36.1-37.2 C            | Common adult oral reference                      |
| Sleep           | >= 7 h                 | Common adult recommendation                      |
| Mood            | 1-10 self-rating       | Project-defined scale, not a clinical instrument |
| Exercise        | >= 60 min/day          | Project-defined target, not a clinical guideline |

These are **not** medical advice. Spaceflight shifts several normal values
(fluid shifts, cardiovascular deconditioning), so population ranges are a
starting point only; personal baselines are preferred.

## 5. Approximate figures that must be verified

| Figure                    | Value used                                                    | Status                                            |
| ------------------------- | ------------------------------------------------------------- | ------------------------------------------------- |
| Bone density loss         | ~1% per month at weight-bearing sites without countermeasures | Approximate; verify in primary literature         |
| One-way comms delay, Moon | ~1.3 s                                                        | Approximate (speed of light, Earth-Moon distance) |
| One-way comms delay, Mars | ~3-22 min                                                     | Approximate; depends on planetary positions       |
| ISS orbit altitude        | ~400 km                                                       | Approximate                                       |
| Lunar gravity             | ~1/6 g                                                        | Approximate                                       |
| Mars gravity              | ~3/8 g                                                        | Approximate                                       |

## 6. Software documentation consulted

React, Vite, TypeScript, Zustand, vite-plugin-pwa, Vitest, FastAPI, Pydantic,
SQLite, scikit-learn, statsmodels, ruptures, SHAP, ONNX. Versions are pinned in
`package.json` and `backend/requirements.txt`; licenses are listed in
`THIRD_PARTY_NOTICES.md`.

---

## How to add a reference

1. Add the entry here with a stable link.
2. Reference its id from the `source` field of the relevant content file.
3. If the number is approximate or unverified, say so in the entry.
