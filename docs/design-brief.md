# GET SET AUTH — UI/UX LAYOUT & COMPOSITION BRIEF

## 1. Overall design direction

Get Set Auth should look and behave like a thoughtfully designed developer workbench.

The interface should feel functional, precise, structured and information-rich without becoming visually dense or overwhelming.

We are not trying to build another generic SaaS dashboard or AI chatbot with a search bar. We are building a focused tool that helps developers understand and navigate a complicated technical process.

The design should communicate that the product understands the problem it is solving.

**Core design philosophy: Designed with intent. Built for clarity.**

The layout should be driven by the information and tasks the user needs to complete, rather than by conventional SaaS design patterns.

- Function determines form.
- Information determines hierarchy.
- Content determines composition.
- Evidence determines trust.
- AI supports the workflow rather than becoming the workflow.

## 2. Design inspirations and references

Use the following products as references for their layout, composition and interaction principles. Do not copy their interfaces literally.

### Linear — Primary reference for layout and visual discipline

Reference: https://linear.app

What to take from Linear:
- Excellent information hierarchy.
- Clean, restrained layouts.
- Precise alignment and spacing.
- Typography-led organisation.
- Subtle borders and separators instead of excessive cards.
- Dense information presented in a readable way.
- Minimal navigation that doesn't compete with the main content.
- Small, purposeful interactions.

The interface should have Linear's sense of precision and intentionality.

### Vercel — Developer-first information architecture

Reference: https://vercel.com

What to take from Vercel:
- Clear navigation and page structure.
- Technical information presented without unnecessary decoration.
- Functional layouts that prioritise the actual task.
- Good use of whitespace and alignment.
- Clear separation between primary content and secondary information.
- Developer-oriented terminology and presentation.

The product should feel like a serious tool built for developers, not a consumer-facing application.

### Cursor — Contextual AI interaction

Reference: https://cursor.com

What to take from Cursor:
- AI should be available within the user's current workflow.
- Contextual assistance should understand what the user is looking at.
- AI should not take over the entire screen.
- Primary work should remain visible while assistance is available.
- One consistent assistant experience should serve different contexts.

The assistant should behave like an integrated capability, not a separate chatbot product.

### Overall inspiration

The intended combination is:

- Linear's precision and visual discipline.
- Vercel's developer-first clarity.
- Cursor's contextual AI interaction.

The final product should have its own visual identity and information architecture.

---

## 3. Overall layout philosophy

Use a restrained, structured, editorial approach.

The interface should rely on:
- Clear alignment.
- Strong typography hierarchy.
- Consistent spacing.
- Thin dividers.
- Subtle surface separation.
- Well-organised information sections.
- Compact metadata.
- Meaningful grouping.

Do not place every piece of information inside a card.

Use cards only when they genuinely help distinguish independent content or actions.

Prefer a well-composed page with clear sections over a dashboard made up of multiple floating cards.

The interface should feel like a combination of a developer documentation tool, a technical research workbench and a guided setup workspace.

## 4. Navigation and application shell

Use a simple, restrained top navigation.

The top bar should be approximately 56–60px high.

It should contain:
- Get Set Auth wordmark.
- A small number of primary navigation items, if necessary.
- A way to return to app search.
- Optional theme control.
- Minimal secondary actions.

Avoid a large marketing-style navigation bar.

A persistent left sidebar is not necessary on the homepage. The product has a focused workflow, and navigation should not consume unnecessary screen space.

On guide pages, a compact contents sidebar may be useful if the guide is long enough to justify it.

The application shell should remain consistent across the homepage, research view and guide pages.

## 5. Homepage composition

The homepage should be intentionally simple.

The primary purpose is to help a developer find an application and understand its OAuth setup requirements.

Suggested composition:

1. Compact top navigation.
2. Main content area with a clear headline.
3. Short explanatory sentence.
4. Prominent search input.
5. Search action.
6. Small section showing available or recently added guides.

The search area should be the primary focus.

Suggested headline:

"Understand OAuth setup before you start."

Suggested description:

"Find the requirements, setup steps and approval process for an app."

Search placeholder:

"Search an app or enter its developer website."

Primary button:

"Find setup requirements."

Do not turn the homepage into a marketing landing page.

Avoid:
- Giant hero illustrations.
- Decorative gradients.
- Repetitive feature grids.
- Large promotional sections.
- Unnecessary testimonials or statistics.
- Generic AI-themed visuals.

The homepage should feel closer to a focused search interface for a technical resource library.

## 6. Search results and application discovery

Search results should be compact and easy to scan.

Each result should communicate:
- Application name.
- Provider.
- Whether a guide exists.
- Whether it is a ready-to-use guide or requires live research.

Avoid oversized result cards.

Use a simple list or compact rows with clear typography and subtle separators.

When an application does not have an existing guide, make the next action obvious:

"Research this application."

Do not make users navigate through multiple screens to initiate research.

## 7. Research-in-progress composition

Research should have its own focused workspace.

When the user submits an unfamiliar application, take them to a guide URL immediately.

The page should communicate that research is taking place while preserving the structure of the eventual guide.

Suggested composition:

- Application name and URL.
- Research status.
- Current research stage.
- Activity or source list.
- Short explanation of what is happening.
- Clear indication of retrieved documentation.

Research stages should be presented as an ordered activity sequence:

1. Identifying provider.
2. Searching documentation.
3. Reading sources.
4. Extracting requirements.
5. Evaluating evidence.
6. Generating guide.
7. Validating output.

Show the actual research activity and sources discovered.

Do not use arbitrary percentage-based progress indicators.

Avoid:
- Large animated AI symbols.
- Glowing effects.
- Fake progress bars.
- Generic messages such as "AI is thinking."
- Excessive motion.

The experience should resemble a technical research process rather than a chatbot generating a response.

## 8. OAuth guide page — The most important view

The guide page is the core product experience.

It should be designed as a readable, structured technical document rather than a dashboard.

Suggested desktop composition:

- Compact application navigation at the top.
- Optional contents sidebar on the left.
- Main guide content in the centre.
- Optional contextual assistant panel on the right.

The main content should occupy the majority of the available space.

The guide should be readable from top to bottom without excessive visual interruptions.

### Guide header

Display:
- Application name.
- Provider identity.
- Application website.
- Research date.
- Guide status.
- Difficulty.
- Active effort estimate.
- External approval waiting-time estimate.

Keep metadata compact and organised.

Avoid turning every metadata field into a separate card.

### Guide body

Use clear, hierarchical sections:

1. Overview.
2. Prerequisites.
3. OAuth application registration.
4. Configuration requirements.
5. Redirect URI and scopes.
6. Verification and approval.
7. Common blockers.
8. Testing and limitations.
9. Sources and evidence.

Use numbered steps for sequential tasks.

Use tables for comparisons or structured technical requirements when they improve readability.

Use monospace formatting for:
- Redirect URIs.
- Scopes.
- Technical identifiers.
- Configuration values.

Technical values should have convenient copy actions.

### Guide contents navigation

For longer guides, use a compact sticky contents sidebar.

It should help users jump between sections without dominating the layout.

Keep the navigation lightweight and text-based.

Do not use a large collection of icons or nested cards.

## 9. Individual setup-step composition

Each setup step should have a consistent internal structure.

A developer should be able to understand:

- What needs to be done?
- Why is it necessary?
- Where should they do it?
- What can the agent do?
- What must the developer do?
- What evidence supports the requirement?
- Has this step actually been tested?

Use a clear visual hierarchy.

For example:

**Configure redirect URI**

`https://yourapp.com/auth/callback`

**Instructions**
Enter the callback URL in the provider's OAuth application configuration.

**Agent can**
Identify the required callback format from provider documentation.

**Developer must**
Enter and save the URL in the provider's developer portal.

**Evidence**
Official provider documentation.

**Testing**
Found in documentation. Not attempted.

The agent-versus-developer distinction should be integrated into each step rather than buried in a separate generic section.

Do not create a card for every single subsection. Use labels, dividers and typography to structure the content.

## 10. Evidence and sources layout

Evidence is a central part of the product and must be easy to inspect.

Do not hide all references in a footnote section at the bottom.

Show source references near the requirements they support.

Use compact source indicators with clear classifications:

- Official.
- Community-reported.
- Inferred.
- Unverified.
- Unknown.

A user should be able to open the original source and inspect the relevant supporting excerpt.

The source interface should feel closer to technical documentation citations than generic AI answer citations.

Prioritise traceability and readability over decorative badges.

## 11. Contextual assistant layout

The assistant is secondary and should not dominate the guide.

On desktop:
- Use a collapsible right-side panel.
- Keep the guide visible.
- Use the current guide and selected section as context.
- Maintain one shared assistant rather than multiple chat interfaces.

On mobile:
- Use a drawer or full-screen overlay.
- Preserve the user's place in the guide.

Assistant entry points should be contextual:

- Explain this requirement.
- Common mistakes.
- Why is this scope required?
- Ask about this section.

Avoid:
- A large chat interface on the homepage.
- A persistent floating chatbot that obscures content.
- Multiple assistant panels.
- Decorative AI branding.
- Generic prompts unrelated to the current guide.

The assistant should feel like an integrated tool available when the user needs clarification.

The assistant is an optional later phase and must not delay the core product.

## 12. Responsive behaviour

The desktop experience is the primary design target, but the application must remain usable on mobile.

Desktop:
- Main guide content remains central.
- Optional side navigation and assistant can coexist when screen width permits.
- Maintain readable line lengths.

Tablet:
- Reduce secondary panel widths.
- Allow the assistant to collapse.
- Preserve the main guide content.

Mobile:
- Remove persistent sidebars.
- Use a compact top navigation.
- Keep the guide in a single-column layout.
- Convert the assistant to a drawer.
- Ensure technical values can be copied.
- Ensure inline actions remain accessible without hover.
- Avoid horizontal scrolling.

The mobile experience should preserve the same information hierarchy, not simply shrink the desktop interface.

## 13. Interaction and component principles

Use interactions only when they help the developer complete a task.

Preferred interactions:
- Copy technical values.
- Open original documentation.
- Expand supporting details.
- Jump to guide sections.
- Retry failed research.
- Open contextual assistance.
- Mark a setup step as completed.

Inline actions should appear on hover and keyboard focus on desktop.

On touch devices, important actions should be visible without requiring hover.

Use consistent component behaviour across all guide sections.

Avoid excessive animation and unnecessary transitions.

## 14. What the interface must avoid

Do not allow the application to fall into generic AI-generated SaaS design patterns.

Specifically avoid:

- Giant centred marketing hero sections.
- Decorative purple-blue gradients.
- Glowing AI orbs.
- Glassmorphism.
- Rounded cards everywhere.
- Nested card collections.
- Excessive shadows.
- Repetitive three-column feature grids.
- Generic dashboard statistics.
- Sparkle icons everywhere.
- Large decorative illustrations.
- Fake research progress.
- Unnecessary animation.
- Overly enthusiastic AI copy.
- Excessive whitespace.
- Tiny low-contrast text.
- Unnecessary visual complexity.

Do not add visual elements just to make the page look fuller.

Every component should have a reason to exist.

## 15. Final design intent

Get Set Auth should feel like a specialised developer workbench for understanding and completing OAuth application setup.

It should combine:
- The precision and compositional discipline of Linear.
- The developer-first clarity of Vercel.
- The contextual AI interaction model of Cursor.

The final interface should be calm, structured, technical and purposeful.

It should make complex information easier to navigate without making the experience feel artificially sophisticated.

**The most important design principle: The interface should make complex work feel manageable, not make a simple task look sophisticated.**