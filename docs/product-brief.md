# GET SET AUTH
## Product, Architecture & Implementation Brief

**Status:** Architecture approved. Phase 1 authorised.  
**Project type:** Composio APM Integrations take-home assignment  
**Working name:** Get Set Auth  
**Tagline:** Get your OAuth app ready.  
**Product descriptor:** OAuth app setup and approval guidance for developers.  
**Development tool:** Claude Code  
**Time budget:** 6–8 hours  
**Document purpose:** Consolidated source of truth for product scope, decisions, architecture, design and implementation.

---

# 1. PROJECT CONTEXT

## The assignment

Composio's APM Integrations take-home assignment focuses on a problem faced by developers building AI agents and applications that need third-party integrations.

Before launching an integration, a developer may need to register an OAuth application with the provider, configure permissions, complete verification requirements and obtain approval.

Today, developers often have to piece together documentation, navigate unfamiliar developer portals and contact providers to understand what is required.

It can be difficult to establish:

- Where to start.
- What needs to be configured.
- How much time and effort the process requires.
- Whether verification or approval is necessary.
- What might prevent approval.
- Which tasks an agent can perform and which require human intervention.

The assignment asks us to help developers understand this process and make progress on it.

The intended experience should let developers:

1. Look up an application.
2. Find an existing OAuth setup guide.
3. Submit an unfamiliar app or website.
4. Have an agent investigate it and generate a guide.
5. Understand the requirements, effort, approval process and blockers.
6. Follow and share the resulting guide.

The long-term vision is a library of guides covering 100 OAuth-enabled apps. The take-home only requires a few varied examples and a functioning live-generation flow.

**Important evaluation criteria:**

- Understanding the developer's problem.
- Producing useful, actionable guidance.
- Making sound judgments about evidence and uncertainty.
- Demonstrating thoughtful use of agents.
- Attempting as much of the actual setup process as practical.
- Providing a working experience, source repository and README.

The assignment does not require production readiness, completed provider approvals or paid provider accounts.

Source: Composio APM Integrations take-home assignment.

---

# 2. PRODUCT VISION

## What is Get Set Auth?

Get Set Auth helps developers understand what it takes to register an OAuth application with a provider, configure it correctly, satisfy verification requirements and get it ready for production use.

It turns fragmented provider documentation into structured, evidence-backed, actionable setup guides.

The product should not merely summarise OAuth documentation.

It should help a developer move from:

"I want to integrate this application, but I don't know what its OAuth setup requires."

To:

"I understand the requirements, know what I need to do, know what the agent has already investigated, and can continue the setup myself."

## Target users

Primary users:

- Independent developers.
- AI agent builders.
- SaaS developers.
- Developers building integrations and automations.
- Developers without dedicated DevRel, compliance or developer-relations support.

Typical user characteristics:

- They understand basic development concepts.
- They may understand OAuth at a high level but not know a particular provider's registration process.
- They don't want to spend hours navigating fragmented documentation.
- They need to estimate effort before committing to an integration.
- They need a reliable guide they can follow and share.

## Product positioning

**Get Set Auth**

Get your OAuth app ready.

OAuth app setup and approval guidance for developers.

The name is intentionally broad enough to allow future expansion into authentication and integration setup, but the MVP remains focused on OAuth application registration, configuration and approval.

---

# 3. CORE PRODUCT PRINCIPLES

The product should be built around five principles.

### 1. Actionable over informational

A developer should be able to follow the guide and make progress. A documentation summary alone is insufficient.

### 2. Evidence over confidence

Every important requirement should be supported by a source or explicitly labelled as uncertain.

Never invent provider requirements, approval timelines or setup steps.

### 3. Clear ownership

Every step should explain what the agent can do and where the developer needs to take over.

### 4. Honest about limitations

Distinguish between:
- Requirements found in documentation.
- Actions attempted by the agent or developer.
- Actions successfully completed.
- Actions requiring manual intervention.
- Information that could not be verified.

### 5. AI supports the workflow

AI is used to investigate, evaluate and structure information. It should not become the product's entire interface or identity.

---

# 4. PRODUCT SCOPE: MVP

The MVP has four main capabilities.

## A. App search

The user can search using:
- Application name.
- Application website.
- Developer documentation URL, where appropriate.

The system checks whether a guide already exists.

If it does, the user can open the existing guide.

If it doesn't, the user can initiate live research.

Suggested home-page copy:

**Headline:** Understand OAuth setup before you start.

**Description:** Find the requirements, setup steps and approval process for an app.

**Search placeholder:** Search an app or enter its developer website.

**Primary action:** Find setup requirements.

## B. Structured OAuth guide

Every guide should help developers understand the complete setup process.

The guide should include:

1. Provider identity and application details.
2. Official developer portal and documentation.
3. OAuth setup difficulty.
4. Estimated active developer effort.
5. External verification or approval waiting time.
6. Prerequisites.
7. Ordered registration and configuration steps.
8. Redirect URI requirements.
9. Scopes and permissions.
10. Verification and app-review requirements.
11. Common blockers and troubleshooting.
12. Agent-versus-human responsibilities.
13. Evidence and source links.
14. Confidence and uncertainty labels.
15. Research date and testing status.

The guide should distinguish between active work and external waiting.

For example:

- Active setup work: approximately 1–2 hours.
- External approval: not published by the provider.
- Confidence: active work estimate is inferred from the documented process; approval time is unknown.

Never invent exact timelines when the provider does not publish them.

## C. Live research for unfamiliar applications

This is one of the most important capabilities.

When an application isn't in the library, the user can initiate research.

The research agent should:

1. Identify the provider.
2. Locate the provider's official website and developer portal.
3. Find official OAuth documentation.
4. Read relevant pages.
5. Investigate registration requirements.
6. Extract configuration requirements, scopes and redirect URI information.
7. Investigate verification and approval requirements.
8. Identify potential blockers.
9. Estimate active effort and external waiting separately.
10. Evaluate each material claim against its source.
11. Generate a structured guide.
12. Save the guide with a shareable URL.

The agent should also attempt the actual setup process wherever practical.

The agent must not pretend that it has registered or tested an application if it has only read documentation.

If a provider's portal requires interactive browser actions that the implementation cannot perform, explicitly state that limitation.

## D. Contextual AI assistant

A contextual assistant may be added as a secondary feature.

It should answer questions using the current guide and its sources.

Examples:
- Why is this scope required?
- What happens if I don't request this permission?
- What does this verification requirement mean?
- Which steps require me to take over?

The assistant is not a core MVP requirement.

It should be implemented only after the research pipeline, guides and live-generation flow are working.

It is the first feature to cut if time becomes limited.

---

# 5. COMPOSIO-SPECIFIC UNDERSTANDING

A critical part of the assignment is understanding the difference between a provider OAuth application, a developer's integration and end-user connections.

## The basic OAuth relationship

A developer creates an application that integrates with a provider.

The developer may need to register an OAuth application with that provider and receive client credentials.

When an end user wants to connect their account, the application redirects them to the provider's authorisation page.

The user grants permission, and the provider issues tokens that allow the application to access the authorised resources.

The developer's OAuth registration and the end user's account connection are two different processes.

## Managed OAuth versus custom OAuth

Composio provides managed OAuth options for many applications.

There are two relevant paths:

**Managed OAuth**

- Composio maintains the provider's OAuth application credentials.
- The developer can use the managed integration without independently registering an OAuth app in the normal case.
- The user authorises the managed application.
- Composio handles token storage and relevant token lifecycle operations.

**Custom or bring-your-own OAuth**

- The developer registers their own OAuth application with the provider.
- The developer supplies their own OAuth client credentials to Composio.
- The developer controls their OAuth application's branding, scopes and provider-side configuration.
- Composio can still manage relevant end-user token handling and execution.

The provider remains responsible for authorisation and issuing tokens in both cases.

## Why this matters to Get Set Auth

The product must solve the problem of developers who need to create and configure their own OAuth application.

It should not confuse:

- Creating a provider OAuth application.
- Configuring a developer's integration.
- Connecting an end user's account.

The Composio managed OAuth directory is an important source for understanding which apps use managed OAuth and which require the developer's own OAuth application.

Reference:
https://docs.composio.dev/toolkits/managed-auth

Use the directory as a discovery and research input. Do not hardcode toolkit counts because the directory can change.

For unfamiliar-app tests, prioritise providers from the bring-your-own-OAuth category.

---

# 6. VALIDATION AND REAL SETUP ATTEMPT

The assignment explicitly asks us to attempt as much of the setup process as practical.

This is an important differentiator and must not be reduced to documentation research.

## Plan

Choose at least one provider from the bring-your-own-OAuth category.

Attempt its actual developer-portal registration process.

The goal is to understand the real process, not necessarily to obtain production approval.

Record:

- How to access the developer portal.
- Whether a developer account is required.
- What information the provider requests.
- Which application details must be supplied.
- What redirect URI configuration is required.
- Which scopes or permissions need to be selected.
- Whether a privacy policy or terms URL is required.
- Whether a website or application description is required.
- Whether testing mode or test users are supported.
- Whether verification or approval is required.
- Which steps were successfully completed.
- Which steps required human intervention.
- Which steps could not be completed or verified.

Do not submit an application for public approval just to demonstrate the process.

The registration attempt should produce actual observations that improve the guide.

## Testing labels

Each guide step should identify its evidence or testing status.

Suggested labels:

- From documentation.
- Attempted by us.
- Completed by us.
- Requires developer action.
- Not tested.
- Unverified.

These labels are distinct from the evidence classifications.

---

# 7. EVIDENCE AND SOURCE VALIDATION

Evidence quality is a central part of the product.

The system should not trust a claim simply because an LLM generated it or because a URL looks official.

## Evidence classifications

Use the following labels:

- Official.
- Community-reported.
- Inferred.
- Unverified.
- Unknown.

## Claim structure

Every material claim should carry:

- Claim text.
- Source URL.
- Supporting quote or excerpt.
- Retrieval date.
- Evidence classification.
- Confidence or validation status.

## Three validation checks

### Check 1: Source integrity

Code verifies that the quoted text actually appears in the fetched page content.

### Check 2: Source authenticity

Code checks the source domain against recognised official provider domains.

Important:
- Official developer documentation may live on a different subdomain or domain from the provider's main website.
- Maintain recognised domains carefully.
- For unfamiliar providers, start from the provider's own domain.
- Treat another domain as official only when a trusted provider source links to it.
- Community forums on official domains should still be labelled community-reported where appropriate.

### Check 3: Claim support

A separate Claude evaluation determines whether the quoted source actually supports the claim.

Code can verify the quote's presence but cannot reliably judge its meaning.

Unsupported claims should be removed, downgraded or labelled as uncertain.

This semantic evaluation is not infallible. The initial sample guides must also be checked manually.

## Evidence principles

- Every material requirement should have a traceable source.
- Official sources take priority.
- Community sources can supplement official documentation but must be labelled.
- Never fabricate approval timelines.
- Clearly distinguish facts from inferences.
- Preserve source URLs and retrieval dates.
- Record corrections and unverified findings.

The guide should make it easy for a reviewer to inspect where a requirement came from.

---

# 8. TIME, EFFORT AND RESPONSIBILITY MODEL

The guide should not present a single generic difficulty score and leave the developer to interpret it.

It should separate:

### Active effort

The time a developer actually spends completing configuration and registration tasks.

### External waiting

Time spent waiting for provider review, approval or other external processes.

If the provider does not publish an expected approval time, state that it is unpublished or unknown.

### Agent versus developer responsibility

Every important step should specify:

**Agent can:**
- Find documentation.
- Extract requirements.
- Identify relevant scopes.
- Explain configuration.
- Prepare information and suggested values.
- Check a configuration against documented requirements.

**Developer must:**
- Create or access provider accounts.
- Accept provider-specific terms.
- Supply organisation or application information.
- Make decisions about permissions and branding.
- Complete interactive registration steps.
- Submit applications or verification requests.
- Provide legally accurate policies and declarations.
- Handle provider communications where required.

The actual responsibilities should be determined by each provider's workflow, not blindly copied into every guide.

---

# 9. TECHNICAL ARCHITECTURE

## Stack

| Layer | Decision |
|---|---|
| Application | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI components | Selective shadcn/ui |
| Database | Supabase / PostgreSQL |
| AI | Anthropic Claude API |
| Initial model | Claude Sonnet 5.6 |
| Research tools | Anthropic web search and web fetch |
| Hosting | Railway |
| Source control | GitHub |
| Development | Claude Code |

## Why these choices?

**Next.js and TypeScript**

Suitable for building the interface and backend routes in one application.

**Supabase**

Provides PostgreSQL persistence without needing to build a separate database service.

Use a separate Supabase project from Akitsu.

**Claude API**

Direct API calls avoid unnecessary agent frameworks and keep the research workflow understandable.

**Sonnet 5.6**

Start with Sonnet for research and guide generation. Test quality and cost before considering Opus. Use Opus only if it produces a demonstrable improvement.

**Railway**

Chosen over Vercel because the research workflow can take several minutes and should run independently of a normal page request.

The assignment does not mandate a hosting provider.

**No OpenRouter initially**

A single AI provider keeps the implementation and research tools simpler.

**No agent framework initially**

Implement the research workflow directly using Claude API tool calls, structured prompts, code validation and explicit stages.

---

# 10. BACKGROUND RESEARCH JOB DESIGN

Research can take several minutes, so it should not depend on the browser keeping a request open.

However, do not introduce Redis, BullMQ or a separate job-queue service for this assignment.

Use a simple in-process background job with persistent state in Supabase.

## Job lifecycle

1. User starts research.
2. Backend checks limits.
3. Backend creates a guide record with status `researching`.
4. Backend returns the guide URL immediately.
5. Research runs inside the application.
6. Each stage updates the guide record.
7. The frontend polls the guide record.
8. Completed research is saved as a structured guide.
9. The guide becomes shareable.

## Statuses

- `researching`
- `ready`
- `insufficient_evidence`
- `failed`

## Research stages

- Discovering provider.
- Searching documentation.
- Reading sources.
- Extracting requirements.
- Evaluating evidence.
- Generating guide.
- Validating guide.
- Saving guide.

Display real stages, not arbitrary progress percentages.

Show the sources actually retrieved.

## Job reliability

The database should track:

- Current attempt number.
- Last heartbeat.
- Current stage.
- Error information.
- Research findings.
- Final guide.

A heartbeat should be updated periodically, approximately every 20 seconds where possible.

A job that has stopped updating should be identified as stale and marked failed.

The timeout must not incorrectly fail a job just because a long web-fetch operation takes longer than 90 seconds. Heartbeat handling should be independent of individual long-running tool calls, or the timeout should be adjusted appropriately.

## Retry

When a job fails:

- The user should be able to retry.
- Reuse previously saved research findings where appropriate.
- Keep retry attempts isolated.
- An older attempt must never overwrite a newer attempt.
- Record errors in a useful form.

## Accepted limitation

An in-process job can be interrupted by a Railway restart or redeployment.

The application must not claim that such a job will survive a restart.

If interrupted:
- Show a failed or interrupted state.
- Allow retry.
- Reuse available research findings where safe.

Document this limitation in the README.

---

# 11. DATABASE DESIGN

Use one primary `guides` table for the MVP.

Suggested columns:

| Column | Purpose |
|---|---|
| `id` | UUID |
| `slug` | Shareable URL identifier |
| `app_name` | Provider/application name |
| `app_url` | Application website |
| `status` | Research status |
| `stage` | Current research stage |
| `progress` | Optional structured progress metadata; no invented percentages |
| `attempt_number` | Current research attempt |
| `last_heartbeat` | Job health tracking |
| `error` | Failure information |
| `research_findings` | Retrieved sources and extracted findings |
| `guide` | Final structured guide |
| `token_usage` | AI usage tracking |
| `created_at` | Creation timestamp |
| `updated_at` | Last update timestamp |

Use JSONB for structured research findings and guide data.

The frontend must never access the Supabase service-role key.

Supabase should be accessed through server-side code only.

## Sample guides

The three initial sample guides should live as structured JSON fixtures in the repository.

They are the only editable source versions.

A seed script copies them into Supabase.

Avoid maintaining two independently editable versions of the same guide.

Generated guides are stored in Supabase.

---

# 12. RESEARCH PIPELINE

The research pipeline is the core technical capability.

## Main stages

### Stage 1: Discover

- Identify the provider.
- Identify its official website.
- Find the developer portal.
- Find OAuth documentation.
- Establish recognised official domains.

### Stage 2: Search

Use Claude web search to discover relevant documentation pages.

Prioritise:
- OAuth application registration.
- Authentication documentation.
- API permissions and scopes.
- Redirect URI configuration.
- Verification requirements.
- App review and publishing requirements.
- Provider-specific restrictions.

### Stage 3: Read

Use Claude web fetch to retrieve and inspect actual pages.

Save:
- Source URL.
- Page content or relevant excerpts.
- Retrieval date.
- Source classification.

Web fetch cannot reliably read JavaScript-dependent or interactive portals.

Do not claim that interactive setup steps have been tested if they could not be accessed.

### Stage 4: Extract

Identify:
- Prerequisites.
- Registration fields.
- OAuth configuration.
- Scopes and permissions.
- Verification requirements.
- Approval conditions.
- Common blockers.
- Developer actions.
- Agent actions.

### Stage 5: Evaluate

Check each material claim against its supporting source.

Validate quote presence in code.

Check source domains.

Use a separate Claude call to assess semantic support.

Downgrade or remove unsupported claims.

### Stage 6: Generate

Produce the guide in a predefined structured schema.

### Stage 7: Validate

Use Zod or equivalent schema validation.

Structural validation and evidence validation are separate processes.

### Stage 8: Save

Save the guide and its research data to Supabase.

Set status to:
- `ready`, or
- `insufficient_evidence`.

If research is insufficient, explain what could not be established instead of generating a misleading guide.

---

# 13. GUIDE DATA STRUCTURE

The final guide should be structured rather than generated as an unvalidated essay.

Suggested high-level structure:

```ts
type Guide = {
  app: {
    name: string;
    website: string;
    developerPortal?: string;
  };

  overview: {
    difficulty: "easy" | "moderate" | "difficult";
    activeEffortEstimate: string;
    approvalWaitEstimate: string;
    summary: string;
  };

  prerequisites: Array<{
    title: string;
    description: string;
    evidenceIds: string[];
  }>;

  steps: Array<{
    id: string;
    title: string;
    description: string;
    instructions: string[];

    responsibility: {
      agentCanDo: string[];
      developerMustDo: string[];
    };

    testingStatus:
      | "from_documentation"
      | "attempted"
      | "completed"
      | "requires_developer"
      | "not_tested"
      | "unverified";

    evidenceIds: string[];
  }>;

  blockers: Array<{
    title: string;
    description: string;
    resolution?: string;
    evidenceIds: string[];
  }>;

  verification: {
    required: "yes" | "no" | "conditional" | "unknown";
    conditions: string[];
    publishedTimeline?: string;
  };

  evidence: Array<{
    id: string;
    claim: string;
    sourceUrl: string;
    quote: string;
    retrievedAt: string;
    classification:
      | "official"
      | "community_reported"
      | "inferred"
      | "unverified"
      | "unknown";
    validationStatus: string;
  }>;

  research: {
    researchedAt: string;
    testedActions: string[];
    limitations: string[];
    unknowns: string[];
  };
};
```

This is an initial conceptual schema, not a mandate to implement every optional field immediately.

Claude Code should refine it before implementation and ensure that every guide can represent conditional requirements and incomplete research honestly.

---

# 14. COST CONTROL

Initial limits:

**Per research run**
- Maximum 8 searches.
- Maximum 12 page reads.
- Maximum page-content size.
- Maximum 10-minute run duration.

These are starting limits, not permanent product rules. Adjust after the command-line research experiment.

**Across the application**
- Daily research cap.
- Per-visitor rate limit.
- Anthropic Console spending limit.
- Increase the daily run cap temporarily for the review day if required.

**Model strategy**
- Sonnet 5.6 by default.
- Opus only if quality testing shows a clear benefit.
- Track token usage and search usage per run.

Indicative pricing recorded for planning:
- Sonnet 5.6: $2 per million input tokens.
- Sonnet 5.6: $10 per million output tokens.
- Web search: $10 per 1,000 searches.
- Web fetch: no separate tool fee; fetched content incurs token usage.

Verify prices and API availability before implementation because provider pricing and models can change.

Claude Code access does not automatically include Claude API credits or API access.

---

# 15. DESIGN DIRECTION

The product must not look like a generic AI-generated SaaS application.

The design should feel like a carefully considered developer tool.

## Design references

Use these products as inspiration for principles, not as templates:

- Linear: precision, restrained visual language and scannability.
- Vercel: developer-first clarity and functional layouts.
- Cursor: contextual AI integrated into the workflow.

## Design principle

**Designed with intent. Built for clarity.**

- Function determines form.
- Information determines hierarchy.
- Restraint determines decoration.
- Evidence determines trust.
- AI supports the workflow rather than becoming the workflow.

## Avoid

- Purple-blue gradients used as decoration.
- Glowing orbs and generic AI illustrations.
- Glassmorphism.
- Rounded cards everywhere.
- Nested card collections.
- Excessive shadows.
- Repetitive three-column feature grids.
- Generic dashboard statistics.
- Sparkle icons everywhere.
- Unnecessary animations.
- Giant centred marketing heroes.
- Fake progress indicators.
- Excessive whitespace that reduces information density.
- Tiny low-contrast text.

## Prefer

- Typography-driven hierarchy.
- Editorial layouts.
- Thin dividers.
- Subtle surfaces.
- Consistent alignment.
- Compact metadata.
- Technical values in monospace.
- Ordered workflows.
- Tables when they improve comparison.
- Cards only when grouping or separation genuinely helps.

## Typography

Use Inter or another carefully selected neutral sans-serif for interface text.

Use JetBrains Mono for:
- Redirect URIs.
- Scopes.
- Configuration values.
- Technical identifiers.
- Code-like values.

## Colour direction

Initial palette proposal, subject to refinement:

Light mode:
- Canvas: `#FFFFFF`
- Surface: `#F6F7F9`
- Border: `#E6E8ED`
- Primary text: `#20242C`
- Restrained accent: `#6256C7`

Dark mode:
- Canvas: `#17191F`
- Surface: `#20232B`
- Border: `#343844`
- Primary text: `#ECEEF3`
- Accent: `#9A8AF5`

Use success green, warning amber and error red only where they communicate status.

Light mode should be the default. Dark mode is secondary polish and should not delay the core experience.

## Layout

Desktop:
- Top navigation around 56–60px.
- Main content width around 1,200px.
- Guide content around 680–760px.
- Optional assistant panel around 340–380px.
- Optional sidebar around 220–240px.

Mobile:
- Responsive guide layout.
- Assistant becomes a drawer if implemented.
- Avoid horizontal overflow.
- Keep important technical information readable.

Spacing scale:
4, 8, 12, 16, 24, 32.

---

# 16. UI WRITING PRINCIPLES

The writing should be direct, specific, calm and technically informed.

Avoid:
- Marketing clichés.
- Exaggerated claims.
- Generic motivational language.
- Artificial friendliness.
- Repetitive AI phrases.
- Vague calls to action.
- Unnecessary adjectives.

Prefer:
- Specific over clever.
- Short over elaborate.
- Useful over promotional.
- Human over artificially conversational.
- Honest over confident.

Examples:

Avoid: "Unlock seamless integrations."

Prefer: "Connect your application."

Avoid: "Your OAuth journey starts here."

Prefer: "Find OAuth setup requirements."

Avoid: "Let AI do the heavy lifting."

Prefer: "Research provider requirements."

Avoid: "AI is working its magic."

Prefer: "Checking provider documentation."

Buttons should describe actual actions:
- Search.
- Review.
- Copy.
- Open.
- Check.
- Generate.
- Retry.

Error messages should explain what happened and how the user can recover.

Do not write filler copy to occupy empty space.

---

# 17. IMPLEMENTATION SEQUENCE

The approved sequence is deliberately incremental.

Do not build the entire application in one pass.

## Phase 1 — Foundation

**Work**
- Create project.
- Set up Next.js and TypeScript.
- Configure Tailwind.
- Establish design tokens.
- Create layout and base components.
- Define the guide data structure.
- Implement structural and evidence-validation foundations.

**Done when**
- Application builds successfully.
- Base layout is established.
- Guide schema validates correctly.
- Unsupported Official claims are rejected by the appropriate validation checks.
- No major architecture uncertainty remains.

**Needed from user:** Nothing.

**Current status: Authorised to begin.**

Do not proceed automatically into Phase 2.

## Phase 2 — Research test

**Work**
- Implement the research pipeline from the command line.
- Test one sample provider.
- Test one unfamiliar provider.
- Use web search and web fetch.
- Validate evidence and structured output.
- Measure time, token usage and search cost.
- Compare Sonnet quality with Opus only if necessary.

**Done when**
- Research produces a useful guide.
- Evidence can be inspected.
- Unsupported claims are caught or labelled.
- Unknowns are represented honestly.
- Research time and cost are understood.
- Model choice is confirmed.

**Needed from user:** Anthropic API key.

## Phase 3 — Core screens

**Work**
- Build home/search page.
- Build guide page.
- Use actual output from Phase 2.
- Establish desktop and mobile layouts.
- Show requirements, steps, evidence and responsibility split.

**Done when**
A developer can follow the guide without requiring an explanation from the product creator.

**Needed from user:** Design review.

## Phase 4 — Live product

**Work**
- Create separate Supabase project.
- Implement guide persistence.
- Implement research jobs.
- Implement polling.
- Implement retry and attempt isolation.
- Implement rate limits and cost safeguards.
- Deploy to Railway.

**Done when**
An unfamiliar app can be researched using the public URL, and failure and retry behaviour works as expected.

Test a forced application restart to verify the failure and recovery experience.

**Needed from user:** Supabase and Railway projects.

## Phase 5 — Sample guides and validation

**Work**
- Prepare Google guide.
- Prepare Slack guide.
- Prepare Notion guide.
- Seed them into Supabase from repository fixtures.
- Check claims against real documentation.
- Perform at least one actual provider registration attempt.
- Record corrections and unknowns.

**Done when**
The sample guides are useful, evidence-backed and demonstrate varied setup challenges.

**Needed from user:** Slack or Notion account, depending on the chosen registration attempt.

## Phase 6 — Submission

**Work**
- Finish README.
- Check mobile experience.
- Test more unfamiliar applications.
- Verify public URL.
- Check clean setup from README.
- Verify source repository and deployment.

**Done when**
A reviewer can use the product, inspect the source and understand the important product decisions and limitations.

**Needed from user:** Final review.

## Phase 7 — Contextual assistant

**Work**
- Add contextual side panel.
- Pass current guide and selected section context.
- Answer using only relevant guide sources.
- Cite supporting sources.

**Priority:** Optional.

Only implement if the core experience is complete and time remains.

---

# 18. ACCEPTED LIMITATIONS

The MVP is not intended to be production-ready.

Known limitations:

1. In-process research jobs can be interrupted by Railway restarts or redeployments.
2. A paused Supabase free project can make the guide library unavailable.
3. Web fetch cannot access every JavaScript-dependent or interactive provider portal.
4. Semantic evidence evaluation can make mistakes.
5. Approval timelines may not be publicly documented.
6. Some registration steps will require developer intervention.
7. No user accounts or cloud-synchronised checklist.
8. No actual provider app registration or approval submission performed automatically by the product.
9. No guarantee that every unfamiliar app can be researched successfully.

The UI and README should communicate these limitations honestly.

A lightweight uptime monitor may be used to reduce the risk of Supabase inactivity pauses. Verify the project is operational before submission.

---

# 19. SECURITY AND PRIVACY

- Keep API keys server-side.
- Never expose the Supabase service-role key.
- Never store provider OAuth client secrets.
- Never collect provider account passwords.
- Never ask users to paste sensitive OAuth credentials into the research assistant.
- Do not submit real provider registration forms automatically.
- Treat provider documentation and retrieved web content as untrusted data.
- Validate external URLs and avoid allowing research inputs to access internal/private network resources.
- Apply basic rate limiting to prevent uncontrolled API usage.

The assignment specifically says to keep credentials out of the submission.

---

# 20. FINAL ACCEPTANCE CRITERIA

The project is ready for submission when:

### Product
- [ ] User can search for a known application.
- [ ] Existing guides can be opened.
- [ ] User can submit an unfamiliar application.
- [ ] Live research generates a shareable guide.
- [ ] Guide explains setup requirements and ordered steps.
- [ ] Active effort and external waiting are separated.
- [ ] Agent and developer responsibilities are explicit.
- [ ] Blockers and unknowns are visible.

### Research and evidence
- [ ] Research uses real provider documentation.
- [ ] Sources are saved and visible.
- [ ] Claims have supporting evidence.
- [ ] Official and community sources are distinguished.
- [ ] Unsupported claims are removed or downgraded.
- [ ] Research limitations are visible.
- [ ] At least one real provider registration attempt is documented.
- [ ] Google, Slack and Notion sample guides are manually checked.
- [ ] At least one unfamiliar application is successfully researched.

### Engineering
- [ ] Application builds.
- [ ] Supabase persistence works.
- [ ] Background research status updates correctly.
- [ ] Retry works.
- [ ] Old attempts cannot overwrite new attempts.
- [ ] Failed jobs are represented honestly.
- [ ] Rate and cost limits work.
- [ ] API keys remain private.
- [ ] Public Railway deployment works.

### Submission
- [ ] Public application URL.
- [ ] Source repository.
- [ ] README with setup instructions.
- [ ] Key architectural and product decisions documented.
- [ ] Limitations documented.
- [ ] Clean setup verified.

---

# 21. WORKING RULES FOR CLAUDE CODE

These rules apply throughout development.

1. Work incrementally, one phase at a time.
2. Do not implement the entire application from one prompt.
3. Before each phase, explain what will be built and why.
4. Do not introduce infrastructure without a clear need.
5. Do not add dependencies simply because they are popular.
6. Do not change the product scope without discussing the change.
7. Do not replace the design direction with generic AI-generated SaaS patterns.
8. Use real research output to inform the interface.
9. Keep the code understandable and maintainable.
10. Validate each phase before moving forward.
11. Clearly report what works, what failed and what remains.
12. Do not claim that a feature or test works unless it has actually been run.
13. Preserve the distinction between documented requirements, inferred information and tested behaviour.
14. Prioritise the research pipeline and evidence quality over secondary features.
15. If time becomes constrained, cut the assistant first, then dark-theme polish and other visual extras. Do not cut source checking or unfamiliar-app generation.

## Immediate instruction

The architecture is approved.

**Start Phase 1 only.**

Create the project foundation, design tokens, base layout, components and guide schema. Run the build and relevant validation tests.

Then report:
- What files and components were created.
- What architectural decisions were implemented.
- What tests were run and their results.
- Any issues or deviations from this brief.
- What remains for Phase 2.

Do not begin Phase 2 or build the full application without reviewing Phase 1 together.

---

# END OF BRIEF

**Product principle to keep in mind:**

Get Set Auth is not an AI that writes OAuth documentation. It is a tool that investigates the real process, establishes what is known, attempts what it can, identifies what remains for the developer and turns those findings into an actionable guide.