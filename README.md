# Astronaut Health Monitor

![License: MIT](https://img.shields.io/badge/license-MIT-blue)

**An offline-first self-health check for astronauts on long-duration missions.**
Collect health indicators in a two-minute daily check-in, see status on a body scanner, and get plain-language guidance on what to do next, including when to contact the flight surgeon.

**Live demo:** https://space-health-3xzq.vercel.app

> **Demonstration and decision support only. Not a medical device.**
> All data shown is synthetic. Thresholds are illustrative Earth references, have not been approved by clinicians and have not been tested with astronauts. See [DISCLAIMER.md](DISCLAIMER.md).
> Built for the NASA Space Apps Challenge 2026. Not endorsed by or affiliated with NASA or CSA.

![Dashboard](docs\images\screenshots\Dashboard-complete.png)

---

## The problem

On missions to the Moon and Mars, astronauts will be far from Earth. Messages take time to arrive, supplies are limited, and there is no quick way home. NASA groups the dangers of spaceflight into five hazards (radiation, isolation and confinement, distance from Earth, gravity changes, and hostile or closed environments) that can feed off one another. That makes astronauts their own first line of care, and not everyone is trained to read health measurements. They need a tool that is simple, visual, explainable and works with no network.

## What it does

The app does three jobs.

1. **Collect.** A short daily check-in records heart rate, blood pressure, blood oxygen, temperature, fasting glucose, sleep, mood and exercise. Anything left blank is treated as not measured, never as zero.
2. **Show.** A status headline, indicator cards, a trend chart and a hologram body scanner show what is normal, what to watch and what needs action.
3. **Guide.** Each finding comes with plain-language explanations, one to three suggested actions, and a clear rule for when to contact the flight surgeon.

## Key features

- **Daily check-in** with range validation and an optional note for the flight surgeon.
- **Transparent rules engine.** Every value is classified as Normal, Watch or Act. The engine also compares it with the person's own baseline, counts consecutive days out of range, checks combinations of indicators and decides whether to escalate. Every alert shows its value, comparison and reason.
- **Hologram body scanner.** A scan sweeps the body, regions lock on as it passes, and each region shows its status and value. Regions without data stay grey. The scan is presentation only; the numbers always come from the engine.
- **Dashboard at a glance.** A one-sentence headline ("Am I OK?"), indicator cards with a 14-day strip and a plain-words comparison with your usual value, optional vital chips, a status donut, a trend chart with a data table, guidance and today's actions.
- **Region detail.** For each body region: what it is, how to measure it, why it matters in space, the linked hazards, recommended actions and the escalation message.
- **Flight surgeon report.** A short text summary with values, trends, flags and data-quality labels, queued with a communication-delay notice for the selected environment.
- **Environment selector** (for example deep-space transit, space station, surface rover) that sets the communication-delay information.
- **Guide page** explaining what Normal, Watch and Act mean and how to take each measurement.
- **Offline-first.** Installable progressive web app, bundled fonts, no external services. Data stays on the device, with export and import in Settings.
- **Accessible by design.** Status is always shown as colour, icon and word together. Light and dark themes, a motion toggle, keyboard navigation and reduced-motion support.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run build
```

Requires Node 20.19 or newer.

Other scripts: `npm run lint`, `npm run typecheck`, `npm run format`, `npm run preview`.

### Try the demo scenario

1. Open the app. The Dashboard opens on **Sara, mission day 94** (synthetic data).
2. Read the headline: sleep and mood are in the red zone and the app advises contacting the flight surgeon.
3. Press **Open body scanner** (or **Begin daily scan**) and watch the scan. Brain shows Act, Heart shows Watch, and regions without data stay grey.
4. Open **Check-in** and try Sara's values: heart rate 98, systolic 135, sleep 4.5, mood 3. Save and scan.
5. Open **Report** to see the flight surgeon summary and the delay notice.

### Check that it works offline

```bash
npm run build
npm run preview
```

Open the preview address once, turn off your network, then reload. The app, the scan and the body image should still load, because the service worker only runs in the production build.

## How it works

For each reading the engine:

1. validates the value against a plausible range;
2. classifies it as **Normal**, **Watch** or **Act** using thresholds stored in `src/content/thresholds.json`;
3. compares it with the person's own baseline (a standardized score over their recent records, used only when enough records exist). A single unusual value inside the normal range is shown for information and does not escalate by itself;
4. counts how many days in a row the value has been out of range;
5. checks combinations, for example a raised heart rate together with poor sleep and low mood;
6. recommends contacting the flight surgeon on any Act result, on a persistent problem, or on a combination flag.

Rules are the source of truth. No machine-learning model is used, because the challenge resources provide no dataset and astronaut datasets are very small. Every threshold, explanation and action lives in a JSON file with a source and a review status. See [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) and [docs/THRESHOLDS.md](docs/THRESHOLDS.md).

## Tech stack

| Layer           | Technology                                        | Why                                                  |
| --------------- | ------------------------------------------------- | ---------------------------------------------------- |
| Language        | TypeScript (strict)                               | Types catch mistakes in thresholds and units         |
| UI              | React 19                                          | One shared state drives many views                   |
| Build           | Vite                                              | Fast development and a simple production build       |
| State           | Zustand                                           | Small, with persistence on the device                |
| Offline         | vite-plugin-pwa (service worker and manifest)     | Installable and works with no network                |
| Styling         | CSS variables (design tokens), bundled Inter and Space Grotesk fonts | Dark and light themes, no external fonts |
| Decision logic  | Pure TypeScript functions with JSON configuration | Testable and explainable                             |
| Tests and lint  | Vitest, Testing Library, ESLint, Prettier         | The rules engine is tested at every boundary         |
| Ground side     | Optional service in `backend/` (surgeon dashboard and delay demo) | The crew app never needs it         |

## Project structure

```
src/
  components/   Dashboard, body scanner, check-in, guide, report, settings
  engine/       classification, baselines, combinations, escalation, report
  content/      thresholds, explanations, actions, regions, environments, sources (JSON)
  config/       body hotspot positions
  store/        state, safe storage, export and import
  data/         synthetic demo data generator
  styles/       design tokens, themes, layout, motion
  tests/        engine, content, store, scan, UI logic
backend/        optional ground-side service
docs/           design notes, thresholds, references, decision records
public/         hologram image and bundled fonts
```

## How it meets the challenge

| Challenge expectation | Where to see it |
| --- | --- |
| Visual, easy to understand | Status headline, indicator cards, body scanner, plain-language text |
| Collect indicators | Daily check-in with eight indicators |
| Evaluate and act | Normal, Watch and Act levels with reasons, suggested actions and escalation |
| Guidance without assuming medical knowledge | Guide page and the "what, how, why" panel for each region |
| Works when Earth is far away | Offline-first design and the communication-delay notice |
| Honest about limits | Disclaimer, synthetic-data label and illustrative-threshold label on every screen |

Every indicator is traced to a NASA-listed risk in [docs/TRACEABILITY.md](docs/TRACEABILITY.md).

## Safety, privacy and limitations

- This is decision support, not a diagnosis and not a medical device.
- All data is synthetic and labelled as such. No real personal health data is used or stored in this repository.
- Thresholds are illustrative Earth reference values and need clinician approval before any real use. The official challenge resources do not provide reference ranges or a dataset.
- The tool has not been tested with astronauts or analog-mission crews, and sensor accuracy in microgravity is not established.
- Environment-specific emphasis (for example per-destination body effects) is a design proposal and is marked as needing review.
- Health data stays on the device by default. See [PRIVACY.md](PRIVACY.md).

## Sources

- NASA Human Research Program, [5 Hazards of Human Spaceflight](https://www.nasa.gov/hrp/hazards/)
- NASA Human Research Program, [Risks of Human Spaceflight](https://www.nasa.gov/hrp/risks/)
- NASA Human Research Program, [Ongoing HRP Research](https://www.nasa.gov/hrp/ongoing-hrp-research/)
- Canadian Space Agency, [Monitoring Radiation for Astronaut Health](https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-02-26-monitoring-radiation-astronaut-health.asp)
- Canadian Space Agency, [Why Do We Conduct Science Experiments in Space?](https://www.asc-csa.gc.ca/eng/iss/science/why-do-we-conduct-science-experiments-in-space.asp)

The app never loads these pages at run time, so offline use is unaffected. More in [docs/references.md](docs/references.md).

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md) | How a check-in becomes a status |
| [docs/THRESHOLDS.md](docs/THRESHOLDS.md) | Every threshold with its source and review status |
| [docs/TRACEABILITY.md](docs/TRACEABILITY.md) | App features mapped to NASA and CSA sources |
| [docs/SCIENCE_BACKGROUND.md](docs/SCIENCE_BACKGROUND.md) | Hazards, risks and indicators |
| [docs/DATA_CARD.md](docs/DATA_CARD.md) and [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) | Synthetic data and every field |
| [docs/TESTING.md](docs/TESTING.md) | How the tests are organized |
| [docs/UI_DESIGN.md](docs/UI_DESIGN.md) | Design tokens, components and motion rules |
| [docs/adr/](docs/adr/) | Architecture decision records |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each phase |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to run checks and contribute |

## License

MIT. See [LICENSE](LICENSE). Third-party fonts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
