import { box } from "@/components/ui/box";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { isOpen } from "@/lib/open-items";
import type { Guide } from "@/types/guide";
import { Claims, Quotes } from "./evidence-details";
import { GuideSection } from "./guide-section";

/** Starts by saying it is only for launch, such as "For Marketplace submission: ...". */
const FOR_LAUNCH = /^(for|to)\b[^:,]*\b(marketplace|public|production|live|launch|submission|review)\b[^:,]*[:,]/i;

export function Prerequisites({ guide }: { guide: Guide }) {
  const { prerequisites, sources } = guide;
  const later = prerequisites.filter((p) => FOR_LAUNCH.test(p.text));
  const now = prerequisites.filter((p) => !later.includes(p));
  return (
    <GuideSection id="prerequisites" title="Before you start">
      {prerequisites.length === 0 && (
        <p>Unknown. The pages we read did not list any prerequisites.</p>
      )}
      <ul>
        {now.map(({ text, evidence }) => (
          <li key={text}>
            {evidence.support.length > 0 || evidence.note ? (
              <details>
                <summary className="arrow flex items-start gap-2.5 py-[3px] before:mt-[7px]">
                  <span className="min-w-0 flex-1">{text}</span>
                  <span className="py-px">
                    <EvidenceLabel label={evidence.label} />
                  </span>
                </summary>
                <div className="pb-2 pl-4 text-sm">
                  {evidence.support.length > 0 && <Quotes support={evidence.support} sources={sources} />}
                  {evidence.note && <p className="text-muted">{evidence.note}</p>}
                </div>
              </details>
            ) : (
              <p className="flex items-start gap-2.5 py-[3px] pl-4">
                <span className="min-w-0 flex-1">{text}</span>
                <EvidenceLabel label={evidence.label} />
              </p>
            )}
          </li>
        ))}
      </ul>
      {prerequisites.length > 0 && isOpen(guide, "prerequisites") && (
        <p className="mt-1 text-sm text-muted">
          This is what we found. We could not confirm that the list is complete.
        </p>
      )}
      {later.length > 0 && (
        <div className={`${box} mt-2.5`}>
          <Fold title="For public launch" count={later.length}>
            <Claims claims={later} sources={sources} />
          </Fold>
        </div>
      )}
    </GuideSection>
  );
}
