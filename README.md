# Get Set Auth

OAuth setup, requirements and approval guidance for developers.

## Status

The website shows four saved guides, Slack, Shopify, Zoho and Swiggy, and asks people to confirm an
app's site before research. Research on the website is built and tested with stand-in
replies, but is switched off on the public site.

- `/` has the search, `/search` finds a guide or confirms a site, and `/guides/slack`, `/guides/shopify`, `/guides/zoho` and `/guides/swiggy` show guides.
- `guides/` holds the saved guides. They come from documentation. We tried steps 1 to 4 of Slack's on 24 December 2026, and its page shows the results.
- `db/schema.sql` and `lib/runs.ts` hold what the website saves.
- `lib/schemas.ts` checks a guide's structure.
- `lib/evidence.ts` checks that sources are official and quotes are real.
- `lib/research/` researches a provider and writes a guide.
- [docs/architecture.md](docs/architecture.md) records the approved design and what is not built yet.

## Research notes

- **Swiggy (24 December 2026).** Abhinav entered `mcp.swiggy.com`, Swiggy's developer site,
  instead of the name "Swiggy", because Swiggy's main site refuses our tool. We did not try to
  get around that. So this run tested research from a typed address, not finding Swiggy by
  name. The guide was then corrected in AI-assisted review and published as Partial.

## Run it

Requires Node.js 24.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. This uses pretend mode and never calls the API. To try the
real research steps with made-up replies, also free, use `npm run local -- stand-ins`.

`npm run local -- live` does real, paid research. Its guides stay in a private database
on this computer.

With `npm run dev` or `npm start`, research is off unless `RESEARCH_MODE` is set.
`live` spends money. It also needs `ANTHROPIC_API_KEY`, `DATABASE_URL` and
`RESEARCH_BUDGET_USD`. The limits are in `lib/limits.ts`.

## Database

`npm run local` needs no setup. It keeps its data in `.data/`. To use Supabase instead:

1. In Supabase, press **Connect** and copy the **Session pooler** address.
2. Put it in `.env.local` as `DATABASE_URL=...`, with your database password in place of the placeholder and its brackets.
3. Run `npm run db:setup`, and again after any change to `db/schema.sql`. It creates the tables and checks that saving works.

`.env.example` lists every setting.

## Research a provider

Put `ANTHROPIC_API_KEY=...` in `.env.local`. Past runs cost about $0.55. A run now stops before $0.75.

```
npm run research -- new "Slack" https://slack.com slack.com,slack.dev
npm run research -- resume <run> check
npm run replay   # saved Slack and Shopify runs through the current rules, no API cost
```

The last part of `new` lists the provider's official domains. Results are saved in
`research-runs/`. All runs together stop at the `PROJECT_LIMIT` set in `lib/research/store.ts`.

## Checks

```
npm test
npm run typecheck
npm run lint
npm run build
```
