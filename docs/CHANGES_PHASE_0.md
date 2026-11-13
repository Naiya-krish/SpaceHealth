# Changes - Phase 0: Research, scope and project setup

Date: 2026-11-9
Status: **gate passed** (see results at the bottom)

This file records exactly what Phase 0 added. It is the per-phase change record;
`CHANGELOG.md` holds the one-line-per-phase summary.

---

## 1. What was read before building

| Input                                                                                                                           | What was taken from it                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PROMPT.md`                                                                                                                     | Phase list, gates, required repository files, documentation rule                                                                                                                                              |
| `UI_PROMPT.md`                                                                                                                  | Mission Control HUD design intent, tokens, layout, scan sequence, accessibility rules (overrides the visual parts of Phase 5)                                                                                 |
| `Agents.md`                                                                                                                     | Working rules, stack, folder layout, safety and honesty rules, end-of-phase report format                                                                                                                     |
| `docs/paper/Astronaut Self-Health Monitoring A Complete Problem Breakdown.pdf`                                                  | Five hazards, health problems, indicators, three-level status, preventive actions, Sara's worked example, judging criteria                                                                                    |
| `docs/paper/Full-Stack Architecture for an Offline-First Astronaut Health Monitoring System.pdf`                                | Requirements F1-F10 / N1-N7, layered architecture, component choices, record schema, threshold table, offline test, rejected technologies                                                                     |
| `docs/paper/A Sensor-Integrated, Offline-First Architecture for Astronaut Self-Health Monitoring on Long-Duration Missions.pdf` | Seven layers, `SensorSource` contract, `Reading` shape, data-quality steps, baseline z-score, escalation rules                                                                                                |
| `docs/design_ref/REF.png`                                                                                                       | **Layout structure only**: central anatomical figure with callout leader lines, vital tiles with sparklines, heart-rate card with big bpm, daily-activity chart with day circles, progress bar, upcoming list |
| `docs/design_ref/REF2.png`                                                                                                      | **Layout structure only**: left icon sidebar, welcome hero with CTA, circular progress ring with big number, adherence line chart, bar chart, BP area chart, recent-records table                             |

No branding, logos, avatars, photos or illustrations were taken from the
references. The body figure will be an original SVG (Phase 5).

> Note: the papers are PDFs in `docs/paper/` (singular), not `.md` files in
> `docs/papers/`. They were extracted to `.txt` with `pypdf` for reading; the
> extraction script is `docs/paper/_extract.py`.

## 2. Files created

### Tooling and configuration

| File                             | Purpose                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `package.json`                   | Scripts (`dev`, `build`, `preview`, `typecheck`, `lint`, `format`, `test`, `test:coverage`) and **exact pinned** dependency versions |
| `package-lock.json`              | Lockfile produced by `npm install` (505 packages)                                                                                    |
| `tsconfig.json`                  | App config: strict, `noUncheckedIndexedAccess`, `noUnusedLocals`, `verbatimModuleSyntax`, composite                                  |
| `tsconfig.node.json`             | Tooling config for `vite.config.ts` and `vitest.config.ts`                                                                           |
| `tsconfig.build.json`            | Solution file referencing both projects                                                                                              |
| `vite.config.ts`                 | React plugin, relative `base: './'`, ES2022 target, dev port 5173, preview port 4173                                                 |
| `vitest.config.ts`               | jsdom, globals, setup file, coverage over engine/quality/sensors/store                                                               |
| `eslint.config.js`               | Flat config: `@eslint/js`, `typescript-eslint`, React Hooks, React Refresh                                                           |
| `.prettierrc`, `.prettierignore` | Formatting; source briefs and papers are excluded                                                                                    |
| `.editorconfig`                  | LF, UTF-8, 2-space (4 for Python)                                                                                                    |
| `.gitignore`                     | `node_modules`, `dist`, `.env*` (except `.env.example`), Python caches, `data/raw/*`, `data/processed/*`                             |
| `.env.example`                   | Placeholders only; the crew app needs no variables                                                                                   |

### Application shell

| File                       | Purpose                                                        |
| -------------------------- | -------------------------------------------------------------- |
| `index.html`               | Entry document, theme color, description, no external assets   |
| `src/main.tsx`             | React root                                                     |
| `src/App.tsx`              | Minimal shell: product name + disclaimer (replaced in Phase 5) |
| `src/styles/tokens.css`    | Minimal tokens (full HUD tokens in Phase 5)                    |
| `src/tests/setup.ts`       | jest-dom matchers + `matchMedia` polyfill for jsdom            |
| `src/tests/app.test.tsx`   | 2 tests: heading renders, disclaimer present                   |
| `src/tests/engine.test.ts` | Placeholder harness for Phase 2                                |

### Documentation and repository files

| File                                          | Purpose                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `docs/scope.md`                               | Must-have list, optional list, explicit out-of-scope list, constraints, build order, definition of done |
| `docs/references.md`                          | Sourced references, illustrative threshold basis, approximate figures flagged for verification          |
| `CONTRIBUTING.md`                             | Branches, commit style, how to run checks, PR checklist, code style                                     |
| `CODE_OF_CONDUCT.md`                          | Contributor Covenant 2.1 adapted, plus a health-project honesty commitment                              |
| `LICENSE`                                     | MIT                                                                                                     |
| `CHANGELOG.md`                                | Phase 0 entry with real gate results                                                                    |
| `docs/CHANGES_PHASE_0.md`                     | This file                                                                                               |
| `.github/workflows/ci.yml`                    | Lint, typecheck, test, build; backend job gated on `backend/requirements.txt`                           |
| `.github/ISSUE_TEMPLATE/bug.md`, `feature.md` | Issue templates                                                                                         |
| `.github/pull_request_template.md`            | PR checklist                                                                                            |

### Empty folders created for later phases

`src/components`, `src/content`, `src/engine`, `src/sensors`, `src/quality`,
`src/store`, `src/ml`, `src/data`, `backend/app`, `backend/tests`,
`backend/surgeon-dashboard`, `notebooks`, `data/raw`, `data/processed`,
`scripts`, `docs/images/screenshots`, `docs/adr`, `docs/papers`,
`public/icons`, `standalone`.

## 3. Decisions and assumptions

1. **TypeScript 5.9.3, not 7.0.2.** `typescript-eslint@8.72.2` requires
   `typescript >=4.8.4 <6.1.0`. Using TypeScript 7 would break linting. Pinned
   5.9.3 (latest 5.x) and recorded here.
2. **React 19.3.1 instead of React 18.** `PROMPT.md` says React 18; the current
   stable release is 19.3.1 and `@vitejs/plugin-react@6.3.0` targets it. The
   component model used here (function components, hooks) is identical. If a
   strict React 18 requirement appears, downgrade `react`, `react-dom`,
   `@types/react` and `@types/react-dom` together.
3. **`base: './'`** so the static build works from a sub-folder (GitHub Pages).
4. **Papers are PDFs in `docs/paper/`.** The brief said `docs/papers/*.md`; the
   actual files are PDFs in `docs/paper/`. Both paths are gitignored from
   Prettier. `docs/papers/` was created for future markdown notes.
5. **No PWA plugin wiring yet.** `vite-plugin-pwa` is installed and pinned but
   not registered in `vite.config.ts`; it is enabled in Phase 7 so the service
   worker never interferes with development.
6. **CI backend job is conditional** on `backend/requirements.txt` existing, so
   CI is green from Phase 0 without a backend.

## 4. Gate results (real output)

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
 ✓ src/tests/engine.test.ts (1 test) 11ms
 ✓ src/tests/app.test.tsx (2 tests) 228ms
 Test Files  2 passed (2)
      Tests  3 passed (3)

> npm run build
> tsc -b && vite build
✓ 16 modules transformed.
dist/index.html                   0.72 kB │ gzip:  0.42 kB
dist/assets/index-DPK7rxH1.css    0.13 kB │ gzip:  0.12 kB
dist/assets/index-C1bsx25m.js   220.02 kB │ gzip: 68.87 kB
✓ built in 338ms

> npm run format:check
All matched files use Prettier code style!

> npm run dev
VITE v8.3.8  ready in 847 ms
GET http://localhost:5173/ -> HTTP 200 (875 bytes)
```

## 5. Known gaps

- No engine, content, sensors, store or real UI yet.
- `backend/`, `notebooks/` and `data/` are empty placeholders.
- No thresholds exist yet, so no threshold has a source or review status yet;
  that is the Phase 1 gate.
- The `standalone/index.html` fallback does not exist yet (Phase 7).

## 6. Next phase

Phase 1: Content, thresholds and data model.
