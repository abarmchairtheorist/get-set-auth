# Architecture decisions

The original briefs are `product-brief.md` and `design-brief.md`. This file records the
technical decisions and the changes agreed since, and wins where they conflict.

The guide structure, the evidence checks, the command-line research pipeline and
the home, search and guide pages exist today. Everything else here is a plan.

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

1. **Search** official domains, then **read** the chosen pages, one model call per page. A second, smaller round looks for what is missing.
2. **Check claims.** Code confirms each quote is on its page. A separate call then judges whether the quote supports the claim.
3. **Stop** with `insufficient_evidence` if official sources do not explain registration or basic configuration.
4. **Write.** The model cites claims by id. Code adds the quotes, addresses, dates and labels, so the model cannot invent them.
5. **Check the guide** against its claims again. Statements that fail are marked unverified or replaced by "unknown".
6. **Validate** structure and evidence.

Decisions:

- **Separate calls, not one long conversation.** A long conversation is billed again for everything it has read on every turn.
- **Spending limits:** $0.60 a run. Each call reserves its worst-case cost first and is not sent if it could pass a limit.
- **3 searches, not 8.** One search costs about $0.05 because its results are long. More would leave too little for reading.
- **Everything is saved** in `research-runs/`, which is not committed because it holds copies of provider pages. `resume` redoes the later stages from saved pages.
- **Official domains are typed in by us** when a run starts. Finding them safely for an unfamiliar app is still to be solved, before live research in Phase 4.

## What every guide includes

- **Something ready to use**, where official documentation confirms the provider supports it, such as a pre-filled app form link or an app manifest. Otherwise the guide says support was not confirmed.
- **Who acts**, recorded only in each step's `responsibility`.
- **What was tested**, recorded only in each step's `testingStatus`.
- **A checked, corrected and unverified record** (`checkRecord`). It will appear in the app and the README. Only its data structure exists.

## Pages and saved guides

- `/` lists the guides, `/search?q=` finds one by app name or website, and `/guides/<slug>` shows it.
- **Guides are JSON files in `guides/`**, copied from `research-runs/`. `lib/guides.ts` checks their structure, so a malformed file fails the build. Phase 4 adds the database.
- **Waiting times are shown in the provider's own stages and units.** The total in days is our arithmetic and is never shown. `stages` is filled in by hand for Slack. A guide without it shows the published times from the wait's note.
- **Approval is answered by route**, and each answer names who decides ("Slack review not required"). A route can carry a warning and its own sourced facts. These fields are filled in by hand for Slack.
- **"Do you need your own OAuth app?"** is answered for connecting directly and through Composio (`ownApp`). Composio's docs count as official only for what Composio offers, never for a provider's rules. Filled in by hand. A guide without it says Unknown.
  - `directory` is the entry in Composio's directory, with the date we read it. Without one the page says Unknown.
- **Hands-on time has two totals**, added up from each step's `stage`: a working test app, then the extra work for public launch. Approval waits are never included.
- **When official sources conflict, the newer dated one wins.** The conflict is recorded in the guide's `checkRecord.corrected`.
- **Instructions that failed their support check** are marked Unverified on the step, with the reason.
- An unknown guide address shows a not-found page. Next.js may send it with status 200 and a `noindex` tag.

## Guide status

`guideStatus()` in `lib/status.ts` works out the label and its reasons from the guide's data. The page only shows the result.

| Status | When |
|---|---|
| Not enough evidence | No verified steps for creating the app |
| Partial | A prerequisite or essential step is missing or not confirmed, or we don't know whether approval is needed |
| Ready | Creation steps, prerequisites and whether approval is needed all have sources |

- **It judges the route where other people connect.** Each approval route has an `audience`. Routes marked `own_use` are ignored. A route with no audience is judged.
- **Supported means Official, or Inferred with a quote.** Community posts alone don't count.
- **Gaps in `checkRecord.unverified` lower the status only if marked `affects`.** Marking one is a judgement made by a person.
- **Missing times, fees, listing details and blockers don't change the status.** They are shown as Unknown.
- **Approval needed but no official time:** a warning shows at the top of the guide. A community estimate appears only with dated, linked, first-hand reports. Provider staff posts on a forum are shown but not counted.
- **Ready means supported by sources, not tested by us.** The page says so beside the label.

## Real setup attempt

At least one real provider registration is required, from either Composio's
managed or bring-your-own list. Slack is first. Registering our own Slack app is
a different path from using Composio's managed Slack app, and the guide must say so.

Questions to answer during the attempt:

- **Does using a Slack app only in our own workspace need any approval?** The pages we read do not say, so the guide says Unknown. Record whether Slack reviews anything, and whether a workspace admin must approve the install.

## Research jobs (Phase 4)

Jobs run inside the app process. The guide record in Supabase holds their state.

Required:

- **Status and stage**, polled by the page. It shows the current stage and the sources retrieved, never a percentage.
- **Time limit:** a job past its limit is shown as failed. This also covers jobs lost in a restart.
- **Simple retry** of a failed job.
- **Restart:** a Railway restart or redeploy interrupts running jobs. The expected behaviour is a visible failure and a successful retry, not uninterrupted execution.

Optional, only if time allows:

- **Heartbeat** on its own timer, to notice a dead job before the time limit. A slow page must never count as a failure.
- **Attempt isolation**, so an older job cannot overwrite a newer one.

### Open issues for Phase 4

- **False unknowns.** The pipeline can say "Unknown" when the evidence says more. Corrected by hand in the Slack and Shopify guides. Not fixed in the pipeline.
  - When no source states the answer outright but one strongly implies it, return Inferred with the quote, not Unknown. Example: Slack review of unlisted apps.
  - When a saved page states the answer but it was not extracted as a claim, find it before writing "Unknown". The writer sees only the claims, not the pages. Example: Shopify's table says custom distribution needs no approval.

## Phases

1. Foundation
2. Research test from the command line
3. Home and guide pages
4. Database, live research and deployment
5. Sample guides, hand checks and the Slack setup attempt
6. README, mobile checks and submission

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
