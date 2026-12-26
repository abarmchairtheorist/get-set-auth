# Architecture

How the project works today, and why. Live research is on.

## Validation is two separate checks

| Check | Question | Where |
|---|---|---|
| Structure | Is this data shaped like a guide? | `lib/schemas.ts` |
| Evidence | Is each claim entitled to its label? | `lib/evidence.ts` |

Evidence has three parts:

1. **Provenance**: cited sources exist, and official ones are on a recognised provider domain. Our code supplies the recognised domains. A guide cannot declare its own.
2. **Quote**: the quote appears in the text of the page it cites.
3. **Support**: the quote supports the claim. This is judged by a separate model call, so the guides in the repo also get an AI-assisted review. "Checked by Abhinav" is used only for claims Abhinav has personally opened and confirmed. There are five, each with a `checkedByAbhinav` date, and a test lists them.

## Research pipeline

It runs from the website after a site is confirmed, or from the command line with `npm run research`. Code is in `lib/research/`.

1. **Search and read.** Essential official pages first, then one extra search for whatever essential is still missing. The AI sees our 16 questions (`look-again.ts`) before it reads, and saves up to 8 facts a page, those that answer a question first.
2. **Trust other sites** the provider links to (rules below).
3. **Check claims.** Code confirms each quote is on its page. A separate call then judges whether the quote supports the claim.
4. **Look again.** The same 16 questions are checked against the claims, then against passages that code picks from the saved pages. Only what is still open may be called unknown.
5. **Decide.** With no official way to get access, stop with `no_outside_access` if the provider says so outright, or `not_enough_evidence`.
6. **Write.** The model cites claims by id. Code adds the quotes, addresses, dates and labels, so the model cannot invent them. Questions the writer raises get the same second look.
7. **Check the guide** against its claims, then validate structure and evidence.

Rules:

- **Supported, implied, overstated, unsupported.** An implied answer is kept as Inferred, with its quote and the reason. Silence implies nothing. Waiting times and "access is closed" must be stated outright.
- **Overstated sentences are narrowed** to what the quote supports. The narrower wording must pass a check of its own, or the sentence is marked Unverified.
- **Any official way for an outside developer to get access counts,** the same for every provider. The questions behind this: Does the provider offer OAuth to outside developers? Who creates the OAuth client: you, the provider, each customer or your software? What must happen before other people can connect? Choosing the other questions to fit the answers is not built yet.
- **Which open questions lower the status is fixed in code** (`affects`), never chosen by the model.
- **If official pages disagree on whether access is open,** the guide is Partial and says so.
- **Times from developers' posts are never shown as the provider's waiting time.** A community estimate is added by hand.
- **Every page is asked for fresh,** with `use_cache: false`. If that fails on an official page, we read the page service's saved copy, mark it `savedCopy` and show its date. The second try reserves its own money and time, and the page still counts once. We don't try again when a page may not be read.
- **A scope list is called complete only when nothing suggests otherwise** (`scope-list.ts`). The question about the full list must be answered, no official page we read may list a scope the guide lacks, and a page with scope facts may not be cut off. In every other guide, older ones included, the page says the list may be incomplete.
- **A blank developer portal is filled by code** from the step that creates the app, only with an official link found on a page we read. Otherwise it stays Unknown.
- **Developer reports must be fresh** (`lib/reports.ts`), so they never use a saved copy. Each report keeps its date, our copy's date and whether the case was open or resolved, and the writer sees all three. Code leaves a report out of any waiting time if a date is missing or our copy is more than 7 days older than the research. The same check runs on estimates added by hand.
- **One rule picks the main blocker** (`lib/main-blocker.ts`): when you launch to other people, the first thing outside your control that stops everyone from connecting. Limits that affect only some users go under Blockers. If a small launch is open but a wider one needs the provider's review, the main blocker is the first thing outside your control on the way to the wider launch, with the limit stated. If we don't know whether approval is needed, code makes that the main blocker.
- **No rating or judgment without a written rule.** The writer may not add one of its own.

Trusting another site (`trust.ts`). All of these must hold:

- An already trusted page links to it, and code finds that link.
- The link reads like developer docs, and not like a partner, blog or social link.
- A separate check says the page presents it as the provider's own.

Only that exact host is trusted, never its parent domain. On shared hosts such as GitHub, only the linked section is.

Decisions:

- **Separate calls, not one long conversation.** A long conversation is billed again for everything it has read on every turn.
- **Spending limits:** $0.75 and 6 minutes a run. Each call reserves its worst-case cost first and is not sent if it could pass a limit. A prompt longer than expected reserves more. Page and search sizes are the API's to keep, so those calls also leave $0.25 to $0.35 unspent. Tests bill every call at its maximum, and searches and pages at double, with a second try for every page.
- **3 searches a run:** 2 at the start and 1 for gaps. One search costs about $0.05 because its results are long. More would leave too little for reading.
- **Our limits are our own choices,** not proven best values: 3 companies offered for a name, $0.75, 6 minutes and 10 pages a run.
- **Everything is saved** in `research-runs/`, which is not committed because it holds copies of provider pages. `resume` redoes the later stages from saved pages.
- **`npm run replay`** runs the saved Slack and Shopify pages through the current rules for free. The model's newer replies are written by hand, so it tests our code, not the model.
- **Official domains are typed in by us** on the command line. On the website, the confirmed site takes their place.
- **PDFs are skipped.**

## What every guide includes

- **Something ready to use**, where official documentation confirms the provider supports it, such as a pre-filled app form link or an app manifest. Otherwise the guide says support was not confirmed.
- **Who acts**, recorded only in each step's `responsibility`.
- **What was tested**, recorded in each step's `testingStatus`, with who did it and why a person was needed. `setupTest` holds the date and conditions. A step tried only in part says which part, and isn't counted as tested. A result from our test is labelled "Tested by us" and never replaces the provider's answer.
- **A checked, corrected and unverified record** (`checkRecord`). The guide page lists the corrections and what is still unknown.

## Pages and saved guides

- `/` has the search box, 4 guide cards and apps to try. `/search` shows the same apps to try before anyone searches. `/guides` is a table of all checked guides, with a filter. Below it, a short list links to the two guides made live on the site, Linear and HubSpot. That list is written in `app/guides/page.tsx`, not read from the database, so the page works when the database is down. Update it by hand if either guide's status changes. `/search` is "Research an app": `?q=` opens a guide when the name clearly matches one, and otherwise asks which site is meant. `/guides/<slug>` shows a guide. `/runs/<id>` shows a run.
- **While the page checks the running site's setting, "Try it live" says "Checking if live research is on…".** It says research is switched off only when it is.
- **An app is listed under "Try it live" only as "Not researched yet".** An app with a guide, checked or not, is left out.
- **Guides are JSON files in `guides/`**, copied from `research-runs/`. `lib/guides.ts` checks their structure, so a malformed file fails the build. Guides made on the website are saved in the database and found by search, but join the home page and the Guides table only when we add them to the repo. A guide there can still be Partial, and its card says so. A guide that was corrected in AI-assisted review has `reviewedAt`, which adds a note at the top with a link to its corrections. A test checks that every guide in the repo with corrections has it.
- **Before a guide joins the repo it goes through the [publishing checklist](publishing-checklist.md).** Guides made by visitors don't, so they keep their notice.
- **Every guide says "Generated with AI. Not read in full by a person yet." at the top,** however it was made. Only `personReviewedAt` removes the notice. It is added by hand after Abhinav confirms reading that whole guide. AI-assisted review, "Tested by us" and "Checked by Abhinav" do not remove it, because they cover less than the whole guide.
- **Waiting times are shown in the provider's own stages and units.** The total in days (`maxDays`) is our arithmetic and is never shown. A total can be shown only if it is written by hand in the wait's `total`, says that it is our sum, and appears with the provider's own times on the guide. Only Slack has one, because two separate times were hard to plan with. Its card and table row are too short for that, so they say how many reviews it covers. `stages` is filled in by hand for Slack. A guide without it shows the published times from the wait's note.
- **Approval is answered for each way to launch**, and each answer names who decides ("Slack review not required"). An answer can carry a warning and its own sourced facts. These fields are filled in by hand for Slack.
- **"Do you need your own OAuth app?"** is answered for connecting directly and through Composio (`ownApp`). Composio's docs count as official only for what Composio offers, never for a provider's rules. Filled in by hand. A guide without it says Unknown. If Composio has a managed app, the section also says that existing users must reconnect if you switch to your own app later.
  - `directory` is the entry in Composio's directory, with the date we read it. Without one the page says Unknown.
- **Setup times come from one table in `lib/effort.ts`.** A step saves its types of work, a reason, what must already exist and, for business work, what it depends on. It never saves a time. New guides get the types from the AI, and any time it writes for a step is dropped. The ranges are our starting judgment, not measurements.
- **There are two totals**, from each step's `stage`: a working test app, then the extra work for public launch. Code adds the low ends and the high ends, then uses the midpoint to pick a label: under 60 minutes, 60 to 240, or more. Work with no time is named after the label. Optional steps and approval waits are left out, and the guide says so. If every step in a stage is optional, the total names what they are for.
- **Applying or submitting for a provider's review is always "review" work,** including sending the form. Time spent waiting or watching is not work. A step shows it separately, in `waiting`, with the provider's own source. Older guides still open, but show "Not estimated".
- **When official sources conflict, the newer dated one wins.** The conflict is recorded in the guide's `checkRecord.corrected`.
- **Instructions that failed their support check** are marked Unverified on the step, with the reason.
- An unknown guide address shows a not-found page. Next.js may send it with status 200 and a `noindex` tag.

## Confirming the site

Research never starts from a search. It starts when someone presses "Yes, this one" for a site.

- **A name** is turned into one or more suggested sites. **A website** is used as typed. Nothing is guessed for an unknown name.
- **Our server opens the site** and shows its name, address and description (`lib/site.ts`). This is a plain request and costs nothing. If the site refuses, we say so, and the person can still confirm.
- **The address comes from a stranger,** so only public https sites are opened. Private network addresses, ports and logins are refused, every redirect is checked again, and time and size are limited.
- **A run is tied to the confirmed site** and its subdomains. Shared endings such as `gov.in` or `github.io` can't be confirmed. If a site opens one of its own subdomains, the whole site is kept.
- **Only choices we offered can start a run.** The confirm button carries a signed code for its site and name, so nobody can send one company's name with another company's site.
- **`RESEARCH_MODE`** is off unless set. `pretend` uses sample names and pretend runs. A pretend run reads nothing, shows no sources and never makes a guide, and every screen says so. `live` does real research, and stays off unless a key, a database and `RESEARCH_BUDGET_USD` are also set.

## Website limits

All in `lib/limits.ts`, and all checked on the server.

| Limit | Value |
|---|---|
| One run | $0.75 and 6 minutes |
| The whole website, ever | `RESEARCH_BUDGET_USD`, never above $5.00. Nothing can be spent if it is missing |
| New runs per visitor | 5 in 24 hours. Failed runs and retries count. Joining a run does not |
| Name lookups per visitor | 10 in 24 hours. A repeated name is free for 30 days |
| Runs at a time per app | 1. Others join it |

- **Money is set aside before it is spent.** A run holds its full $0.75 from the start and frees what is left when it ends. Runs take turns to start, so two can't both take the last of the budget.
- **Each call is recorded before it is sent,** at the most it could cost, then corrected. If the server stops halfway, the higher amount stays.
- **A name lookup costs at most $0.024** and counts towards the total.
- **A visitor is an internet connection, not a device:** a keyed code made from the network address. The address is never saved. A code older than two days is cleared when the next run starts. People on one network share a count.
- **At a limit** saved guides keep working and the page says which limit was reached.
- **Paid research on this computer has its own limit,** $3.60 in all (`PROJECT_LIMIT`). It covers the command line and `npm run local -- live`, and is separate from the public site's budget.

## Database

Tables are in `db/schema.sql`: runs, the pages they read, their costs, and guides. The code that uses them is `lib/runs.ts`.

- **The four saved guides, Slack, Shopify, Zoho and Swiggy, stay as files,** so they open even when the database is down. A page that needs the database then shows an error with "Try again".
- **The server talks to Postgres directly** with one secret, `DATABASE_URL`. The browser never does. Tables sit in a private `app` schema that Supabase's public API does not serve, with row level security on, no policies, and no access for Supabase's public roles. `npm run db:setup` tries to read, change, add and delete as those roles, and fails if anything gets through.
- **The database itself enforces two rules:** a pretend run can't have a guide, a page or a cost, and one site can have only one active run. A second person joins the run already going.
- **A guide and the end of its run are saved together, or not at all.** A result that arrives after a run has ended is ignored.
- **`npm run local`** uses a real Postgres engine inside Node (PGlite), kept in `.data/`. The tests use the same engine. It is not Supabase, so `npm run db:setup` checks the real one.
- **The connection to Supabase is encrypted, but its certificate is not checked** against Supabase's own root. Acceptable for this project.
- **The local database takes one request at a time.** Simultaneous starts were checked on Supabase with temporary rows instead.

## Deployment

One Railway service in Amsterdam (`europe-west4-drams3a`), near the database in Ireland (`eu-west-1`). Region and health check are set in Railway's dashboard, because its config file format stops working on 1 January 2027.

- **Railway holds the database address, the Anthropic key, `RESEARCH_MODE` and `RESEARCH_BUDGET_USD`.** Live research needs all four. Without any one of them it is off.
- **Pretend mode cannot run there.** It must be asked for, and it stays off on any server where Railway's own settings are present. Starting a run and opening a run page are both refused by the server.
- **The health check uses the home page,** which does not need the database, so a database outage does not take the site down. Search waits at most 3 seconds for the database, then shows the guides in the repo.

## Guide status

`guideStatus()` in `lib/status.ts` works out the label and its reasons from the guide's data. The page only shows the result.

| Status | When |
|---|---|
| Not enough evidence | No official source shows how an outside developer gets OAuth access |
| Partial | A prerequisite or essential step is missing or not confirmed, or we don't know whether approval is needed |
| Guide ready | How to get access, prerequisites and whether approval is needed all have sources. This covers apps that other people will connect to, not apps only you use |

- **It judges the ways other people connect.** Each approval answer has an `audience`. Those marked `own_use` are ignored, and so is certification or a badge for an app that is already listed (`lib/launch.ts`). One with no audience is judged.
- **Supported means Official, or Inferred with a quote.** Community posts alone don't count.
- **Gaps in `checkRecord.unverified` lower the status only if marked `affects`.** Marking one is a judgement made by a person.
- **Missing times, fees, listing details and blockers don't change the status.** They are shown as Unknown.
- **Approval needed but no official time:** a warning shows at the top of the guide. A community estimate appears only with dated, linked, first-hand reports. Provider staff posts on a forum are shown but not counted. Any planning advice is labelled as ours.
- **"Guide ready" means supported by sources, not tested by us.** The page says so beside the label.

## Slack setup test

We registered our own Slack app on 24 December 2026 in one new, free workspace. This is a different path from using Composio's managed Slack app, and the guide says so. Steps 1 to 4 worked in about 18 minutes. The results are in `guides/slack.json`.

- **Does using a Slack app only in our own workspace need any approval?** Slack did not ask for a review. Its pages still do not say, so the guide's answer stays Unknown with our result beside it. We own the workspace, so admin approval was not tested.
- **What is in the public distribution checklist?** Four items, listed in the guide's step 5. We read them and activated nothing.

## Research jobs

`lib/research/job.ts` runs inside the app process, after the visitor has been sent to the run's page.

- **Status and stage** come from the database and the page asks every 3 seconds. It shows the current stage and the pages read so far, never a percentage.
- **Time limit:** a run past its limit is shown as failed. This also covers runs lost in a restart, so a restart shows as failed after at most 6.5 minutes. There are no heartbeat checks.
- **Retry** starts a new run. Within a day it reuses the pages already read, and the checked claims if it got that far.
- **A run that found no guide to write is kept for 30 days.** Asking again shows it instead of paying again.
- **Waits with no upper limit are kept,** such as "typically 4+ weeks", and are shown only for the group the source names.
- **Automatic client registration** settles where to find a client ID and secret, but only when an official page says clients register themselves and the guide has no app to create.
- **Finding a site by name.** `lib/developer-site.ts` looks for a developer site on the company's own domain: the one the AI suggests, then `developers.`, `developer.`, `docs.`, `api.` and `mcp.`. Its page must show it is for developers. If the main site cannot be read, public OAuth details at the standard address also count. A refusal, such as 403, is never followed by another request to that site. The visitor sees one choice, the main site, which says what developer site it includes, because a run covers subdomains. Different companies stay separate. The same rules apply to every company.
- **App names.** If a site's front page gives no name, the name comes from its official pages after they are read, and at least two must agree. A visitor can type a name, but it is used only if those pages show it. Otherwise the address stays. The Composio lookup runs after this.
- **A late result can't replace a run that has ended.**
- **Unknown scopes.** When a guide has none, `lib/research/scope-link.ts` looks in its saved official pages for a link to the provider's own scope list, and the page shows it. The saved guide isn't changed.
- **A cut-off AI answer ends the run** and is never used. The page says so and names the step. The step and the call are saved. There is no automatic retry. If it happens while reading one page, only that page is skipped.
- **Cut-off pages.** We read 8,000 tokens of a page. If an essential answer is missing and an official page was cut off, up to 2 of those pages are read again to 40,000 tokens, leaving $0.25 to write and check the guide.
- **Every app starts the same way,** from the site the visitor confirmed. There are no addresses for particular apps. If a site refuses us, we never work around it.

**Stand-ins.** `scripts/stand-in-api.ts` pretends to be Claude's API on this computer. The tests and `npm run local -- stand-ins` use it with the real SDK, database and pages. It shows our code works, not how well the model researches. The Zoho and Swiggy guides came from paid runs on the local site.

## Guide page

The top shows the status with its reason, whether we tested the setup, the first step, the time to a
test app and a public launch, the approval wait and the main blocker. If approval is needed and no
official time was found, a warning is there too. It says "Not published" when the provider's pages give
no time, and "Unknown" when we do not know the answer.

Below it: your own app, prerequisites, setup steps, approval, then details and sources. The steps start
with what the reader's AI assistant can do and what they need to do themselves. A step leaves out a side
that has nothing specific to say. Only the first step starts open. Quotes, test notes, blockers, scopes, unknowns, corrections and sources are
folded, each with a count. Warnings are never inside a fold. `open-linked.tsx` opens whatever hides
the part of the page an address points to.

Cards on the home page use `shortWait()`. If we don't know whether approval is needed, it says that first. It names the way to launch or says how many have no time,
so a short value never passes for a general answer. If another group's published time is longer, it gives that too. Cards use a group's `shortGroup` name if it has one.

If the provider doesn't say who a time is for, the wait's `covers` says so beside it and at the top of the guide.
When we timed our own test, `setupTest.minutes` shows it beside our estimate, with `setupTest.caveat`. It never replaces the estimate.

## Wording

New guides get the same house style as the pages. The writing instructions in `lib/research/stages.ts`
ask for it, and `plainGuide()` applies the parts code can do safely, such as "24 to 48 hours" and US
spelling. Neither touches quotes, source titles, names or values to copy. `keepUnits()` keeps a number
and its unit on one line. Changes to a guide's claims are listed in its corrections.

## What is still unknown

`lib/open-items.ts` turns our standard questions into plain statements. If the guide answers one for some ways to launch, only those that are left are listed. This is wording only and never changes the status. When approval is unknown for a way other people connect, the guide offers a short question to send to the provider.

## Made-up guides

`saveGuide()` marks any guide written while stand-in replies are in use with `madeUp`. The guide page
then shows a "Made-up test" warning. `readGuide()` returns such a guide only on the computer running
the test, never on a public site.

## What stays in the browser

There are no accounts. The theme is light until someone uses the switch, whatever the device is set to. Their choice and the steps they mark completed are kept in `localStorage`, never sent to us. A run's time so far comes from the database clock, so a refresh or a slow computer clock cannot reset it. Fonts are downloaded at build time and served from our own site.

## Several products

A provider such as Zoho has many products, and one product's rule or review time may not hold for another. Each step, approval answer (with its wait) and blocker lists its `products`. The writer names them, and code keeps the names only if a cited page contains them. An empty list means the provider as a whole. If we can't tell, the guide says so. Nothing is shown when a guide covers one product.

## Composio's OAuth directory

`lib/composio.ts` looks every new app up in Composio's public list, without a model or any cost. It reads the whole list or reports a failure, and a failure shows as "We could not check", never as "no entry". Entries that only start with the same name, such as Zoho Mail, are listed separately. It matches by name, so it can miss a company whose products have other names, such as Atlassian's Jira.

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
