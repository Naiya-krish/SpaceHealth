# UI Design — "Orbital Scan" v2

Visual specification for the crew-side app. Implements sections 3 and 4 of
`UI_PROMPT.md`; it overrides the visual parts of Phase 5.

> Decision support only. Not a medical device. Thresholds are illustrative Earth
> references and have not been tested with astronauts.

---

## 1. Design principles

1. **5-second rule.** Within five seconds a viewer can answer _Am I OK? What is
   wrong? What do I do?_ The status headline answers all three in one sentence.
2. **One idea per card.** Big number, short label, one status chip, at most two
   lines of text.
3. **Progressive disclosure.** Summary on the dashboard; detail belongs in the
   drawer (not yet built).
4. **Calm by default.** Alarm red appears only for a real ACT result.
5. **Wow without confusion.** The scan effect is the moment of delight; the rest
   of the UI stays quiet.
6. **Honest state.** A reading that was not taken is **NO DATA**, never green.

## 2. Tokens

All colours, spacing and type come from `src/styles/tokens.css`. Nothing is
hardcoded in a component.

| Token           | Value                   | Use                     |
| --------------- | ----------------------- | ----------------------- |
| `--bg-0`        | `#02040a`               | Page base               |
| `--bg-1`        | `#070d1a`               | Gradient top            |
| `--card`        | `rgba(14,24,42,.72)`    | Glass card              |
| `--card-border` | `rgba(120,180,255,.14)` | 1px card border         |
| `--text`        | `#eaf2ff`               | Primary text            |
| `--text-dim`    | `#93a4bd`               | Secondary text          |
| `--text-faint`  | `#5f7088`               | Tertiary text           |
| `--primary`     | `#38d6ff`               | Cyan accent, focus ring |
| `--primary-2`   | `#3b82f6`               | Gradient partner        |
| `--ok`          | `#34e5a0`               | NORMAL                  |
| `--watch`       | `#ffb84d`               | WATCH                   |
| `--act`         | `#ff5470`               | ACT                     |
| `--nodata`      | `#6b7a90`               | NO DATA                 |
| `--radius-card` | `16px`                  | Card corners            |
| `--radius-chip` | `999px`                 | Status pills            |
| `--gap`         | `20px`                  | Grid spacing            |
| `--pad-card`    | `20px`                  | Card padding            |

**Type**

- UI text: `Inter` (bundled OFL), fallback `system-ui`.
- Numbers and headings: `Space Grotesk` (bundled OFL), tabular numerals.
- Monospace: `ui-monospace` — **only** the MET clock and tiny machine tags.
- Body 15px minimum; labels 12px uppercase, letter-spacing .06em; KPI numbers
  44–56px (clamped down on narrow cards); headline 28–36px.

**Status semantics — never colour alone**

| State   | Colour | Icon          | Word      |
| ------- | ------ | ------------- | --------- |
| Normal  | green  | check-circle  | `NORMAL`  |
| Watch   | amber  | triangle      | `WATCH`   |
| Act     | red    | octagon       | `ACT`     |
| No data | grey   | dashed circle | `NO DATA` |

A colour-blind-safe palette (blue / orange / magenta) is available in Settings;
icons and words never change.

## 3. Layout

### Desktop, 1440 × 900 — one screen, no scrolling

```
┌──────────────────────────────────────────────────────────────┐
│ MISSION BAR  helmet · day · MET · environment · delay ·      │
│              OFFLINE READY · SYNTHETIC · theme · motion · ⚙  │
├────┬─────────────────────────────────────────────────────────┤
│ R  │ greeting                    [ STATUS HEADLINE ]          │
│ A  ├───────────────────────────────────────┬─────────────────┤
│ I  │ KPI  KPI  KPI  KPI                   │  STATUS DONUT   │
│ L  │ [secondary vital chips]               │                 │
│ 72 ├────────────────────────┬──────────────┴─────────────────┤
│    │  BODY SCANNER          │  TREND CHART                   │
│    │  (hero)                ├────────────────────────────────┤
│    │                        │  GUIDANCE  |  TODAY'S ACTIONS  │
├────┴────────────────────────┴────────────────────────────────┤
│ FOOTER  Decision support only… (i)                           │
└──────────────────────────────────────────────────────────────┘
```

- Left rail: 72px, icons with visible labels, `aria-current="page"`.
- Row 2 shares height between the KPI column and the donut card.
- Row 3 gives the scanner the left ~64% and the right column the rest.
- The right column's Trend card is a fixed 150px; Guidance and Today's actions
  fill the remainder and **scroll inside their own bodies**, so the page never
  scrolls and no sentence is cut off.

### Tablet (≤1199px) and mobile (≤767px)

- Tablet: one column — head, KPIs, scanner, right column, donut.
- Mobile: status headline first, then the scanner, KPIs as a horizontal swipe
  row, and the rail becomes a bottom tab bar.

## 4. Components

| Component                         | Responsibility                                                             |
| --------------------------------- | -------------------------------------------------------------------------- |
| `MissionBar`                      | Slim bar: logo, mission day, MET clock, environment, delay, chips, toggles |
| `NavRail`                         | Eight sections; bottom tab bar on mobile                                   |
| `StatusHeadline`                  | One plain-words sentence + kicker + primary action                         |
| `KpiCard`                         | Icon, short label, value, chip, comparison, 14-day bars, NO DATA state     |
| `VitalChip`                       | Compact secondary vitals with NO DATA + Measure                            |
| `StatusDonut`                     | ACT / WATCH / NORMAL / NO DATA counts, "need attention" centre             |
| `BodyScanner`                     | Five focusable region buttons, gutters, leader lines, radar, platform      |
| `ScanOverlay` + `useScanSequence` | The scan state machine (idle → scanning → complete)                        |
| `TrendChart`                      | Area line, normal band, trend arrow, text summary, data-table toggle       |
| `GuidanceCard`                    | Top actions with a "Why this?" disclosure                                  |
| `ActionsList`                     | Today's actions with completion checkboxes                                 |
| `ReportCard`                      | Report text, copy, queue send, delay notice                                |
| `CheckInForm`                     | Daily check-in with range validation                                       |
| `FooterDisclaimer`                | Persistent safety strip + full-text dialog                                 |
| `SettingsPanel`                   | Crew name, environment, theme, palette, text size, motion, storage         |

## 5. Motion

| Effect           | Duration             | Disabled by    |
| ---------------- | -------------------- | -------------- |
| Radar sweep      | 14s linear, infinite | reduced motion |
| ECG scroll       | 4s linear, infinite  | reduced motion |
| MET clock blink  | 1s steps             | reduced motion |
| Card body scroll | native               | —              |

- `prefers-reduced-motion: reduce` and the in-app toggle both stop every loop.
- Only `transform` and `opacity` animate.
- At most two continuously moving elements are on screen at once.

## 6. Accessibility

- Status is colour **+ icon + word** in every chip, KPI, callout and legend.
- Every region is a focusable button with an accessible name that includes its
  status and key value, e.g. _"Brain, Act, sleep 4.5 hours"_.
- 48px minimum touch targets on controls; the rail items are 56px wide.
- Visible focus ring in `--primary` on every interactive element.
- Live region announces scan results and status changes.
- Text size 100 / 125 / 150 % scales every font size.
- Charts carry a text summary and a data-table toggle.

## 7. Screenshots

| File                                            | State                       |
| ----------------------------------------------- | --------------------------- |
| `docs/images/screenshots/v2-dashboard-1440.png` | Dashboard, Sara day 94, ACT |
| `docs/images/screenshots/v2-figure-zoom.png`    | Body scanner at 2× zoom     |

Still to capture: scanning, complete, Watch-only, no-data-only, drawer, mobile.
