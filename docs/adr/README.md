# Architecture Decision Records

Short records of decisions that are hard to reverse or that change safety
behaviour. One file per decision, numbered.

| ADR                                | Title                                | Status   |
| ---------------------------------- | ------------------------------------ | -------- |
| [0001](0001-typescript-version.md) | Pin TypeScript 5.9.3 instead of 7.x  | Accepted |
| [0002](0002-react-version.md)      | Use React 19.3.1 instead of React 18 | Accepted |
| [0003](0003-relative-base-path.md) | Build with a relative base path      | Accepted |

## Template

```markdown
# ADR NNNN: Title

- Status: Proposed | Accepted | Superseded by ADR-XXXX
- Date: YYYY-MM-DD

## Context

What forces are at play.

## Decision

What we chose.

## Consequences

What becomes easier, what becomes harder, what we accept.
```
