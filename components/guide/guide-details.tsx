import type { ReactNode } from "react";
import { box, link } from "@/components/ui/box";
import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Fold } from "@/components/ui/fold";
import { formatDate, testCoverage } from "@/lib/format";
import { exampleScopes, openItems } from "@/lib/open-items";
import type { Guide } from "@/types/guide";
import { AppliesTo } from "./applies-to";
import { EvidenceDetails, SourceLink } from "./evidence-details";
import { GuideSection } from "./guide-section";
import { blockerId } from "./guide-status";

const foundBy = {
  ai_assisted_review: "Found in AI-assisted review.",
  setup_test: "Corrected after setup test.",
};

const rows = "divide-y divide-border *:py-2 *:first:pt-0 *:last:pb-0";

/** Everything a developer looks up rather than reads. */
export function GuideDetails({ guide }: { guide: Guide }) {
  const { blockers, scopes, readyToUse, checkRecord, sources } = guide;
  const open = openItems(guide);
  const ready = readyToUse.status === "available" ? readyToUse.items : [];
  const { corrected } = checkRecord;
  const pages = [...new Map(sources.map((s) => [s.url, s])).values()];
  return (
    <GuideSection id="details" title="Details and sources">
      <div className={box}>
        {blockers.length > 0 && (
          <Fold id="blockers" title="Blockers" count={blockers.length}>
            <ul className={rows}>
              {blockers.map((b) => (
                <li key={b.id} id={blockerId(b)}>
                  <p className="font-medium">{b.title}</p>
                  <AppliesTo guide={guide} products={b.products} />
                  {b.id === guide.mainBlockerId && <p className="text-muted">Main blocker</p>}
                  <p>{b.detail}</p>
                  <p>
                    <span className="font-medium">What to do:</span>{" "}
                    {b.resolution ?? "Unknown. We found no way around this."}
                  </p>
                  <EvidenceDetails evidence={b.evidence} sources={sources} />
                </li>
              ))}
            </ul>
          </Fold>
        )}

        <Fold id="scopes" title="Scopes and manifest" count={scopes.length + ready.length}>
          <Scopes guide={guide} />
          <div id="ready-to-use" className="mt-3 border-t border-border pt-3">
            <p className="font-medium">Ready to use</p>
            {readyToUse.status === "not_confirmed" ? (
              <p>{readyToUse.note}</p>
            ) : (
              <ul className="space-y-3">
                {ready.map((item) => (
                  <li key={item.title}>
                    <p className="mb-2">{item.instructions}</p>
                    <CopyValue
                      label={item.title}
                      value={
                        item.kind === "prefilled_link"
                          ? item.url
                          : item.format === "json"
                            ? JSON.stringify(JSON.parse(item.content), null, 2)
                            : item.content
                      }
                    />
                    <EvidenceDetails evidence={item.evidence} sources={sources} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Fold>

        {open.length > 0 && (
          <Fold id="unknowns" title="Still unknown" count={open.length}>
            <p className="mb-2 text-muted">
              What the pages we read didn’t answer, and statements their quotes don’t fully support.
            </p>
            <ul className={rows}>
              {open.map((u) => (
                <li key={u.statement}>
                  {u.statement}
                  {u.list && (
                    <ul className="list-disc pl-[18px]">
                      {u.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  <p className="text-muted">{u.reason}</p>
                </li>
              ))}
            </ul>
          </Fold>
        )}

        {corrected.length > 0 && (
          <Fold id="corrections" title="Corrections and conflicts" count={corrected.length}>
            <ul className={rows}>
              {corrected.map((c) => (
                <li key={c.before}>
                  <p className="text-muted">
                    Before: <s>{c.before}</s>
                  </p>
                  <p>Now: {c.after}</p>
                  <p className="text-muted">
                    {c.foundBy && `${foundBy[c.foundBy]} `}
                    {c.reason}
                  </p>
                </li>
              ))}
            </ul>
          </Fold>
        )}

        <Fold id="sources" title="Sources" count={pages.length}>
          <ul className="space-y-1.5">
            {pages.map((source) => (
              <li key={source.id} className="gap-2.5 sm:flex sm:items-start">
                <EvidenceLabel label={source.kind} />
                <SourceLink source={source} />
              </li>
            ))}
          </ul>
        </Fold>

        <About guide={guide} />
      </div>
    </GuideSection>
  );
}

function Scopes({ guide }: { guide: Guide }) {
  const { scopes, sources } = guide;
  if (scopes.length > 0) {
    return (
      <>
        <p className="mb-2 text-muted">
          {guide.scopeListComplete
            ? "These are the scopes the pages we read list. Your app may not need all of them."
            : "This list may be incomplete. It has only the scopes we saved from the pages we read, so check the provider’s own list."}
        </p>
        <ul className={rows}>
          {scopes.map((scope) => (
            <li key={scope.name}>
              <code className="font-mono break-all">{scope.name}</code>{" "}
              <span className="text-muted capitalize">{scope.requirement}</span>
              <p>{scope.purpose}</p>
              <EvidenceDetails evidence={scope.evidence} sources={sources} />
            </li>
          ))}
        </ul>
      </>
    );
  }
  const examples = exampleScopes(guide);
  const list = guide.scopeListLink && (
    <p className="mt-1">
      We didn’t read {guide.appName}’s scope list, but a page we read links to it:{" "}
      <a href={guide.scopeListLink} target="_blank" rel="noreferrer" className={`${link} break-all`}>
        {guide.scopeListLink}
      </a>
    </p>
  );
  if (examples.length === 0) {
    return (
      <>
        <p>Unknown. The pages we read don’t say which scopes your app needs.</p>
        {list}
      </>
    );
  }
  return (
    <>
      <p>The pages we read give examples, but don’t say which scopes your app needs.</p>
      <ul className="mt-1">
        {examples.map(({ step, value }) => (
          <li key={value}>
            <code className="font-mono break-all">{value}</code>{" "}
            <a href={`#${step.id}`} className={link}>
              See the step
            </a>
          </li>
        ))}
      </ul>
      {list}
    </>
  );
}

function About({ guide }: { guide: Guide }) {
  const { oauthDocs, setupTest } = guide;
  const facts: [string, ReactNode][] = [
    ["Summary", guide.summary],
    [
      "OAuth docs",
      oauthDocs ? (
        <a href={oauthDocs} target="_blank" rel="noreferrer" className={`${link} break-all`}>
          {oauthDocs}
        </a>
      ) : (
        "Unknown"
      ),
    ],
    ["Website", guide.website],
    ["Researched", formatDate(guide.researchedAt)],
  ];
  if (setupTest) facts.push(["Our test", [testCoverage(guide), setupTest.time, setupTest.note].filter(Boolean).join(" ")]);
  return (
    <Fold id="overview" title="About this guide" count={facts.length}>
      <dl className="space-y-2">
        {facts.map(([term, value]) => (
          <div key={term} className="sm:flex sm:gap-4">
            <dt className="font-medium sm:w-[110px] sm:shrink-0">{term}</dt>
            <dd className="min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
    </Fold>
  );
}
