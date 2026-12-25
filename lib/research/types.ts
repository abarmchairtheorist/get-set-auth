import { z } from "zod";
import { WORK_TYPES } from "../effort.ts";
import type { ReportDates, ReportState } from "../reports.ts";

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
  "no_outside_access",
] as const;

export type Topic = (typeof TOPICS)[number];

export type Provider = {
  name: string;
  slug: string;
  website: string;
  /** Set by us when a run starts. Sites are added only by lib/research/trust.ts. */
  domains: string[];
};

export type Page = {
  id: string;
  url: string;
  title: string;
  text: string;
  retrievedAt: string;
  kind: "official" | "community";
  /** Set when a fresh read failed, so this is the page service's saved copy from `retrievedAt`. */
  savedCopy?: true;
};

export type Claim = {
  id: string;
  topic: Topic;
  text: string;
  quote: string;
  /** A second passage on the same page, such as a table's header row. */
  moreQuotes?: string[];
  pageId: string;
  /** Why we conclude this, when the page implies it but does not say it outright. */
  inferred?: string;
  /** Set on every claim from a page that is not the provider's own. */
  report?: ReportDates & { state: ReportState };
};

export const quotesOf = (claim: Claim) => [claim.quote, ...(claim.moreQuotes ?? [])];

export type RejectedClaim = Claim & { reason: string };

export type CheckedClaims = {
  kept: Claim[];
  rejected: RejectedClaim[];
  corrected: { before: string; after: string; reason: string }[];
};

/** What the model returns when it writes a guide. It cites claims by id only. */
const claimIds = z.array(z.string());
const products = z.array(z.string());

export const DraftSchema = z.object({
  summary: z.string(),
  developerPortal: z.string().nullable(),
  oauthDocs: z.string().nullable(),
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
      products,
      /** The type of work only. Code sets the time, so there is nowhere to put one. */
      workTypes: z.array(z.enum(WORK_TYPES)),
      workReason: z.string(),
      mustExist: z.string(),
      dependsOn: z.string().nullable(),
      onlyIfNeeded: z.boolean(),
      neededFor: z.string().nullable(),
      waiting: z.object({ text: z.string(), claimIds }).nullable(),
      developer: z.string().nullable(),
      agent: z.string().nullable(),
      stage: z.enum(["test_app", "public_launch"]),
      access: z.enum(["self_serve", "application", "automatic"]).nullable(),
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
      products,
      audience: z.enum(["others", "own_use"]),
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
  /** The first one outside the reader's control that stops everyone is the main blocker. */
  blockers: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      products,
      resolution: z.string().nullable(),
      /** True when it is outside the reader's control. */
      someoneElse: z.boolean(),
      /** False when it affects only some users, or a way to launch that isn't for other people. */
      stopsEveryone: z.boolean(),
      claimIds,
    }),
  ),
  /** Questions the claims leave open, besides those already known to be open. */
  newQuestions: z.array(z.object({ text: z.string(), step: z.int() })),
});

export type Draft = z.infer<typeof DraftSchema>;

/** The support check's view of one statement. */
export type Verdict = {
  id: string;
  verdict: "supported" | "implied" | "overstated" | "unsupported";
  reason: string;
  /** What the evidence does support, when the first wording said too much. */
  corrected: string | null;
};
