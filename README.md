# Get Set Auth

Shows developers what it takes to get an app's OAuth setup ready and approved, with a source for each claim.

**Live site:** https://get-set-auth-production.up.railway.app

## The problem

Before an integration can launch, someone usually has to register an OAuth app, choose permissions and sometimes wait for approval. The answers are spread across docs, portals and forums, and approval times are often not published. Developers can find this out after promising a launch date.

## What it does

Search for an app by name or website. If there is a guide, read it. If not, confirm the right site and start live research, which reads the provider's own pages and writes a guide.

Each guide covers the setup steps, approval, waiting time, blockers, what an agent can do, and what we could not confirm. It also says whether you need your own OAuth app at all, because Composio already offers a managed one for some providers.

There are four guides: Slack and Shopify (Guide ready), Zoho and Swiggy (Partial). "Guide ready" means the main answers have sources, not that we tested the setup. Guides from live runs carry a notice until a person reviews them.

**Live research is switched off on the public site for now.**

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

More detail: [architecture](docs/architecture.md).

## Run it

Requires Node.js 24. No keys are needed.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. This mode shows the flow without calling the AI. `npm run local -- stand-ins` runs the real research code with made-up replies, also free. Real research costs money. [Setup](docs/setup.md) covers that and the database.

## Key decisions

1. **A few apps, checked closely.** We chose a few apps with different setup problems, checked them closely, and tested live generation. A hundred shallow guides would hide the mistakes that mattered most.
2. **Say "Unknown" instead of guessing.** The AI may not estimate an approval time without a source.
3. **Code checks every quote and sets the status.** The AI does neither.
4. **A person confirms the site before research starts.** We never work around a site that blocks us.
5. **Spending has hard limits:** $0.75 per run, $5 in total, 3 runs per visitor in 24 hours, and one run per app at a time.

## What we tested

**Tested**
- Slack setup, steps 1 to 4, for real in one free workspace.
- Research with the real AI for all four apps, on our own computer.
- Five real name searches.
- Limits and failure messages, using made-up replies.

**Not tested**
- Setup for Shopify, Zoho and Swiggy.
- Slack's public launch steps. We only read the checklist for step 5.
- Live research on the public site.
- Approval by any provider.

[Full test results](docs/evidence.md#what-was-tested)

## What we corrected

- **Slack:** the guide required HTTPS, but `http://localhost` worked in our own workspace.
- **Slack:** the guide's setup marked one permission as optional in a way Slack rejected.
- **Zoho:** "by default" was lost, so an option looked like a fixed rule.
- **Composio:** the Zoho page said "No entry" when the lookup had never run.
- **Swiggy:** approval time was shown as not published. Its FAQ says "typically takes a couple of weeks", but not for whom.

[All corrections](docs/evidence.md#corrections)

## Limitations

- A quote check proves the words are on the page, not that they were understood correctly.
- PDFs are not read, and some sites block automated reading.
- Pages can change after we read them.
- A server restart ends a run in progress.

## Next steps

**None of these are built.**

1. Switch on live research and test it on the public site.
2. Route by access type: work out whether a provider wants you to create an app, apply or register automatically, then ask only the questions that fit.
3. Let community reports trigger a recheck of the official pages.
4. Test setup for popular or unclear apps first.
5. Read PDFs, then add a DigiLocker guide.

## Who did what

Claude Code wrote the code. Abhinav directed the product decisions. In the Slack test, Claude did the technical work, and Abhinav signed in, created the app and allowed access. [How agents were used](docs/evidence.md#how-agents-were-used)
