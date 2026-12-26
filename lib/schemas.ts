import { z } from "zod";
import { WORK_TYPES } from "./effort.ts";
import { REPORT_STATES } from "./reports.ts";

/**
 * Structural validation: is this data shaped like a guide?
 *
 * Passing this schema says nothing about whether a claim is true or properly
 * sourced. Evidence validation is separate and lives in lib/evidence.ts.
 */

const text = z.string().trim().min(1);
const webUrl = z.url({ protocol: /^https?$/ });
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const EVIDENCE_LABELS = [
  "official",
  "community",
  "inferred",
  "unverified",
  "unknown",
] as const;

export const SourceSchema = z.object({
  id: slug,
  url: webUrl,
  title: text,
  /** Not trusted as written. lib/evidence.ts checks it against recognised domains. */
  kind: z.enum(["official", "community"]),
  retrievedAt: z.iso.datetime(),
  /** We could not read the page fresh, so `retrievedAt` is the date of a saved copy. */
  savedCopy: z.literal(true).optional(),
});

/**
 * The provider's products an item applies to, named as its sources name them.
 * Empty when it is about the provider as a whole. Absent when we could not tell.
 */
const products = z.array(text).optional();

export const EvidenceSchema = z.object({
  label: z.enum(EVIDENCE_LABELS),
  support: z.array(z.object({ sourceId: slug, quote: text })),
  /** Reasoning behind an inference, or what could not be established. */
  note: text.nullable(),
});

/**
 * The day Abhinav opened the source and confirmed the statement. Added by hand
 * only, never by research. It does not change the evidence label.
 */
const checkedByAbhinav = z.iso.date().optional();

export const ClaimSchema = z.object({ text, evidence: EvidenceSchema, checkedByAbhinav });

/**
 * The types of work in a step. lib/effort.ts turns them into a time, so none is saved.
 * Active developer work only. Waiting on the provider is ApprovalWait.
 */
export const EffortSchema = z
  .object({
    /** Empty when no type fits. The page then says "Not estimated". */
    types: z
      .array(z.enum(WORK_TYPES))
      .refine((types) => new Set(types).size === types.length, { error: "List each type of work once" }),
    /** One line on why these types fit, or why none does. */
    reason: text,
    /** What must already exist. Null when nothing was saved. */
    needs: text.nullable(),
    /** What business work depends on, worded to follow "plus", such as "finding 10 active workspaces". */
    dependsOn: text.optional(),
    /** Only some developers need this step. It stays out of the totals. */
    optional: z.literal(true).optional(),
    /** What an optional step is for, worded to follow "Only if you need:", such as "other regions". */
    neededFor: text.optional(),
  })
  .refine((e) => e.types.includes("business") === (e.dependsOn !== undefined), {
    error: "Business work, and only business work, says what it depends on",
  })
  .refine((e) => !e.neededFor || e.optional, { error: "Only an optional step says what it is for" });

/** Older guides saved times that an AI had estimated. They still open, without those times. */
const withoutOldTimes = (effort: unknown) =>
  effort && typeof effort === "object" && "minMinutes" in effort ? null : effort;

export const ApprovalWaitSchema = z.discriminatedUnion("status", [
  /** We could not establish whether there is a wait. */
  z.object({ status: z.literal("unknown"), evidence: EvidenceSchema }),
  z.object({ status: z.literal("not_required"), evidence: EvidenceSchema }),
  /** There is a wait, but the provider does not say how long. */
  z.object({ status: z.literal("not_published"), evidence: EvidenceSchema }),
  z
    .object({
      status: z.literal("estimate"),
      /** Null when the provider publishes only a maximum ("up to 10 weeks"). */
      minDays: z.number().nonnegative().nullable(),
      /** Null when the provider publishes only a minimum ("typically 4+ weeks"). */
      maxDays: z.number().positive().nullable(),
      /** The provider's own times, stage by stage, and what each one covers. */
      stages: z.array(z.object({ name: text, time: text, covers: ClaimSchema.optional() })).min(1).optional(),
      /** Our sum of the stages, written by hand. Always shown with the parts it adds up. */
      total: z
        .object({
          time: text,
          /** The stages in one or two sentences, with the provider's times. */
          parts: text,
          /** Why it can take longer than the sum. */
          longer: ClaimSchema.optional(),
          /** A way to launch that skips this wait. */
          without: ClaimSchema.optional(),
        })
        .optional(),
      /** Who the time is for, when the provider leaves that unclear. Always shown with it. */
      covers: text.optional(),
      evidence: EvidenceSchema,
    })
    .refine((w) => !w.total || w.stages, { error: "A total needs the stages it adds up" })
    .refine((w) => w.minDays !== null || w.maxDays !== null, {
      error: "An estimate needs a minimum or a maximum",
    })
    .refine((w) => w.minDays === null || w.maxDays === null || w.minDays <= w.maxDays, {
      error: "minDays cannot be greater than maxDays",
    }),
]);

/** What happened when we tried a step. When and where is the guide's `setupTest`. */
const testRecord = {
  result: text,
  findings: z.array(text).optional(),
  agent: text.nullable(),
  /** Everything a person had to do, and why the agent could not. */
  person: z.array(
    z.object({
      did: text,
      /** Absent when we didn't time it. */
      minutes: z.number().positive().optional(),
      why: text,
      /** Set when some of the wait was the agent's own fault. */
      mistake: text.optional(),
    }),
  ),
};

export const StepSchema = z.object({
  id: slug,
  title: text,
  description: text,
  products,
  /** What the step is for. Without it on every step, neither time total can be given. */
  stage: z.enum(["test_app", "public_launch"]).optional(),
  /**
   * Marks a step that gives an outside developer OAuth access. Any official way
   * counts: creating the app yourself, applying for access, or automatic client
   * registration. lib/status.ts needs its evidence.
   */
  access: z.enum(["self_serve", "application", "automatic"]).optional(),
  /** Null when nobody has said what type of work it is, as in older guides. */
  effort: z.preprocess(withoutOldTimes, EffortSchema.nullable()),
  /** Time spent waiting or watching, with its source. Never part of the setup time. */
  waiting: ClaimSchema.optional(),
  /** Pages that disagree about this step. `short` is shown beside the time to a test app. */
  conflict: ClaimSchema.extend({ short: text }).optional(),
  /** The only place that says who acts. Null means that party has nothing to do. */
  responsibility: z
    .object({ developer: text.nullable(), agent: text.nullable() })
    .refine((r) => r.developer !== null || r.agent !== null, {
      error: "A step needs a developer or an agent action",
    }),
  /** Exact values to copy, such as redirect URIs. */
  values: z.array(z.object({ label: text, value: text })),
  claims: z.array(ClaimSchema),
  /** What we tested, never who acts. */
  testingStatus: z.discriminatedUnion("status", [
    z.object({ status: z.literal("documentation_only") }),
    /** `part` is set when we tried only some of the step, worded to follow "Step 3:", such as "one token refresh". */
    z.object({ status: z.literal("attempted"), part: text.optional(), ...testRecord }),
    /** We looked but did nothing, such as reading a checklist without completing it. */
    z.object({ status: z.literal("read_only"), read: text, ...testRecord }),
  ]),
});

export const ScopeSchema = z.object({
  name: text,
  purpose: text,
  requirement: z.enum(["required", "optional"]),
  sensitivity: z.enum(["standard", "sensitive", "restricted", "unknown"]),
  evidence: EvidenceSchema,
});

const quotes = z.array(z.object({ sourceId: slug, quote: text })).min(1);

/** Developers' own waits, never the provider's word. Each one needs a dated, quoted post. */
export const CommunityWaitSchema = z.object({
  estimate: text,
  /** One sentence for the top of the guide. */
  short: text.optional(),
  /** Which reports were counted and what they leave out. */
  note: text,
  /** First-hand reports only, one per person. */
  reports: z
    .array(z.object({ waited: text, postedAt: z.iso.date(), state: z.enum(REPORT_STATES), support: quotes }))
    .min(1),
  /** Posts that add context but are not counted, such as replies from provider staff. */
  context: z.array(
    z.object({
      text,
      postedAt: z.iso.date(),
      support: quotes,
      /** Shown next to the estimate instead of inside the list of posts. */
      prominent: z.literal(true).optional(),
      checkedByAbhinav,
    }),
  ),
  /** What we suggest, always labelled as ours. Never the provider's word. */
  advice: text.optional(),
});

/** Approval usually depends on scopes or distribution, so it is a list of cases. */
export const VerificationCaseSchema = z.object({
  condition: text,
  /** Covers the waiting time too. */
  products,
  /** Who connects to the app. Only "own_use" is ignored when judging the guide's status. */
  audience: z.enum(["others", "own_use"]).optional(),
  /** Who this route is for, such as "individual developers". Short values use it. */
  group: text.optional(),
  /** A shorter name for cards and tables, where the full one doesn't fit. */
  shortGroup: text.optional(),
  required: z.enum(["yes", "no", "unknown"]),
  /** Says what is required and by whom, such as "Slack review required". */
  answer: text.optional(),
  /** What happened in our own test. Never the provider's rule, and never changes the answer. */
  tested: text.optional(),
  /** A rule that could make this route the wrong choice. Shown beside the answer. */
  warning: ClaimSchema.optional(),
  /** Other sourced facts about this route. */
  claims: z.array(ClaimSchema).optional(),
  submission: z.array(text),
  wait: ApprovalWaitSchema,
  communityWait: CommunityWaitSchema.optional(),
  evidence: EvidenceSchema,
});

export const BlockerSchema = z.object({
  id: slug,
  title: text,
  detail: text,
  products,
  /** Null when no resolution was found. */
  resolution: text.nullable(),
  evidence: EvidenceSchema,
});

/** Something the developer can use as is, such as an app manifest. */
export const ReadyToUseItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("prefilled_link"),
    title: text,
    instructions: text,
    url: webUrl,
    evidence: EvidenceSchema,
  }),
  z.object({
    kind: z.literal("app_manifest"),
    title: text,
    instructions: text,
    format: z.enum(["json", "yaml"]),
    content: text,
    evidence: EvidenceSchema,
  }),
]);

export const ReadyToUseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("available"),
    items: z.array(ReadyToUseItemSchema).min(1),
  }),
  /** Official documentation did not confirm that the provider supports one. */
  z.object({ status: z.literal("not_confirmed"), note: text }),
]);

/** Shown in the app and used to write the matching README section. */
export const CheckRecordSchema = z.object({
  checked: z.array(
    z.object({
      statement: text,
      method: z.enum(["source", "setup_attempt"]),
      checkedAt: z.iso.datetime(),
    }),
  ),
  corrected: z.array(
    z.object({
      before: text,
      after: text,
      reason: text,
      /**
       * Absent when an automatic check found it, or the reason says who did. Otherwise Claude found it
       * while reviewing the guide, or we found it by trying the setup.
       */
      foundBy: z.enum(["ai_assisted_review", "setup_test"]).optional(),
    }),
  ),
  unverified: z.array(
    z.object({
      statement: text,
      reason: text,
      /** Which of our standard questions this is. See lib/open-items.ts. */
      question: text.optional(),
      /** Set only when the gap leaves out something the guide's status depends on. */
      affects: z.enum(["prerequisite", "essential_step", "approval"]).optional(),
    }),
  ),
});

const GuideShape = z.object({
  /** Written from stand-in replies during a test. Never set on real research. */
  madeUp: z.literal(true).optional(),
  schemaVersion: z.literal(1),
  slug,
  appName: text,
  website: webUrl,
  developerPortal: webUrl.nullable(),
  oauthDocs: webUrl.nullable(),
  summary: text,
  /** Set only when we found no sign of scopes missing from the list. Without it, the page says it may be incomplete. */
  scopeListComplete: z.literal(true).optional(),
  /** The provider's own scope list. Looked up in the saved pages when a guide without scopes is opened, never saved. */
  scopeListLink: webUrl.optional(),
  /** What the extra time to launch covers, when some developers can skip it. */
  launchNote: text.optional(),
  /** Follows the rule in lib/main-blocker.ts. Null when no listed blocker does. */
  mainBlockerId: slug.nullable(),
  /** Header summary of the steps' responsibility fields. */
  responsibilitySummary: z.object({ agent: text, developer: text }),
  researchedAt: z.iso.datetime(),
  /** Set when a live run made the guide and it was then corrected in AI-assisted review. */
  reviewedAt: z.iso.datetime().optional(),
  /** The day Abhinav confirmed reading the whole guide. Added by hand only, never by research or by Claude. */
  personReviewedAt: z.iso.date().optional(),
  /** When and where we tried the steps. Each step's `testingStatus` says what happened. */
  setupTest: z
    .object({
      testedAt: z.iso.datetime(),
      conditions: text,
      /** How long it took us, rounded. Shown beside our estimate, never instead of it. */
      minutes: z.number().positive().optional(),
      /** The exact time and what it covered. */
      time: text,
      /** Why our time may not match the reader's. Always shown with it. */
      caveat: text.optional(),
      note: text.optional(),
    })
    .optional(),
  /** Whether the developer must register an app. Absent when nobody has checked. */
  ownApp: z
    .object({
      answer: text,
      /** Connecting to the provider without Composio. */
      direct: ClaimSchema,
      /** What Composio offers, from Composio's own docs. The first claim is the answer. */
      composio: z.array(ClaimSchema).min(1),
      /** The entry in Composio's directory. Absent when it has none. */
      directory: ClaimSchema.optional(),
      /** When a developer would still register their own app. */
      reasons: z.array(ClaimSchema).optional(),
    })
    .optional(),
  /** Looked up in Composio's list by our code. Absent when nobody looked. */
  composioListing: z
    .discriminatedUnion("status", [
      z.object({
        status: z.literal("found"),
        checkedAt: z.iso.datetime(),
        /** The name that matched. */
        searched: text,
        entries: z
          .array(
            z.object({
              name: text,
              url: z.url({ protocol: /^https$/, hostname: /^docs\.composio\.dev$/ }),
              managed: z.enum(["yes", "no", "not_oauth"]),
              /** "family" entries only start with the same name, so may be other products. */
              match: z.enum(["exact", "family"]),
              /** The line in the list this comes from. */
              quote: text,
              checkedByAbhinav,
            }),
          )
          .min(1),
      }),
      z.object({ status: z.literal("none"), checkedAt: z.iso.datetime(), searched: text }),
      z.object({ status: z.literal("failed"), checkedAt: z.iso.datetime() }),
    ])
    .optional(),
  prerequisites: z.array(ClaimSchema),
  readyToUse: ReadyToUseSchema,
  steps: z.array(StepSchema).min(1),
  scopes: z.array(ScopeSchema),
  verification: z.array(VerificationCaseSchema).min(1),
  blockers: z.array(BlockerSchema),
  sources: z.array(SourceSchema).min(1),
  checkRecord: CheckRecordSchema,
});

export const GuideSchema = GuideShape.superRefine((guide, ctx) => {
  for (const key of ["sources", "steps", "blockers"] as const) {
    const ids = guide[key].map((item) => item.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: `Ids in ${key} must be unique`,
      });
    }
  }

  if (!guide.setupTest && guide.steps.some((s) => s.testingStatus.status !== "documentation_only")) {
    ctx.addIssue({
      code: "custom",
      path: ["setupTest"],
      message: "A tested step needs the date and conditions of the test",
    });
  }

  const { blockers, mainBlockerId } = guide;
  if (mainBlockerId !== null && !blockers.some((b) => b.id === mainBlockerId)) {
    ctx.addIssue({
      code: "custom",
      path: ["mainBlockerId"],
      message: "The main blocker must be one of the listed blockers",
    });
  }
});
