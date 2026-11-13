# ADR 0003: Build with a relative base path

- Status: Accepted
- Date: 2026-11-12

## Context

The static build may be hosted at a domain root (Netlify, Vercel) or in a
sub-folder (GitHub Pages project site). A hard-coded `/` base breaks the
sub-folder case.

## Decision

Set `base: './'` in `vite.config.ts`.

## Consequences

- The same `dist/` works at a root or in a sub-folder.
- The service worker (Phase 7) must be configured with the same relative scope;
  verify the offline test after enabling the PWA plugin.
- Absolute asset URLs must not be introduced in code or CSS.
