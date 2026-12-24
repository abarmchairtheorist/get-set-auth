# Get Set Auth

Shows developers what it takes to get an app's OAuth setup ready and approved, with a source for each claim.

**Live site:** https://get-set-auth-production.up.railway.app

## The problem

Before an integration can launch, someone usually has to register an OAuth app with the provider, pick permissions and sometimes wait for approval. The answers are spread across docs, developer portals and forums. The approval time is often not published at all. Developers find out late, sometimes after promising a launch date.

## What it does

1. Search for an app by name or website. For a name, it offers the company's main site and, if it finds one, its developer site.
2. If there is a guide, read it. If not, confirm the right site first, then start live research.
3. Research reads the provider's own pages, writes a guide and checks it against those pages.

A guide shows the first step, the time to a working test app, whether approval is needed and how long it takes, the main blocker, and what an agent can do for you. It also lists what we could not confirm.

| Guide | Status | Main thing to know |
|---|---|---|
| Slack | Guide ready | Marketplace review: up to 10 business days, then up to 10 weeks |
| Shopify | Guide ready | Review time not published. Developers report about 10 days to 3 weeks |
| Zoho | Partial | Covers several products with different rules |
| Swiggy | Partial | No client ID to apply for, but going live is by invitation and reviewed |

"Guide ready" means the main answers have sources. It does not mean we tested the setup.

### Why a few deep guides

We wrote four detailed guides and built live generation for the rest, instead of writing many short ones. A short guide can say "register an app and get approved". The useful parts are the exceptions: who needs approval, how long it takes and what blocks people. Those take careful reading to get right. Four quite different providers also tested the design harder than many similar ones would have. Live generation is how the library can grow.

### Do you need your own OAuth app?

Each guide answers this before the setup steps, because the answer can make them unnecessary.

Composio offers managed apps for many providers. With one, Composio has already registered the OAuth app, so you don't register anything yourself. You may still want your own app, for example to show your own name on the permission screen or to ask for other permissions. If Composio has no managed app, you need your own.

| Provider | Managed app in Composio's directory on 24 December 2026 |
|---|---|
| Slack | Yes |
| Shopify | No, so you need your own |
| Zoho | Yes |
| Swiggy | No entry found |

**Live research on the public site is switched off for now.** Spotify and Zerodha are kept unresearched so they can be tried live once it is on.

## Run it

Requires Node.js 24. No keys are needed for this.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. This pretend mode shows the whole flow and never calls the AI. To run the real research code with made-up replies, also free:

```
npm run local -- stand-ins
```

Real research costs money. Put `ANTHROPIC_API_KEY` in `.env.local`, then run `npm run local -- live`. `.env.example` lists every setting.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## How it works

```mermaid
flowchart TD
  subgraph P["A person decides"]
    A["Searches for an app"]
    B["Confirms the right site"]
    J["Reads the guide, signs in to the provider and submits for approval"]
  end
  subgraph AI["The AI reads and writes"]
    C["Suggests sites for a name"]
    D["Finds pages and pulls out claims"]
    E["Checks claims and writes the guide"]
  end
  subgraph F["Fixed code controls"]
    G["Opens each suggested site safely"]
    H["Site, time and spending limits"]
    I["Quote checks, labels and status"]
  end
  A --> C --> G --> B --> H --> D --> E --> I --> J
```

The AI never picks the site, changes a limit or sets a guide's status.

## Key decisions

- **Say "Unknown" instead of guessing.** Each claim is labelled Official, Community-reported, Inferred, Unverified or Unknown. The AI may not estimate an approval time without a source.
- **Quotes are checked by code.** A quote must appear in the saved page, or the claim is not used.
- **Status is worked out by fixed rules,** not by the AI. We did not change the rules to improve a result.
- **People confirm the site first.** Similar names are common, so research never starts on a guess. Evidence from different sites is never mixed.
- **We never work around a block.** If a main site refuses our tool, we look for the company's own developer site on the same domain. If that refuses too, we stop and say so.
- **Spending has hard limits:** $0.75 and 6 minutes per run, $5 in total, 3 runs per visitor in 24 hours, and one run per app at a time.

Built with Next.js, TypeScript, Supabase, Railway and Claude Sonnet 5.6. More detail is in [docs/architecture.md](docs/architecture.md).

## What we tested

| What | How |
|---|---|
| Slack setup | Steps 1 to 4 done for real in one new free workspace. About 18 minutes for a small test app. Step 5's checklist was read, not completed. Steps 6 and 7 were not tried |
| Shopify, Zoho and Swiggy setup | Not tested. These guides come from documentation |
| Research with the real AI | Full runs for Slack, Shopify, Zoho and Swiggy, on our own computer |
| Finding an app by name | Five real lookups: Swiggy, Notion, Razorpay, Linear and Mercury, a name several companies share. All five offered the right company. Total cost: about $0.01 |
| Limits and failure messages | Tested with made-up replies, on real pages and in automated tests |
| Live research on the public site | Not tested yet |
| Installing this project | Installed, built and opened from a fresh copy on the same computer, with no keys |
| Provider approval | Never requested from any provider |

Our test app asking for permission in Slack:

<img src="docs/images/slack-permission-screen.jpg" alt="Slack's permission screen for the test app, asking to send messages" width="380">

## What we learned

- **The Slack test found things the docs review missed.** With a manifest link, creating and installing the app were one step. Slack also created an extra token that does not expire by default.
- **One fixed form did not suit every provider.** A form with one app to create, one client secret, one approval answer and one waiting time does not fit them all. Slack has two review stages. Zoho has several products with different rules. Swiggy has no app to create. So a guide holds separate answers for each product and each way of sharing, and a missing answer stays visible.
- **"Is approval needed?" rarely has one answer.** It depends on who will use the app and how it is shared.
- **Approval times are the biggest gap.** Shopify does not publish one. Swiggy publishes one only for enterprises.

## What we corrected

Every guide page lists its corrections. Some examples:

- **Slack approval time:** it was shown as one long total. It is really two stages.
- **Slack permissions:** the guide suggested an optional permission. In our test, Slack rejected it as optional while a related permission was required.
- **Slack redirect address:** the guide required HTTPS. In our test, `http://localhost` worked for our own workspace.
- **Zoho client secrets:** Zoho says each data center has its own secret "by default". The guide lost those two words, so an option looked like a fixed rule.
- **Zoho and Composio:** the page said Composio had no entry for Zoho, but the lookup had never run. Zoho is listed. Now every new app is looked up, and a failed check says "We could not check".
- **Swiggy waits and secrets:** the enterprise wait of "typically 4+ weeks" was dropped because it has no upper limit. The guide also said a client secret was missing, when there is none to look up. We fixed both for every app.
- **Swiggy's name:** Abhinav entered `mcp.swiggy.com`, because Swiggy's main site refuses our tool. The guide was first named after that address, and that run did not test finding Swiggy by name. Searching for "Swiggy" now offers the developer site.

Corrections marked "Found in AI-assisted review" were found by Claude. Abhinav personally opened the source and confirmed five claims, which are marked "Checked by Abhinav". The rest were checked by code and by Claude, not by a person.

## What we couldn't verify

- **Slack:** whether using an app only in your own workspace needs a review. Slack did not ask for one in our test.
- **Shopify:** an official review time.
- **Zoho and Swiggy:** whether every way of sharing an app needs approval.
- **Swiggy:** whether production access has a fee, how long approval takes for an individual developer, and whether its servers can be called before approval. Its own pages disagree on the last one.

## How agents were used

- **Claude Code wrote the code. Abhinav directed the product decisions,** including the status rules, spending limits, evidence labels and which apps to cover.
- **Inside the product,** Claude finds pages, pulls out claims, checks each claim against its quote and writes the guide. Code controls the site, the spending, the quotes and the status.
- **In the Slack test,** Claude did the technical steps and Abhinav signed in, created the app and allowed access.

## Limitations

- A quote check proves the words are on the page. It does not prove they were understood correctly.
- PDFs are not read, so providers that publish their rules in PDFs may come out incomplete.
- Pages can change after we read them. Each guide shows its research date.
- Some sites block automated reading.
- The search for a developer site tries a few usual addresses, so it can miss an unusual one. You can always enter an address yourself.
- If the server restarts during a run, the run fails and has to be started again.

## Next steps

None of these are built yet.

1. **Switch on live research** and test it on the public site.
2. **Start with the type of access.** First work out how a provider gives access: create an app, apply for it, or register automatically. Then ask only the questions that fit.
3. **Let community reports trigger rechecks.** If developers report something that differs from a guide, read the official pages again. A report alone would not change an official answer.
4. **Test popular or unclear apps first.** Try the real setup where most people would benefit, or where the sources leave the most unanswered.
5. **Read PDFs,** then add a DigiLocker guide.
