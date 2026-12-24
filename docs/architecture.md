# Architecture decisions

The original briefs are `product-brief.md` and `design-brief.md`. This file records the
technical decisions and the changes agreed since, and wins where they conflict.

The guide structure, the evidence checks, the command-line research pipeline and
the home, search, site confirmation and guide pages exist today. Everything else here is a plan.

## Validation is two separate checks

| Check | Question | Where |
|---|---|---|
| Structure | Is this data shaped like a guide? | `lib/schemas.ts` |
| Evidence | Is each claim entitled to its label? | `lib/evidence.ts` |

Evidence has three parts:

1. **Provenance** (built): cited sources exist, and official ones are on a recognised provider domain. Our code supplies the recognised domains. A guide cannot declare its own.
2. **Quote** (built): the quote appears in the text of the page it cites.
3. **Support** (built): the quote supports the claim. This is judged by a separate model call, so sample guides are also checked by hand.

## Research pipeline

Run from the command line with `npm run research`. Code is in `lib/research/`.

1. **Search and read.** Essential official pages first, then one extra search for whatever essential is still missing.
2. **Trust other sites** the provider links to (rules below).
3. **Check claims.** Code confirms each quote is on its page. A separate call then judges whether the quote supports the claim.
4. **Look again.** A fixed list of questions (`look-again.ts`) is checked against the claims, then against passages that code picks from the saved pages. Only what is still open may be called unknown.
5. **Decide.** With no official way to get access, stop with `no_outside_access` if the provider says so outright, or `not_enough_evidence`.
6. **Write.** The model cites claims by id. Code adds the quotes, addresses, dates and labels, so the model cannot invent them. Questions the writer raises get the same second look.
7. **Check the guide** against its claims, then validate structure and evidence.

Rules:

- **Supported, implied, overstated, unsupported.** An implied answer is kept as Inferred, with its quote and the reason. Silence implies nothing. Waiting times and "access is closed" must be stated outright.
- **Overstated sentences are narrowed** to what the quote supports. The narrower wording must pass a check of its own, or the sentence is marked Unverified.
- **Any official way for an outside developer to get access counts:** creating an app, applying for access, or automatic client registration. The same for every provider.
- **Which open questions lower the status is fixed in code** (`affects`), never chosen by the model.
- **If official pages disagree on whether access is open,** the guide is Partial and says so.
- **Times from developers' posts are not used as waiting times.** The pipeline does not collect dated reports, so a community estimate is added by hand.

Trusting another site (`trust.ts`). All of these must hold:

- An already trusted page links to it, and code finds that link.
- The link reads like developer docs, and not like a partner, blog or social link.
- A separate check says the page presents it as the provider's own.

Only that exact host is trusted, never its parent domain. On shared hosts such as GitHub, only the linked section is.

Decisions:

- **Separate calls, not one long conversation.** A long conversation is billed again for everything it has read on every turn.
- **Spending limits:** $0.75 and 6 minutes a run. Each call reserves its worst-case cost first and is not sent if it could pass a limit.
- **3 searches, not 8.** One search costs about $0.05 because its results are long. More would leave too little for reading.
- **Everything is saved** in `research-runs/`, which is not committed because it holds copies of provider pages. `resume` redoes the later stages from saved pages.
- **`npm run replay`** runs the saved Slack and Shopify pages through the current rules for free. The model's newer replies are written by hand, so it tests our code, not the model.
- **Official domains are typed in by us** on the command line. On the website, the confirmed site takes their place.
- **PDFs are skipped** until PDF support is built.

## What every guide includes

- **Something ready to use**, where official documentation confirms the provider supports it, such as a pre-filled app form link or an app manifest. Otherwise the guide says support was not confirmed.
- **Who acts**, recorded only in each step's `responsibility`.
- **What was tested**, recorded only in each step's `testingStatus`.
- **A checked, corrected and unverified record** (`checkRecord`). It will appear in the app and the README. Only its data structure exists.

## Pages and saved guides

- `/` has the search box, ready guides and apps to try. `/search?q=` finds a guide or asks which site is meant. `/guides/<slug>` shows a guide. `/runs/<id>` shows a run.
- **An app is listed under "Try it live" only as "Not researched yet".** No other planned app is named until it has a guide.
- **Guides are JSON files in `guides/`**, copied from `research-runs/`. `lib/guides.ts` checks their structure, so a malformed file fails the build. Guides made on the website are saved in the database and found by search, but join "Ready guides" only after a person checks them.
- **Waiting times are shown in the provider's own stages and units.** The total in days is our arithmetic and is never shown. `stages` is filled in by hand for Slack. A guide without it shows the published times from the wait's note.
- **Approval is answered by route**, and each answer names who decides ("Slack review not required"). A route can carry a warning and its own sourced facts. These fields are filled in by hand for Slack.
- **"Do you need your own OAuth app?"** is answered for connecting directly and through Composio (`ownApp`). Composio's docs count as official only for what Composio offers, never for a provider's rules. Filled in by hand. A guide without it says Unknown.
  - `directory` is the entry in Composio's directory, with the date we read it. Without one the page says Unknown.
- **Hands-on time has two totals**, added up from each step's `stage`: a working test app, then the extra work for public launch. Approval waits are never included.
- **When official sources conflict, the newer dated one wins.** The conflict is recorded in the guide's `checkRecord.corrected`.
- **Instructions that failed their support check** are marked Unverified on the step, with the reason.
- An unknown guide address shows a not-found page. Next.js may send it with status 200 and a `noindex` tag.

## Confirming the site

Research never starts from a search. It starts when someone presses "Yes, this one" for a site.

- **A name** is turned into one or more suggested sites. **A website** is used as typed. Nothing is guessed for an unknown name.
- **Our server opens the site** and shows its name, address and description (`lib/site.ts`). This is a plain request and costs nothing. If the site refuses, we say so, and the person can still confirm.
- **The address comes from a stranger,** so only public https sites are opened. Private network addresses, ports and logins are refused, every redirect is checked again, and time and size are limited.
- **A run is tied to the confirmed site** and its subdomains. Shared endings such as `gov.in` or `github.io` can't be confirmed. If a site opens one of its own subdomains, the whole site is kept.
- **`RESEARCH_MODE`** is off unless set. `pretend` uses sample name suggestions and pretend runs. A pretend run reads nothing, shows no sources and never makes a guide, and every screen says so. Live research will be a third setting.

Before live research is switched on: visitor limits must also cover searches, because each one opens a site and a name will cost a model call. While research is off, "Try it live" needs different wording on the public site.

## Database

Tables are in `db/schema.sql`: runs, the pages they read, their costs, and guides. The code that uses them is `lib/runs.ts`.

- **Slack and Shopify stay as files,** so they open even when the database is down. A page that needs the database then shows an error with "Try again".
- **The server talks to Postgres directly** with one secret, `DATABASE_URL`. The browser never does. Tables sit in a private `app` schema that Supabase's public API does not serve, with row level security on, no policies, and no access for Supabase's public roles. `npm run db:setup` tries to read, change, add and delete as those roles, and fails if anything gets through.
- **The database itself enforces two rules:** a pretend run can't have a guide, a page or a cost, and one site can have only one active run. A second person joins the run already going.
- **A guide and the end of its run are saved together, or not at all.** A result that arrives after a run has ended is ignored.
- **`npm run local`** uses a real Postgres engine inside Node (PGlite), kept in `.data/`. The tests use the same engine. It is not Supabase, so `npm run db:setup` checks the real one.
- **The connection to Supabase is encrypted, but its certificate is not checked** against Supabase's own root. Acceptable for this project.
- Only pretend runs use the website's database today. The research pipeline still saves to files until background runs are built.

## Deployment

One Railway service in Amsterdam (`europe-west4-drams3a`), near the database in Ireland (`eu-west-1`). Region and health check are set in Railway's dashboard, because its config file format stops working on 1 January 2027.

- **Only `DATABASE_URL` is set on Railway.** The Anthropic key is added only when live research is switched on.
- **Pretend mode cannot run there.** It must be asked for, and it stays off on any server where Railway's own settings are present. Starting a run and opening a run page are both refused by the server.
- **The health check uses the home page,** which does not need the database, so a database outage does not take the site down. Search waits at most 3 seconds for the database, then shows the guides in the repo.

## Guide status

`guideStatus()` in `lib/status.ts` works out the label and its reasons from the guide's data. The page only shows the result.

| Status | When |
|---|---|
| Not enough evidence | No official source shows how an outside developer gets OAuth access |
| Partial | A prerequisite or essential step is missing or not confirmed, or we don't know whether approval is needed |
| Ready | How to get access, prerequisites and whether approval is needed all have sources |

- **It judges the route where other people connect.** Each approval route has an `audience`. Routes marked `own_use` are ignored. A route with no audience is judged.
- **Supported means Official, or Inferred with a quote.** Community posts alone don't count.
- **Gaps in `checkRecord.unverified` lower the status only if marked `affects`.** Marking one is a judgement made by a person.
- **Missing times, fees, listing details and blockers don't change the status.** They are shown as Unknown.
- **Approval needed but no official time:** a warning shows at the top of the guide. A community estimate appears only with dated, linked, first-hand reports. Provider staff posts on a forum are shown but not counted. Any planning advice is labelled as ours.
- **Ready means supported by sources, not tested by us.** The page says so beside the label.

## Real setup attempt

At least one real provider registration is required, from either Composio's
managed or bring-your-own list. Slack is first. Registering our own Slack app is
a different path from using Composio's managed Slack app, and the guide must say so.

Questions to answer during the attempt:

- **Does using a Slack app only in our own workspace need any approval?** The pages we read do not say, so the guide says Unknown. Record whether Slack reviews anything, and whether a workspace admin must approve the install.
- **What is in the public distribution checklist?** Slack's docs mention it but don't list it. Record each item and add it to the guide as "Tested by us".

## Research jobs (Phase 4)

Jobs run inside the app process. The guide record in Supabase holds their state.

Required:

- **Status and stage**, polled by the page. It shows the current stage and the sources retrieved, never a percentage.
- **Time limit:** a job past its limit is shown as failed. This also covers jobs lost in a restart.
- **Simple retry** of a failed job.
- **Restart:** a Railway restart or redeploy interrupts running jobs. The expected behaviour is a visible failure and a successful retry, not uninterrupted execution.

No heartbeat checks: the time limit catches dead runs.

Optional, only if time allows:

- **Attempt isolation**, so an older job cannot overwrite a newer one.

### Open issues for Phase 4

- **False unknowns.** The second look and the Inferred rule address both known causes. How well the model uses them is only known after a paid run.
- **Pages cut off at 8,000 tokens.** Long pages lose their end, which hid some answers in the first runs. The run now names those pages. Reading the rest is planned before the Zoho run.

## Phases

1. Foundation
2. Research test from the command line
3. Home and guide pages
4. Live research, in this order. Ask before pushing, deploying or any paid run.
   1. Research rules, without PDF support (done)
   2. Home page and site confirmation (done)
   3. Database (done, on Supabase)
   4. Deploy with saved guides only and live research switched off
   5. Background runs and real progress
      - Real name suggestions use credit. They go through the same cost record as research, so they count towards the spending limits.
      - If a confirmed site refuses our request, start from the provider's official developer pages. For Swiggy that is `mcp.swiggy.com`, and only after the user confirms the site. Never bypass a block.
   6. Limits, then live research switched on
      - The per-visitor and total limits cover name suggestions as well as research runs.
   7. Read the rest of a cut-off page when an essential item is missing, within the run's spending cap. Tested for free
   8. Paid test: Zoho. Ask first, because it needs the $2.35 project limit raised
   9. Real Slack setup attempt
   10. Paid test: Swiggy
   11. PDF support, then the DigiLocker paid test, only if time and credit allow
5. README, mobile checks and submission

There is no contextual assistant and no step completion tracking.

## Guide header

The header shows the main blocker, a short summary of what the agent does and
what the developer does, and a "Copy link" action. Effort, difficulty, approval and
research date are in the Overview section below it.

## Composio's OAuth directory

Source: https://docs.composio.dev/toolkits/managed-auth
Checked: 2026-12-23

| Listing | Entries |
|---|---|
| Composio-managed OAuth available | 159 |
| Bring your own OAuth app | 930 |

Of the 930, 682 are labelled as MCP servers and 248 are not. We counted this from
the names and identifiers on the page. The figures describe Composio's catalogue.
They do not show that 930 products each require a developer to register an OAuth
app by hand.

Unfamiliar-app research tests come from the 248 entries that are not MCP servers.
