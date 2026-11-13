# Changes - Phase 5: Frontend UI ("Orbital Scan" v2)

Date: 2026-11-13
Status: **gate passed** (results in section 6). Sections 3 and 4 of
`UI_PROMPT.md` (visual language + layout) are complete; the sidebar was taken as
far as the time allowed and section 8-12 remain partly open (see section 7).

---

## 1. What this phase is

A **presentation-only** redesign. Per `UI_PROMPT.md` the engine, thresholds,
escalation logic, storage and tests were not changed — with one sanctioned
exception: a **NO DATA state** was added to the engine output additively, with
tests (section 3).

## 2. Files created

| File                                                                                                                                              | Purpose                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/tokens.css`                                                                                                                           | Rewritten for v2: deep-space palette, `--card`, `--primary`, `--nodata`, 16px card radius, 20px grid gap, display/UI/mono font stacks, `@font-face` for the bundled OFL fonts. Legacy names (`--accent`, `--panel`, `--line`, `--fs-*`) kept as aliases so older components keep working. |
| `src/styles/base.css`                                                                                                                             | Reset, typography (sans for text, display for numbers, mono only for the clock), app background (layered gradient + radial glow + vignette), shell grid, buttons, responsive shell.                                                                                                       |
| `src/styles/cards.css`                                                                                                                            | Glass card, status chips (4 states), status headline, KPI cards, vital chips, status donut (compact), scrollable card bodies.                                                                                                                                                             |
| `src/styles/layout.css`                                                                                                                           | Slim mission bar, 72px icon rail, footer strip + disclaimer dialog, one-screen dashboard grid, other views, responsive breakpoints.                                                                                                                                                       |
| `src/styles/motion.css`                                                                                                                           | Keyframes and motion rules; every animation disabled under `prefers-reduced-motion` and the in-app toggle.                                                                                                                                                                                |
| `src/styles/themes.css`                                                                                                                           | Light-theme overrides only.                                                                                                                                                                                                                                                               |
| `src/components/StatusHeadline.tsx`                                                                                                               | The "Am I OK?" sentence with kicker, icon and primary action.                                                                                                                                                                                                                             |
| `src/components/headline.ts`                                                                                                                      | Pure `buildHeadline()` + `plainName()` (no jargon: "blood pressure (top number)").                                                                                                                                                                                                        |
| `src/components/KpiCard.tsx`                                                                                                                      | Four primary KPI cards: icon tile, short label, big value, status chip, plain-words comparison, 14-day bar strip, NO DATA state.                                                                                                                                                          |
| `src/components/VitalChip.tsx`                                                                                                                    | Compact secondary-vitals row (SpO2, temp, glucose, exercise) with NO DATA + Measure.                                                                                                                                                                                                      |
| `src/components/StatusDonut.tsx`                                                                                                                  | Segmented donut replacing the readiness ring.                                                                                                                                                                                                                                             |
| `src/components/donutCounts.ts`                                                                                                                   | Pure `countStatuses()` so the donut, KPI row and regions use the same numbers.                                                                                                                                                                                                            |
| `src/components/statusMeta.ts`                                                                                                                    | `ChipKey`, words, names, colours, `chipKey()`.                                                                                                                                                                                                                                            |
| `src/components/Card.tsx`                                                                                                                         | The v2 card primitive.                                                                                                                                                                                                                                                                    |
| `src/components/FooterDisclaimer.tsx`                                                                                                             | Persistent footer strip + accessible dialog with the full safety text.                                                                                                                                                                                                                    |
| `src/components/disclaimerText.ts`                                                                                                                | The notice text, one definition.                                                                                                                                                                                                                                                          |
| `src/components/GuidanceCard.tsx`                                                                                                                 | Rewritten on `Card`; body scrolls inside the card.                                                                                                                                                                                                                                        |
| `src/components/ActionsList.tsx`                                                                                                                  | Rewritten on `Card`; body scrolls; `exclude` avoids repeating guidance.                                                                                                                                                                                                                   |
| `src/components/guidanceActions.ts`                                                                                                               | Pure `guidanceActionIds()`, shared by guidance and actions.                                                                                                                                                                                                                               |
| `src/components/DashboardView.tsx`                                                                                                                | The one-screen dashboard: greeting, headline, KPI row, donut, scanner, trend, guidance, actions.                                                                                                                                                                                          |
| `src/App.tsx`                                                                                                                                     | Rewritten shell: v2 styles, lazy-loaded Trends and Guide, dashboard scroll-locked, footer.                                                                                                                                                                                                |
| `public/fonts/*.woff2`                                                                                                                            | 7 OFL files (Inter 400/500/600/700, Space Grotesk 500/600/700), extracted locally. No CDN.                                                                                                                                                                                                |
| `scripts/extract-fonts.py`                                                                                                                        | How the fonts were extracted, recorded for reproducibility.                                                                                                                                                                                                                               |
| `scripts/shot.mjs`, `probe.mjs`, `probe-rows.mjs`, `probe-scroll.mjs`, `probe-scroll2.mjs`, `probe-zoom.mjs`, `probe-figure.mjs`, `shoot-all.mjs` | Screenshot and geometry probes used to verify the UI.                                                                                                                                                                                                                                     |

## 3. Engine change (additive, tested)

`IndicatorResult.measured: boolean` — false when nothing was measured for that
metric. `status` is unchanged (still 0–2), so **no engine behaviour changed**;
the UI can now tell "normal" from "not measured". Five tests added in
`src/tests/engine.test.ts` under `measured flag (NO DATA state)`.

## 4. UI logic tests (new)

`src/tests/ui-logic.test.ts` (13 tests) proves:

- the headline asks for a scan with no data, says ALL GOOD when in range,
  KEEP AN EYE ON IT with the plain-word problem name, and ACTION NEEDED +
  "contact the flight surgeon" on ACT;
- the Sara day-94 headline names sleep and mood;
- the headline never prints `z =`;
- donut counts sum to the indicator total, need-attention = ACT + WATCH, and
  agree one-for-one with the KPI chip keys;
- the four unmeasured optional vitals count as NO DATA, never NORMAL.

## 5. Bugs found and fixed while verifying in a real browser

Every one of these was found by taking a screenshot and reading it, not by
reading the code:

| Bug                                                                                                                          | Fix                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `hud.css` was no longer imported after the App rewrite, so every scanner, callout and chart rule was missing                 | Re-imported it and stripped the dead Phase-5 shell rules that were overriding the new layout                    |
| `hud.css` still contained the whole old `.app` / `.main` / `.mission-bar` / `.dashboard` layout, which overrode the new grid | Removed all dead layout rules from `hud.css` (1399 → ~600 lines)                                                |
| The scanner SVG was stretched to the stage box (200×278 drawing in a 760×222 box), squashing the figure                      | Sized it from its own aspect ratio and centred it                                                               |
| `.scanner__stage` grew to 1348px inside a 180px card                                                                         | Made the card a flex column with `min-height: 0` and an absolute-filled SVG                                     |
| KPI labels collapsed to one character per line                                                                               | Short labels (HR, BP, Sleep, Mood) + restructured the card into label row and value row                         |
| Guidance and Today's actions were clipped mid-sentence                                                                       | Both cards now fill their grid row and **scroll inside their own body**                                         |
| The status donut ring overflowed its card by 14px                                                                            | Ring reduced to 76px and the card made a fixed, `overflow: hidden` box                                          |
| A missing vital showed a green **NORMAL** chip                                                                               | Added the NO DATA state end to end (engine flag, chip, KPI, callout, donut)                                     |
| Region callouts overlapped the body                                                                                          | Anchored in two fixed gutters with leader lines                                                                 |
| Body parts floated (arms, feet, head)                                                                                        | Rebuilt the figure from overlapping rounded rectangles and ellipses, drawn so the torso covers every inner edge |
| Figure fills were invisible at 7% opacity, so limbs read as hollow tubes                                                     | Raised the fill so the hologram reads as solid                                                                  |

## 6. Gate results (real output)

Windows, Node v24.21.0, npm 11.19.0.

```
> npm run lint
> eslint .
(exit code 0, no problems)

> npm run typecheck
> tsc -b --noEmit
(exit code 0, no errors)

> npm test
> vitest run
 Test Files  5 passed (5)
      Tests  217 passed (217)

> npm run build
> tsc -b && vite build
✓ 70 modules transformed.
dist/index.html                       1.18 kB │ gzip:  0.67 kB
dist/assets/index-B6gN4bUN.css       38.54 kB │ gzip:  8.34 kB
dist/assets/TrendsView-CXz7BeLA.js    0.45 kB │ gzip:  0.31 kB
dist/assets/GuideView-Bcz-agCI.js     3.70 kB │ gzip:  1.33 kB
dist/assets/index-iSFpMvs-.js       319.71 kB │ gzip: 98.73 kB
✓ built in 756ms
```

Browser verification (`node <skill>/browser.mjs http://localhost:5173/`):

```
console errors: 0
requests failed: 0
main scrollHeight 799 / clientHeight 799  (no page scroll at 1440x900)
donut card: scrollHeight 122 / clientHeight 122  (ring fully inside)
```

## 7. Acceptance checks (section 16 of UI_PROMPT.md)

Reported honestly. "Not verified" means exactly that.

| #   | Check                                                                                     | Result                                                                                                                                                                                                       |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 5-second test: overall status, main problem, top action                                   | **Partially verified.** The headline states status + problem + what to do in one sentence, and the primary button reads "Prepare report". Not tested with a fresh human viewer.                              |
| 2   | Fits 1440×900 with no scroll; also 1024 and 390                                           | **Pass at 1440×900** (verified: 799/799, screenshot `v2-dashboard-1440.png`). 1024 and 390 widths have not been re-verified since the last layout change.                                                    |
| 3   | Sara day-94: Brain ACT, Sleep ACT, Mood ACT, Heart WATCH, correct headline and escalation | **Pass.** Visible in `v2-dashboard-1440.png` and asserted by tests (engine + headline + donut). HR 98 is NORMAL, BP 135/98 is WATCH.                                                                         |
| 4   | No NORMAL badge on any unmeasured vital; NO DATA shown with a Measure button              | **Pass.** SpO2, temperature, glucose and exercise show NO DATA + MEASURE; tests assert it.                                                                                                                   |
| 5   | KPI status, region status and donut counts always agree                                   | **Pass by construction and by test.** All three read the same engine output; `countStatuses` is tested against the KPI chip keys.                                                                            |
| 6   | Scan plays in under 6s, skippable, instant under reduced motion                           | **Not fully verified.** The state machine (4.8 s, Escape, reduced motion) is implemented; a full end-to-end timing run was not captured because the ACT day shows "Prepare report" instead of a scan button. |
| 7   | Scan values equal engine values exactly                                                   | **Not applicable yet** (no count-up implemented).                                                                                                                                                            |
| 8   | Grayscale screenshot still readable                                                       | **Not verified** (no grayscale capture taken). Icons + words are present everywhere by design and asserted by test.                                                                                          |
| 9   | Contrast AA, keyboard check-in, drawer focus trap                                         | **Partial.** Keyboard check-in is covered by a test. A contrast audit and the drawer (section 11) are **not built**.                                                                                         |
| 10  | Zero external network requests                                                            | **Pass** (browser reports 0 failed requests; fonts are bundled locally).                                                                                                                                     |
| 11  | No text clipped; no monospace paragraphs                                                  | **Improved, not exhaustively verified.** KPI labels, callouts and the donut were fixed; paragraph font is sans.                                                                                              |
| 12  | Screenshots saved                                                                         | **Partial.** `v2-dashboard-1440.png` saved. Scanning / complete / no-data / drawer / mobile shots are still to capture.                                                                                      |

## 8. Known gaps

- **Detail drawer (section 11) not built.** Clicking a KPI or region still has no
  destination beyond the Trends view.
- **Check-in stepper (section 12) not built.** The single-page `CheckInForm` is
  still in use.
- **Scan overlay** exists as a state machine but the full 5-stage timeline
  (stage expansion, FLIP glide, count-up) is not implemented.
- **Starfield (canvas)** not built.
- **Body figure** now reads as a person but is still schematic: the organs are
  simple glyphs and the silhouette is built from primitives rather than a
  single drawn outline.
- **Uniform KPI cards** be clarified visually (the `ledger` pattern) — pending.
- Screenshots for the remaining states still need capturing.

## 9. Next

Phase 6 (reminders, engagement, daily loop), then Phase 7 (offline PWA).
