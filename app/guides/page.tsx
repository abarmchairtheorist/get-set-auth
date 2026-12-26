import type { Metadata } from "next";
import Link from "next/link";
import { GuideTable, type GuideRow } from "@/components/guide/guide-table";
import { blockerId } from "@/components/guide/guide-status";
import { StatusBadge, type StatusName } from "@/components/guide/status-badge";
import { Page, SectionHead } from "@/components/layout/page";
import { box, LetterTile, link } from "@/components/ui/box";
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

/**
 * The two public runs. Written here, not read from the database, so this page
 * works when the database is down. Update it by hand if either guide changes.
 */
const live: { slug: string; name: string; status: StatusName; note: string }[] = [
  { slug: "linear", name: "Linear", status: "partial", note: "Corrected after scoring" },
  { slug: "hubspot", name: "HubSpot", status: "partial", note: "Unedited" },
];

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
      <GuideTable rows={guides.map(row)} />
      <section>
        <SectionHead title="Researched live on this site" />
        <ul className={box}>
          {live.map(({ slug, name, status, note }) => (
            <li key={slug} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-2.5">
              <LetterTile name={name} />
              <Link href={`/guides/${slug}`} className={`type-name ${link}`}>
                {name}
              </Link>
              <StatusBadge label={status} />
              <span className="text-sm text-muted">{note}</span>
            </li>
          ))}
        </ul>
      </section>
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
