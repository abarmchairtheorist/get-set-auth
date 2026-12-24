import { box } from "@/components/ui/box";
import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { approvalAnswer, routeWait, shortAnswer, testContext } from "@/lib/format";
import { providerQuestion, routesWithoutAnswer } from "@/lib/open-items";
import { routesWithoutApprovalTime } from "@/lib/status";
import type { Guide } from "@/types/guide";
import { AppliesTo } from "./applies-to";
import { EvidenceDetails } from "./evidence-details";
import { GuideSection } from "./guide-section";
import { CommunityEstimate } from "./guide-status";
import { WaitTime } from "./wait-time";

export function Approval({ guide }: { guide: Guide }) {
  return (
    <GuideSection id="approval" title="Approval">
      <ul className={box}>
        {guide.verification.map((route) => (
          <Route key={route.condition} guide={guide} route={route} />
        ))}
      </ul>
      <AskProvider guide={guide} />
    </GuideSection>
  );
}

function Route({ guide, route }: { guide: Guide; route: Guide["verification"][number] }) {
  const { sources, appName } = guide;
  const { condition, evidence, wait, warning, tested, claims, submission } = route;
  const answer = approvalAnswer(guide, route);
  return (
    <li>
      <details>
        <summary className="arrow flex flex-wrap items-center gap-x-2.5 px-3.5 py-2.5 hover:bg-surface md:flex-nowrap">
          <span className="min-w-0 flex-[1_1_70%] font-medium md:flex-1">{condition}</span>
          <span className="min-w-0 max-md:basis-full max-md:pl-4 md:flex-[0.8]">
            {shortAnswer(guide, route)}
          </span>
          <span className="min-w-0 text-sm text-muted max-md:basis-full max-md:pl-4 md:flex-[1.55]">
            <span className="sr-only">Wait: </span>
            {routeWait(route, appName)}
          </span>
          <span className="flex justify-end max-md:mt-1 max-md:pl-4 md:min-w-[76px]">
            <EvidenceLabel label={evidence.label} />
          </span>
        </summary>
        <div className="space-y-2.5 pr-3.5 pb-3 pl-[30px] text-sm">
          <AppliesTo guide={guide} products={route.products} />
          <div>
            <p className="font-medium">{answer}</p>
            <EvidenceDetails evidence={evidence} sources={sources} />
          </div>
          {tested && (
            <p>
              <span className="font-medium">Tested by us, {testContext(guide)}:</span> {tested}
            </p>
          )}
          {warning && (
            <div>
              <p className="font-medium">Source for the warning</p>
              <EvidenceDetails evidence={warning.evidence} sources={sources} />
            </div>
          )}
          {claims && claims.length > 0 && (
            <div>
              <p className="font-medium">What to know</p>
              <ul className="space-y-2">
                {claims.map((claim) => (
                  <li key={claim.text}>
                    {claim.text}
                    <EvidenceDetails
                      evidence={claim.evidence}
                      sources={sources}
                      checked={claim.checkedByAbhinav}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {submission.length > 0 && (
            <div>
              <p className="font-medium">What to prepare</p>
              <ul className="list-disc pl-[18px]">
                {submission.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <p className="font-medium">Waiting time</p>
            <WaitTime wait={wait} />
            <EvidenceDetails
              // WaitTime already gives an estimate's note.
              evidence={wait.status === "estimate" ? { ...wait.evidence, note: null } : wait.evidence}
              sources={sources}
            />
            {/* When the time is unknown, the warning at the top already shows this. */}
            {route.communityWait && !routesWithoutApprovalTime(guide).includes(route) && (
              <CommunityEstimate wait={route.communityWait} route={condition} sources={sources} />
            )}
          </div>
        </div>
      </details>
      {warning && (
        <p role="note" className="mx-3.5 mb-2.5 rounded-md bg-warning-bg px-3 py-2 text-sm text-warning-ink">
          <span className="font-semibold">Warning:</span> {warning.text}
        </p>
      )}
    </li>
  );
}

/** The next step when we could not tell whether approval is needed. */
function AskProvider({ guide }: { guide: Guide }) {
  const question = providerQuestion(guide);
  if (!question) return null;
  return (
    <div className={`${box} mt-2.5`}>
      <Fold
        id="ask-provider"
        title={`Next step: ask ${guide.appName}`}
        count={routesWithoutAnswer(guide).length}
      >
        <p className="mb-2">
          We could not confirm whether approval is needed for every way other people connect. Send
          this to {guide.appName}&apos;s developer support before you plan a launch.
        </p>
        <CopyValue label={`Question for ${guide.appName}`} value={question} />
      </Fold>
    </div>
  );
}
