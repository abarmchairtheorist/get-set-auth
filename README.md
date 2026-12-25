# Get Set Auth

Shows developers what it takes to get an app's OAuth setup ready and approved. Provider rules and approval times have sources. Setup times are our own estimates.

**Live site:** https://get-set-auth-production.up.railway.app

## The problem

Before an integration can launch, someone usually has to register an OAuth app, choose permissions and sometimes wait for approval. Approval times are often not published, so developers can promise a launch date too early.

## What it does

Search for an app by name or website. If there is no guide, confirm the right site and live research reads the provider's own pages and writes one.

Each guide covers setup steps, approval, waiting time, the main blocker, what your AI assistant can do and what we could not confirm. It also says whether Composio offers a managed app.

There are four guides: Slack and Shopify (Guide ready), Zoho and Swiggy (Partial). "Guide ready" means the main answers have sources, not that we tested the setup. This covers apps that other people will connect to, not apps only you use. Every guide says it was generated with AI until a person reads it in full.

**Live research is switched off on the public site.**

## Assumptions
The brief left these open, so we chose:
- **"Agent" in a guide** is the developer's own AI assistant. It does the technical work. The developer signs in, accepts terms and gives final permission.
- **"Ready for use"** means other people can connect, not only the developer.
- **"As much as practical"** meant stopping before real users or provider approval.

## How it works

```mermaid
flowchart TD
  subgraph P["A person decides"]
    A["Searches for an app"]
    B["Confirms the right site"]
    J["Reads the guide and does the setup"]
  end
  subgraph AI["The AI reads and writes"]
    C["Suggests sites for a name"]
    D["Finds pages and pulls out claims"]
    E["Checks claims and writes the guide"]
  end
  subgraph F["Fixed code controls"]
    G["Opens each site safely"]
    H["Site, time and spending limits"]
    I["Quote checks, labels and status"]
  end
  A --> C --> G --> B --> H --> D --> E --> I --> J
```

[Architecture](docs/architecture.md)

Built with Next.js, TypeScript, Postgres, Claude Sonnet 5.6 and Railway.

## Run it

Requires Node.js 24. No keys needed.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. This mode is free and never calls the AI. Run the tests with `npm test`. [Other modes and the database](docs/setup.md).

## Key decisions

1. **A few apps, each with a different setup problem,** instead of a hundred shallow guides.
2. **Say "Unknown" instead of guessing.** No approval time without a source.
3. **Code checks quotes and sets the status and setup times,** not the AI.
4. **A person confirms the site before research starts.**
5. **Spending has hard limits:** $0.75 per run, $5 in total, 3 runs per visitor in 24 hours.

## What we tested

**Tested**
- Slack setup, steps 1 to 4, in one free workspace.
- Research with the real AI for all four apps, on our own computer.
- Limits and failure messages, with made-up AI replies.

**Not tested**
- Setup for Shopify, Zoho and Swiggy.
- Slack's public launch steps.
- Live research on the public site.
- Approval by any provider.

[Full test results](docs/evidence.md#what-was-tested)

## What we corrected

- **Slack:** the guide required HTTPS, but `http://localhost` worked in our own workspace.
- **Swiggy:** one developer's long wait was shown as unresolved. It had ended in October 2026.

[All corrections](docs/evidence.md#corrections)

## Limitations

- A quote check proves the words are on the page, not that they were understood.
- PDFs are not read, and some sites block automated reading.

## Next steps

**Not built yet:**

1. Watch five developers use a guide, and fix where they get stuck.
2. Measure accuracy on apps whose answers a person has checked.
3. Ask how a provider gives access first, then choose the questions to fit.
4. Recheck old guides regularly before growing to 100.
5. Let community reports trigger a recheck of official pages.

## Who did what

Claude Code wrote the code. Abhinav directed the product decisions. [How agents were used](docs/evidence.md#how-agents-were-used)
