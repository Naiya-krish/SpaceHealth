# Astronaut Health Monitor

**Offline-first self-health monitoring for long-duration space missions.**
Collect health indicators, see status on a body map, and get plain-language
guidance on what to do next, including when to contact the flight surgeon.

> **Demonstration and decision support only. Not a medical device.**
> Thresholds are illustrative Earth references and have not been tested with
> astronauts. See [DISCLAIMER.md](DISCLAIMER.md).

**Status: Phase 0 complete** (research, scope, project setup). The decision
engine, content and Mission Control UI arrive in Phases 1, 2 and 5. This README
is expanded into the judge-ready version in Phase 11.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run build
```

Requires Node 20.19 or newer (developed on Node 24.21.0).

## What exists today

- A Vite + React + TypeScript (strict) scaffold with Zustand, Vitest, ESLint,
  Prettier and `vite-plugin-pwa` installed and pinned.
- A minimal app shell that renders the product name and the safety disclaimer.
- The scope, references, contributing guide, code of conduct, license, CI
  workflow and architecture decision records.

## Project documents

| Document                                           | What it covers                                                   |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| [docs/scope.md](docs/scope.md)                     | Must-have list, optional list, out-of-scope list, feature freeze |
| [docs/references.md](docs/references.md)           | Sources for every threshold and figure                           |
| [docs/CHANGES_PHASE_0.md](docs/CHANGES_PHASE_0.md) | Exactly what Phase 0 changed                                     |
| [CHANGELOG.md](CHANGELOG.md)                       | One entry per phase, with real gate results                      |
| [CONTRIBUTING.md](CONTRIBUTING.md)                 | How to run checks and open a pull request                        |
| [docs/adr/](docs/adr/)                             | Architecture decision records                                    |

## Offline-first rules

- No CDNs, no external fonts, no remote images, no third-party API calls.
- The crew app never requires the ground service.
- Storage failures never crash the app; labeled synthetic demo data is the
  fallback.
- The service worker runs only in the production build, so offline behaviour is
  tested with `npm run build && npm run preview`.

## License

MIT. See [LICENSE](LICENSE).
