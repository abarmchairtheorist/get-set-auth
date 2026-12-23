# Get Set Auth

OAuth setup, requirements and approval guidance for developers.

## Status

Phase 1 (foundation) only. Nothing is connected yet: there is no search,
research, database or provider content.

- `/` shows the home page layout with search disabled.
- `/preview` shows the base components. It will be removed when the guide page exists.
- `lib/schemas.ts` checks a guide's structure.
- `lib/evidence.ts` checks that sources are recognised and quotes are real. It does not yet check that a quote supports its claim.
- [docs/architecture.md](docs/architecture.md) records the approved design and what is not built yet.

## Run it

Requires Node.js 24.

```
npm install
npm run dev
```

## Checks

```
npm test
npm run typecheck
npm run lint
npm run build
```
