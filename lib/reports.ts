/**
 * Which developer reports may count towards a waiting time. A report can change after we
 * copy it: one said "still blocked", and was resolved 11 days later. So an old copy, or a
 * report or copy with no date, is left out.
 */
export const MAX_COPY_AGE_DAYS = 7;

export const REPORT_STATES = ["open", "resolved", "unknown"] as const;
export type ReportState = (typeof REPORT_STATES)[number];

export type ReportDates = {
  /** The day the developer posted it. */
  postedAt: string | null;
  /** When we copied the page. */
  copiedAt: string | null;
};

export function reportCounts({ postedAt, copiedAt }: ReportDates, researchedAt: string): boolean {
  const [posted, copied, now] = [postedAt, copiedAt, researchedAt].map((d) => (d ? Date.parse(d) : NaN));
  // Any missing or unreadable date makes a comparison false. A post can't be newer than its copy.
  return posted <= copied && now - copied <= MAX_COPY_AGE_DAYS * 86_400_000;
}
