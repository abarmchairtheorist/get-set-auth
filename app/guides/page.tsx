import type { Metadata } from "next";
import Link from "next/link";
import { GuideTable, type GuideRow } from "@/components/guide/guide-table";
import { blockerId } from "@/components/guide/guide-status";
import { Page } from "@/components/layout/page";
import { link } from "@/components/ui/box";
import { sameTestTime, stageTotal, TIMES_LINK, totalText } from "@/lib/effort";
import { approvalNeed, formatShortDate, shortWait, testedShare } from "@/lib/format";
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
        Setup times are{" "}
        <Link href={TIMES_LINK} className={link}>
          starting estimates, not measured
        </Link>
        . A test app is a working version that only you use. Open a guide for the steps and sources.
        {sameTestTime(guides) &&
          " By our estimate, hands-on work is similar across these apps. Approval is where they differ most."}
      </p>
      {/* Guides from live research are found by search. They join this list once added to the repo. */}
      <GuideTable rows={guides.map(row)} />
    </Page>
  );
}

function row(guide: Guide): GuideRow {
  const blocker = guide.blockers.find((b) => b.id === guide.mainBlockerId);
  return {
    slug: guide.slug,
    name: guide.appName,
    status: guideStatus(guide).label,
    testApp: totalText(stageTotal(guide.steps, "test_app"), true),
    approval: approvalNeed(guide),
    wait: keepUnits(shortWait(guide, true)),
    blocker: blocker ? { text: keepUnits(blocker.title), id: blockerId(blocker) } : null,
    tested: testedShare(guide),
    researched: formatShortDate(guide.researchedAt),
  };
}
