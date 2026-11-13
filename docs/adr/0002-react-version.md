# ADR 0002: Use React 19.3.1 instead of React 18

- Status: Accepted
- Date: 2026-11-12

## Context

`PROMPT.md` names React 18. The current stable release is 19.3.1, and
`@vitejs/plugin-react@6.3.0` targets it. The project uses only function
components and hooks, which behave the same in both versions.

## Decision

Use React 19.3.1 with matching `@types/react` and `@types/react-dom`.

## Consequences

- We stay on a supported, current release.
- If a strict React 18 requirement appears, downgrade `react`, `react-dom`,
  `@types/react` and `@types/react-dom` together and re-run the gate.
- No code in this project depends on React 19-only APIs, so the downgrade is
  mechanical.
