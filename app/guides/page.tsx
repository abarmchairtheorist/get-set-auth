import type { Metadata } from "next";
import { GuideTable, type GuideRow } from "@/components/guide/guide-table";
import { blockerId } from "@/components/guide/guide-status";
import { Page } from "@/components/layout/page";
import { approvalNeed, formatEffort, formatShortDate, shortWait, stageEffort, testedShare } from "@/lib/format";
import { guides } from "@/lib/guides";
import { guideStatus } from "@/lib/status";
import { keepUnits } from "@/lib/units";
import type { Guide } from "@/types/guide";

export const metadata: Metadata = {
  title: "Guides",
  description: "Every OAuth setup guide, with setup time, approval, blockers and test status.",
};

export default function GuidesPage() {
  return (
    <Page wide>
      <h1 className="type-page">Guides</h1>
      <p className="mt-1.5 mb-5 text-muted">
        Setup times are our estimates. Open a guide for the steps and sources.
      </p>
      {/* Guides from live research are found by search. They join this list once added to the repo. */}
      <GuideTable rows={guides.map(row)} />
    </Page>
  );
}

function row(guide: Guide): GuideRow {
  const testApp = stageEffort(guide.steps, "test_app");
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);
  return {
    slug: guide.slug,
    name: guide.appName,
    status: guideStatus(guide).label,
    testApp: testApp ? formatEffort(testApp) : "Unknown",
    approval: approvalNeed(guide),
    wait: keepUnits(shortWait(guide, true)),
    blocker: blocker ? { text: keepUnits(blocker.title), id: blockerId(blocker) } : null,
    tested: testedShare(guide),
    researched: formatShortDate(guide.researchedAt),
  };
}
