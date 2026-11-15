a# Contributing

Thanks for helping. This is a hackathon project with a hard rule: **never claim
something works unless a command or a run proves it.**

## Ground rules

1. **One phase at a time.** Work only on the current phase from `PROMPT.md`.
   New ideas go into `docs/BACKLOG.md`, not into code.
2. **Respect the feature freeze** in `docs/scope.md`.
3. **Prove it.** Run the checks below before opening a pull request.
4. **Never invent.** No fabricated thresholds, citations, datasets, test results
   or accuracy numbers. If a number has no source, mark it `illustrative`.
5. **Safety first.** Escalation, thresholds and privacy changes need a review
   note in the pull request and an ADR in `docs/adr/`.

## Branches and commits

- Branch names: `phase-<n>-<short-topic>` (e.g. `phase-2-engine-boundaries`).
- Commit style: Conventional Commits, imperative mood, <= 72 characters.
  - `feat(engine): add persistence counting`
  - `fix(ui): keep focus ring visible on body map`
  - `docs(scope): freeze phase 1 indicators`
  - `test(engine): cover every threshold boundary`
- Keep `main` deployable at all times.

## How to run the checks

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

Backend (only when it changes):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
pytest
ruff check .
mypy app
```

## Pull request checklist

- [ ] The phase's gate commands were run and their real output is in the PR.
- [ ] Tests added for every new behaviour (boundaries for every threshold).
- [ ] Docs updated: the phase's docs, `CHANGELOG.md`, and `docs/CHANGES_PHASE_<n>.md`.
- [ ] No secrets, no real health data, no external network calls.
- [ ] Synthetic data is labeled; the disclaimer is still visible.
- [ ] Accessibility: status is color + icon + word; keyboard flow works.

## Code style

- TypeScript strict, ESLint and Prettier clean.
- Decision logic lives in `src/engine/` as pure functions with no React imports.
- Thresholds, explanations and actions live in `src/content/*.json` with a
  `source` and `reviewStatus`. Never hardcode a threshold in a component.
- Small functions, clear names, comments only where intent is not obvious.

## Reporting a problem

Open an issue using the templates in `.github/ISSUE_TEMPLATE/`. For security
issues, follow `SECURITY.md` instead of opening a public issue.
