import type { z } from "zod";
import type {
  ApprovalWaitSchema,
  CheckRecordSchema,
  CommunityWaitSchema,
  EVIDENCE_LABELS,
  EvidenceSchema,
  GuideSchema,
  SourceSchema,
  StepSchema,
} from "../lib/schemas.ts";

export type Guide = z.infer<typeof GuideSchema>;
export type GuideStep = z.infer<typeof StepSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type EvidenceLabel = (typeof EVIDENCE_LABELS)[number];
export type CheckRecord = z.infer<typeof CheckRecordSchema>;
export type CommunityWait = z.infer<typeof CommunityWaitSchema>;
export type ApprovalWait = z.infer<typeof ApprovalWaitSchema>;
