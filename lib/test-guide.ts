// "Example" is an invented provider. Nothing here describes a real one.
const official = () => ({
  label: "official",
  support: [{ sourceId: "docs", quote: "Register an app to get a client ID." }],
  note: null as string | null,
});

export const guide = () => ({
  schemaVersion: 1,
  slug: "example",
  appName: "Example",
  website: "https://example.com",
  developerPortal: "https://developers.example.com",
  oauthDocs: null,
  summary: "Register an app, then request review for public use.",
  mainBlockerId: "review" as string | null,
  responsibilitySummary: {
    agent: "Drafts the app manifest and checks redirect URIs.",
    developer: "Signs in, creates the app and submits it for review.",
  },
  difficulty: { level: "medium", reason: "Public use needs a review." },
  researchedAt: "2026-12-23T10:00:00Z",
  prerequisites: [{ text: "A developer account", evidence: official() }],
  readyToUse: {
    status: "available",
    items: [
      {
        kind: "app_manifest",
        title: "App manifest",
        instructions: "Paste this when creating the app.",
        format: "json",
        content: '{"name":"Example app"}',
        evidence: official(),
      },
    ],
  },
  steps: [
    {
      id: "register-app",
      title: "Register the app",
      description: "Create an app in the developer portal.",
      effort: {
        types: ["setting"],
        reason: "You fill in a form.",
        needs: "You have an account.",
      } as { types: string[]; reason: string; needs: string; dependsOn?: string },
      responsibility: {
        developer: "Sign in and create the app." as string | null,
        agent: null as string | null,
      },
      values: [{ label: "Redirect URI", value: "https://app.test/callback" }],
      claims: [{ text: "Registration is self-serve", evidence: official() }],
      testingStatus: { status: "documentation_only" },
    },
  ],
  scopes: [
    {
      name: "read:items",
      purpose: "Read items",
      requirement: "required",
      sensitivity: "standard",
      evidence: official(),
    },
  ],
  verification: [
    {
      condition: "The app is offered to other organisations",
      required: "yes",
      submission: ["Privacy policy URL"],
      wait: { status: "estimate", minDays: 3, maxDays: 10, evidence: official() },
      evidence: official(),
    },
  ],
  blockers: [
    {
      id: "review",
      title: "Public use needs a review",
      detail: "Other organisations cannot install the app until it is approved.",
      resolution: "Submit the app before launch." as string | null,
      evidence: official(),
    },
  ],
  sources: [
    {
      id: "docs",
      url: "https://developers.example.com/oauth",
      title: "OAuth",
      kind: "official",
      retrievedAt: "2026-12-23T10:00:00Z",
    },
    {
      id: "forum",
      url: "https://forum.test/thread",
      title: "Review took a week",
      kind: "community",
      retrievedAt: "2026-12-23T10:00:00Z",
    },
  ],
  checkRecord: {
    checked: [
      {
        statement: "Registration is self-serve",
        method: "source",
        checkedAt: "2026-12-23T10:00:00Z",
      },
    ],
    corrected: [
      {
        before: "Review takes a day",
        after: "Review takes 3 to 10 days",
        reason: "The provider's page gives a range.",
      },
    ],
    unverified: [
      { statement: "Reviews are faster in January", reason: "One forum post." },
    ],
  },
});

/** Text of each retrieved page, by source id. */
export const pages = {
  docs: "OAuth. Register an app to get a\n  client ID. Then add a redirect URI.",
  forum: "My review took a week.",
};

export const recognisedDomains = ["example.com"];

export type Draft = ReturnType<typeof guide>;
