# Get Set Auth

Shows what an app's OAuth setup and approval take. Provider rules and approval times have sources. Setup times are our own estimates.

**Live site:** https://get-set-auth-production.up.railway.app

## The problem

Launching an integration can mean registering an OAuth app and waiting for approval. Approval times are often unpublished, so launch dates get promised too early.

## What it does

Search for an app. No guide? Confirm the right site and live research writes one from the provider's pages and labeled developer reports.

Each guide covers setup steps, what you and your AI assistant each do, approval, waiting time, the main blocker and what we couldn't confirm. It also says whether Composio offers a managed app.

Four checked-in guides: Slack and Shopify (Guide ready), Zoho and Swiggy (Partial). "Guide ready" means sourced main answers, not tested setup.

**Live research is on.** Its first two public runs made the [Linear](https://get-set-auth-production.up.railway.app/guides/linear) and [HubSpot](https://get-set-auth-production.up.railway.app/guides/hubspot) guides. Linear was corrected after scoring. HubSpot is unedited.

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

Needs Node.js 24, no keys.

```
npm install
npm run build
npm run local
```

Open http://localhost:3100. Free, no AI calls. Tests: `npm test`. [Other modes](docs/setup.md).

## Key decisions

1. **A few different setups,** not 100 shallow guides.
2. **Say "Unknown" instead of guessing.** No approval time without a source.
3. **Code, not the AI, checks quotes and sets status and setup times.**
4. **A person confirms the site first.**
5. **Hard spending limits:** $0.75 per run, $5 total, 5 runs per internet connection in 24 hours.

## What we tested

**Tested**
- Slack setup, steps 1 to 4, and part of Linear's setup, each in one free workspace.
- Real AI research for the checked-in guides, run locally.
- Two public runs on Dec 25, 2026, both Partial. Before any edits, Claude scored five key answers against each provider's live pages: Linear 4.5 of 5 (2 min 26 s, $0.618) and HubSpot 4 of 5 (2 min 36 s, $0.702). Some correct answers were "unknown". Scope lists weren't scored. No person has checked the scores.
- Fresh reads of all 6 official pages HubSpot's run opened.
- Limits, failure messages and later fixes: made-up AI replies only.

**Not tested**
- Setup for Shopify, Zoho, Swiggy, HubSpot and the rest of Linear.
- Slack's public launch, any provider approval.
- Fresh developer reports, or falling back to saved copies.

[Results](docs/evidence.md#what-was-tested)

## What went wrong

- **Slack:** guide required HTTPS, but `http://localhost` worked. [Corrections](docs/evidence.md#corrections)
- **Linear run:** incomplete scope list, no developer portal, 6 facts wrongly rejected, old official pages, and two GitHub pages refused us. We fixed the first four.
- **HubSpot run:** no scope list, although its sources linked to one, and no main blocker, although a wider launch needs review. [Details](docs/evidence.md#the-two-public-runs)

## Limitations

- Quote checks prove words are on the page, not understood.
- PDFs aren't read. Some sites block automated reading.

## Next steps

**Not built yet:**

1. Watch five developers plan a launch with a guide.
2. Measure how accurate the guides are, against answers a person looked up.
3. Let developers comment on each guide with questions, corrections and practical problems.
4. Find the answers we miss: choose pages by open question.
5. Ask how a provider gives access first, then only the questions that apply.
6. Lower the cost by using a cheaper model for certain steps.
7. Recheck old guides on a schedule before growing to 100.

## Who did what

Claude Code wrote the code. Abhinav directed the product decisions. [Agents](docs/evidence.md#how-agents-were-used)
