# ADR 0001: Pin TypeScript 5.9.3 instead of 7.x

- Status: Accepted
- Date: 2026-11-12

## Context

`npm view typescript version` reports `7.0.2` as the latest release.
`typescript-eslint@8.72.2` declares a peer dependency of
`typescript >=4.8.4 <6.1.0`. Installing TypeScript 7.0.2 fails with
`ERESOLVE` and, if forced, would leave the linter unsupported.

## Decision

Pin `typescript` to `5.9.3`, the latest 5.x release.

## Consequences

- Linting and type checking work with the current toolchain.
- We do not get TypeScript 7 language features.
- Revisit when `typescript-eslint` widens its peer range; then bump both
  together and re-run the full gate.
