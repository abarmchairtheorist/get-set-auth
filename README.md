# Get Set Auth

Shows what an app's OAuth setup and approval take. Provider rules and approval times have sources. Setup times are our own estimates.

**Live site:** https://get-set-auth-production.up.railway.app

## The problem

Launching an integration can mean registering an OAuth app and waiting for approval. Approval times are often unpublished, so developers can promise a launch date too early.

## What it does

Search for an app. If there is no guide, confirm the right site and live research writes one from the provider's own pages.

Each guide covers setup steps, approval, waiting time, the main blocker and what we could not confirm.

Four checked-in guides: Slack and Shopify (Guide ready), Zoho and Swiggy (Partial). "Guide ready" means the main answers have sources, not that we tested the setup.

**Live research is on.** Its first public run made Linear, a separate live guide that hasn't been edited.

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
  A-->C-->G-->B-->H-->D-->E-->I-->J
```

Built with Next.js, TypeScript, Postgres, Claude Sonnet 5.6 and Railway. [Architecture](docs/architecture.md)

## Run it

Requires Node.js 24. No keys needed.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. This mode is free and never calls the AI. Tests: `npm test`. [Other modes](docs/setup.md).

## Key decisions

1. **A few apps with different setup problems,** not a hundred shallow guides.
2. **Say "Unknown" instead of guessing.** No approval time without a source.
3. **Code, not the AI, checks quotes and sets status and setup times.**
4. **A person confirms the site before research starts.**
5. **Spending has hard limits:** $0.75 per run, $5 in total, 5 runs per internet connection in 24 hours.

## What we tested

**Tested**
- Slack setup, steps 1 to 4, in one free workspace.
- Real AI research for those four apps, on our own computer.
- One public run, Linear on Dec 25, 2026: 2 min 26 s, $0.618 with the name lookup, status Partial. Scored 4.5 of 5 by AI against Linear's live pages, before any edits. Not checked by a person.
- Limits, failure messages and the fixes below, only with made-up AI replies.

**Not tested**
- Setup for Shopify, Zoho and Swiggy.
- Slack's public launch.
- Fresh page reads, which haven't yet worked in a real run.
- Any provider approval.

[Full test results](docs/evidence.md#what-was-tested)

## What went wrong

- **Slack:** the guide required HTTPS, but `http://localhost` worked in our own workspace. [All corrections](docs/evidence.md#corrections)
- **Linear run:** an incomplete scope list, a blank developer portal, 6 real facts rejected by a bullet bug, old copies of some official pages, and two GitHub pages that failed with "too many requests". We fixed the code for the first four. [Details](docs/evidence.md#the-first-public-run)

## Limitations

- Quote checks prove the words are on the page, not that they were understood.
- PDFs aren't read, and some sites block automated reading.

## Next steps

**Not built yet:**

1. Watch five developers use a guide, and fix where they get stuck.
2. Measure accuracy on apps whose answers a person has checked.
3. Ask how a provider gives access first, then choose the questions to fit.
4. Recheck old guides regularly before growing to 100.
5. Let community reports trigger a recheck of official pages.
6. Choose pages by unanswered question, with a cheaper reread.
7. Use a cheaper model for simple steps to lower cost.

## Who did what

Claude Code wrote the code. Abhinav directed the product decisions. [How agents were used](docs/evidence.md#how-agents-were-used)
