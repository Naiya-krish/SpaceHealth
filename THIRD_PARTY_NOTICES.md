# Third-Party Notices

Every dependency and its license. Versions are pinned in `package.json` and
`package-lock.json` (frontend) and `backend/requirements.txt` (backend, Phase 8).

> **Verification status.** License names below are the ones declared by each
> package's `package.json` at install time. They have not been individually
> audited against the full license text. Run `npx license-checker --summary`
> before submission to confirm.

## Runtime dependencies

| Package   | Version | License | Why                    |
| --------- | ------- | ------- | ---------------------- |
| react     | 19.3.1  | MIT     | UI                     |
| react-dom | 19.3.1  | MIT     | UI                     |
| zustand   | 5.1.0   | MIT     | State with persistence |

## Build and test tooling

| Package                     | Version | License    | Why                                   |
| --------------------------- | ------- | ---------- | ------------------------------------- |
| vite                        | 8.3.8   | MIT        | Build tool                            |
| @vitejs/plugin-react        | 6.3.0   | MIT        | React fast refresh                    |
| vite-plugin-pwa             | 2.0.0   | MIT        | Service worker and manifest (Phase 7) |
| typescript                  | 5.9.3   | Apache-2.0 | Type checking                         |
| vitest                      | 5.1.0   | MIT        | Unit tests                            |
| @vitest/coverage-v8         | 5.1.0   | MIT        | Coverage                              |
| jsdom                       | 31.0.0  | MIT        | DOM in tests                          |
| @testing-library/react      | 16.3.3  | MIT        | Component tests                       |
| @testing-library/jest-dom   | 7.0.1   | MIT        | DOM matchers                          |
| @testing-library/user-event | 14.6.10 | MIT        | Interaction tests                     |
| eslint                      | 10.14.0 | MIT        | Linting                               |
| @eslint/js                  | 10.0.1  | MIT        | ESLint base config                    |
| typescript-eslint           | 8.72.2  | MIT        | TypeScript lint rules                 |
| eslint-plugin-react-hooks   | 7.1.1   | MIT        | Hooks rules                           |
| eslint-plugin-react-refresh | 0.5.7   | MIT        | Fast refresh rules                    |
| globals                     | 17.14.0 | MIT        | Global definitions                    |
| prettier                    | 3.10.1  | MIT        | Formatting                            |
| @types/node                 | 26.6.6  | MIT        | Node types                            |
| @types/react                | 19.3.0  | MIT        | React types                           |
| @types/react-dom            | 19.3.0  | MIT        | React DOM types                       |

## Fonts

None. The UI uses system font stacks only (`system-ui`, `ui-monospace`). If an
OFL-licensed HUD font is added later, its `.woff2` file goes in
`public/fonts/` and is listed here with its license.

## Images and icons

None from third parties. The body figure and the astronaut-helmet icon are
original SVG drawn for this project (Phase 5). No NASA logo, worm logo or agency
insignia is used.

## Backend (Phase 8)

To be listed when `backend/requirements.txt` is created: FastAPI, Pydantic,
Uvicorn, pytest, ruff, mypy, and their transitive dependencies.
