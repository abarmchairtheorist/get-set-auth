# Get Set Auth

OAuth setup, requirements and approval guidance for developers.

## Status

Phases 1 to 3. The website shows two saved guides, Slack and Shopify. Research runs
from the command line. It is not connected to the website yet, and there is no database.

- `/` lists the guides, `/search` finds one by name or website, and `/guides/slack` and `/guides/shopify` show them.
- `guides/` holds the saved guides. They come from documentation. No setup step has been tried yet.
- `lib/schemas.ts` checks a guide's structure.
- `lib/evidence.ts` checks that sources are official and quotes are real.
- `lib/research/` researches a provider and writes a guide.
- [docs/architecture.md](docs/architecture.md) records the approved design and what is not built yet.

## Run it

Requires Node.js 24.

```
npm install
npm run dev
```

## Research a provider

Put `ANTHROPIC_API_KEY=...` in `.env.local`. Past runs cost about $0.55. A run now stops before $0.75.

```
npm run research -- new "Slack" https://slack.com slack.com,slack.dev
npm run research -- resume <run> check
npm run replay   # saved Slack and Shopify runs through the current rules, no API cost
```

The last part of `new` lists the provider's official domains. Results are saved in
`research-runs/`. All runs together stop at the `TOTAL_LIMIT` set in `scripts/research.ts`.

## Checks

```
npm test
npm run typecheck
npm run lint
npm run build
```
