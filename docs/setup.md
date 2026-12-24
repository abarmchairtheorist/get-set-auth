# Setup

The [README](../README.md) covers trying the project for free. This page covers the database, paid research and the checks.

Never commit keys. Local ones go in `.env.local`, which Git ignores. `.env.example` lists every setting.

## Ways to run the site

| Command | What it does | Cost |
|---|---|---|
| `npm run local` | Pretend mode. Never calls the AI | Free |
| `npm run local -- stand-ins` | The real research code with made-up replies | Free |
| `npm run local -- live` | Real research. Guides stay in a private database on this computer | Paid |

`npm run local` needs the build from `npm run build`. The paid mode also needs `ANTHROPIC_API_KEY` in `.env.local`.

With `npm run dev` or `npm start`, research is off unless `RESEARCH_MODE` is set. `live` spends money, and also needs `ANTHROPIC_API_KEY`, `DATABASE_URL` and `RESEARCH_BUDGET_USD`. The limits are in `lib/limits.ts`.

## Database

`npm run local` needs no database setup. It keeps its data in `.data/`. To use Supabase instead:

1. In Supabase, press **Connect** and copy the **Session pooler** address.
2. Put it in `.env.local` as `DATABASE_URL=...`, with your database password in place of the placeholder and its brackets.
3. Run `npm run db:setup`, and again after any change to `db/schema.sql`. It creates the tables and checks that saving works.

## Research from the command line

This costs money. Put `ANTHROPIC_API_KEY=...` in `.env.local` first. Full runs so far cost about $0.50 to $0.66 each, and a run stops before $0.75.

```
npm run research -- new "Slack" https://slack.com slack.com,slack.dev
npm run research -- resume <run> check
```

The last part of `new` lists the provider's official domains. `resume` reuses the pages an earlier run saved. End it with `check` to check the claims again and write the guide, or `write` to only write the guide. Results are saved in `research-runs/`, which Git ignores. All runs together stop at the `PROJECT_LIMIT` set in `lib/research/store.ts`.

`npm run replay` puts saved Slack and Shopify runs through the current rules for free. It needs those runs in `research-runs/`, so it does not work from a fresh copy.

## Checks

```
npm test
npm run typecheck
npm run lint
npm run build
```

## Where things are

- `guides/` holds the saved guides.
- `lib/research/` researches a provider and writes a guide.
- `lib/evidence.ts` checks sources and quotes. `lib/schemas.ts` checks a guide's structure.
- `lib/runs.ts` and `db/schema.sql` hold what the website saves.
- [architecture.md](architecture.md) explains the design.
