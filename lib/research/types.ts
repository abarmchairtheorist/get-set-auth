import { z } from "zod";

export const TOPICS = [
  "prerequisites",
  "registration",
  "configuration",
  "credentials",
  "redirect_uri",
  "scopes",
  "verification",
  "approval_time",
  "distribution",
  "restriction",
  "ready_to_use",
] as const;

export type Topic = (typeof TOPICS)[number];

export type Provider = {
  name: string;
  slug: string;
  website: string;
  /** Set by us when a run starts. Never taken from model output. */
  domains: string[];
};

export type Page = {
  id: string;
  url: string;
  title: string;
  text: string;
  retrievedAt: string;
  kind: "official" | "community";
};

export type Claim = {
  id: string;
  topic: Topic;
  text: string;
  quote: string;
  pageId: string;
};

export type RejectedClaim = Claim & { reason: string };

export type CheckedClaims = {
  kept: Claim[];
  rejected: RejectedClaim[];
  corrected: { before: string; after: string; reason: string }[];
};

/** What the model returns when it writes a guide. It cites claims by id only. */
const claimIds = z.array(z.string());

export const DraftSchema = z.object({
  summary: z.string(),
  developerPortal: z.string().nullable(),
  oauthDocs: z.string().nullable(),
  difficulty: z.object({
    level: z.enum(["low", "medium", "high", "unknown"]),
    reason: z.string(),
  }),
  agentSummary: z.string(),
  developerSummary: z.string(),
  prerequisites: z.array(z.object({ text: z.string(), claimIds })),
  readyToUse: z.array(
    z.object({
      kind: z.enum(["prefilled_link", "app_manifest"]),
      title: z.string(),
      instructions: z.string(),
      /** The link itself, or the manifest as JSON. */
      value: z.string(),
      claimIds,
    }),
  ),
  steps: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      minMinutes: z.int(),
      maxMinutes: z.int(),
      effortAssumption: z.string(),
      developer: z.string().nullable(),
      agent: z.string().nullable(),
      values: z.array(z.object({ label: z.string(), value: z.string() })),
      claimIds,
    }),
  ),
  scopes: z.array(
    z.object({
      name: z.string(),
      purpose: z.string(),
      requirement: z.enum(["required", "optional"]),
      sensitivity: z.enum(["standard", "sensitive", "restricted", "unknown"]),
      claimIds,
    }),
  ),
  verification: z.array(
    z.object({
      condition: z.string(),
      required: z.enum(["yes", "no", "unknown"]),
      submission: z.array(z.string()),
      claimIds,
      wait: z.object({
        status: z.enum(["unknown", "not_required", "not_published", "estimate"]),
        minDays: z.number().nullable(),
        maxDays: z.number().nullable(),
        note: z.string(),
        claimIds,
      }),
    }),
  ),
  /** The first one is the main blocker. */
  blockers: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      resolution: z.string().nullable(),
      claimIds,
    }),
  ),
  unknowns: z.array(z.object({ statement: z.string(), reason: z.string() })),
});

export type Draft = z.infer<typeof DraftSchema>;

/** The support check's view of one statement. */
export type Verdict = {
  id: string;
  verdict: "supported" | "overstated" | "unsupported";
  reason: string;
  /** For an overstated claim: what the quote does support. */
  corrected: string | null;
};
