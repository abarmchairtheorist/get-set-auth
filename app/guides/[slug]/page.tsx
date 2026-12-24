import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AppliesTo } from "@/components/guide/applies-to";
import { AskProvider } from "@/components/guide/ask-provider";
import { EvidenceDetails, SourceLink } from "@/components/guide/evidence-details";
import { GuideHeader } from "@/components/guide/guide-header";
import { GuideOverview } from "@/components/guide/guide-overview";
import { GuideSection } from "@/components/guide/guide-section";
import { CommunityEstimate } from "@/components/guide/guide-status";
import { GuideStepItem } from "@/components/guide/guide-step";
import { OwnApp } from "@/components/guide/own-app";
import { RouteWarning } from "@/components/guide/route-warning";
import { StepCount } from "@/components/guide/step-fold";
import { TestedNote } from "@/components/guide/step-test";
import { WaitTime } from "@/components/guide/wait-time";
import { GuideLayout } from "@/components/layout/guide-layout";
import { buttonClass } from "@/components/ui/button";
import { CopyValue } from "@/components/ui/copy-value";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { Icon } from "@/components/ui/icon";
import { approvalAnswer, failedCheck } from "@/lib/format";
import { findGuide, guides } from "@/lib/guides";
import { problemReport } from "@/lib/links";
import { exampleScopes, isOpen, openItems } from "@/lib/open-items";
import { findSavedGuide } from "@/lib/runs";

const sections = [
  { id: "overview", title: "Overview" },
  { id: "own-app", title: "Your own OAuth app" },
  { id: "prerequisites", title: "Before you start" },
  { id: "ready-to-use", title: "Ready to use" },
  { id: "steps", title: "Setup steps" },
  { id: "scopes", title: "Scopes" },
  { id: "approval", title: "Approval and waiting" },
  { id: "blockers", title: "Blockers" },
  { id: "unknowns", title: "Unknown or unverified" },
  { id: "corrections", title: "Corrections" },
  { id: "sources", title: "Sources" },
];

const foundBy = {
  ai_assisted_review: "Found in AI-assisted review.",
  setup_test: "Corrected after setup test.",
};

const list = "divide-y divide-border border-y border-border";

/** Guides in the repo come first and never need the database. */
const load = async (slug: string) => findGuide(slug) ?? (await findSavedGuide(slug));

export const generateStaticParams = () => guides.map(({ slug }) => ({ slug }));

export async function generateMetadata({
  params,
}: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const guide = await load((await params).slug);
  if (!guide) return { title: "Guide not found" };
  return { title: `${guide.appName} OAuth setup`, description: guide.summary };
}

export default function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  return (
    <Suspense
      fallback={
        <main className="px-4 py-8 text-muted md:px-6">Opening the guide.</main>
      }
    >
      <GuideContent params={params} />
    </Suspense>
  );
}

async function GuideContent({ params }: Pick<PageProps<"/guides/[slug]">, "params">) {
  const guide = await load((await params).slug);
  if (!guide) notFound();
  const { sources, readyToUse, checkRecord } = guide;
  const open = openItems(guide);
  const examples = exampleScopes(guide);

  const stepIds = guide.steps.map((s) => s.id);
  const count = <StepCount slug={guide.slug} ids={stepIds} />;
  const corrected = checkRecord.corrected.length;

  return (
    <GuideLayout
      sections={sections.filter(({ id }) => id !== "corrections" || corrected > 0)}
      progress={count}
    >
      <GuideHeader guide={guide} />
      <GuideOverview guide={guide} />
      <OwnApp guide={guide} />

      <GuideSection
        id="prerequisites"
        title="Before you start"
        intro={
          guide.prerequisites.length > 0 &&
          isOpen(guide, "prerequisites") &&
          "This is what we found. We could not confirm that the list is complete."
        }
      >
        {guide.prerequisites.length === 0 ? (
          <p>Unknown. The pages we read did not list any prerequisites.</p>
        ) : (
          <ul className={list}>
            {guide.prerequisites.map((p) => (
              <li key={p.text} className="py-4">
                {p.text}
                <EvidenceDetails evidence={p.evidence} sources={sources} />
              </li>
            ))}
          </ul>
        )}
      </GuideSection>

      <GuideSection id="ready-to-use" title="Ready to use">
        {readyToUse.status === "not_confirmed" ? (
          <p>{readyToUse.note}</p>
        ) : (
          <ul className="space-y-6">
            {readyToUse.items.map((item) => (
              <li key={item.title}>
                <p className="mb-3 text-muted">{item.instructions}</p>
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
      </GuideSection>

      <GuideSection
        id="steps"
        title="Setup steps"
        intro="Times are our estimates of hands-on work."
      >
        <p role="status" className="mb-4 text-sm font-medium">
          {count}
        </p>
        <ol className={list}>
          {guide.steps.map((step, i) => (
            <GuideStepItem
              key={step.id}
              step={step}
              number={i + 1}
              guide={guide}
              failure={failedCheck(guide, step.description)}
            />
          ))}
        </ol>
      </GuideSection>

      <GuideSection
        id="scopes"
        title="Scopes"
        intro="Only scopes named in the pages we read. Your app may need others."
      >
        {guide.scopes.length === 0 ? (
          examples.length > 0 ? (
            <>
              <p>
                The pages we read give examples, but do not say which scopes your app needs.
              </p>
              <ul className="mt-2 space-y-1">
                {examples.map(({ step, value }) => (
                  <li key={value}>
                    <code className="font-mono text-sm break-all">{value}</code>{" "}
                    <a href={`#${step.id}`} className="text-sm text-accent underline underline-offset-4">
                      See the step
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Unknown. The pages we read did not say which scopes your app needs.</p>
          )
        ) : (
          <ul className={list}>
            {guide.scopes.map((scope) => (
              <li key={scope.name} className="py-4">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <code className="font-mono text-sm break-all">{scope.name}</code>
                  <span className="text-sm text-muted capitalize">
                    {scope.requirement}
                  </span>
                </div>
                <p className="mt-1">{scope.purpose}</p>
                <EvidenceDetails evidence={scope.evidence} sources={sources} />
              </li>
            ))}
          </ul>
        )}
      </GuideSection>

      <GuideSection
        id="approval"
        title="Approval and waiting"
        intro="The answer depends on how you use the app."
      >
        <AskProvider guide={guide} />
        <ul className={list}>
          {guide.verification.map((v) => (
            <li key={v.condition} className="py-5">
              <h3 className="type-title">{v.condition}</h3>
              <AppliesTo guide={guide} products={v.products} />
              <p className="mt-1 font-medium">{approvalAnswer(guide, v)}</p>
              <EvidenceDetails evidence={v.evidence} sources={sources} />
              <TestedNote guide={guide} text={v.tested} />
              {v.warning && <RouteWarning warning={v.warning} sources={sources} />}
              {v.claims && (
                <div className="mt-3">
                  <h4 className="text-sm font-medium text-muted">What to know</h4>
                  <ul className="space-y-2">
                    {v.claims.map((claim) => (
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
              {v.submission.length > 0 && (
                <div className="mt-3">
                  <h4 className="text-sm font-medium text-muted">What to prepare</h4>
                  <ul className="list-disc pl-5 text-muted">
                    {v.submission.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="mt-3">
                <h4 className="text-sm font-medium text-muted">Waiting time</h4>
                {v.wait.status === "estimate" || v.wait.status === "not_required" ? (
                  <>
                    <WaitTime wait={v.wait} />
                    <EvidenceDetails
                      evidence={
                        v.wait.status === "estimate"
                          ? { ...v.wait.evidence, note: null }
                          : v.wait.evidence
                      }
                      sources={sources}
                    />
                  </>
                ) : (
                  <EvidenceDetails evidence={v.wait.evidence} sources={sources} />
                )}
                {v.communityWait && (
                  <CommunityEstimate wait={v.communityWait} sources={sources} />
                )}
              </div>
            </li>
          ))}
        </ul>
      </GuideSection>

      <GuideSection id="blockers" title="Blockers">
        {guide.blockers.length === 0 ? (
          <p>No blocker found in the sources checked.</p>
        ) : (
          <ul className={list}>
            {guide.blockers.map((b) => (
              <li key={b.id} className="py-5">
                <h3 className="type-title">
                  {b.title}
                  {b.id === guide.mainBlockerId && (
                    <span className="ml-3 text-sm font-normal text-muted">
                      Main blocker
                    </span>
                  )}
                </h3>
                <AppliesTo guide={guide} products={b.products} />
                <p className="mt-1">{b.detail}</p>
                <p className="mt-2">
                  <span className="text-sm font-medium">What to do: </span>
                  {b.resolution ?? "Unknown. We found no way around this."}
                </p>
                <EvidenceDetails evidence={b.evidence} sources={sources} />
              </li>
            ))}
          </ul>
        )}
      </GuideSection>

      <GuideSection
        id="unknowns"
        title="Unknown or unverified"
        intro="What the pages we read did not answer, and statements their quotes did not fully support."
      >
        {open.length === 0 ? (
          <p>Nothing recorded.</p>
        ) : (
          <ul className={list}>
            {open.map((u) => (
              <li key={u.statement} className="py-4">
                {u.statement}
                <p className="text-sm text-muted">{u.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </GuideSection>

      {corrected > 0 && (
        <GuideSection id="corrections" title={`Corrections and conflicts (${corrected})`}>
          <ul className={list}>
            {checkRecord.corrected.map((c) => (
              <li key={c.before} className="space-y-1 py-4">
                <p className="text-muted">
                  Before: <s>{c.before}</s>
                </p>
                <p>Now: {c.after}</p>
                <p className="text-sm text-muted">
                  {c.foundBy && `${foundBy[c.foundBy]} `}
                  {c.reason}
                </p>
              </li>
            ))}
          </ul>
        </GuideSection>
      )}

      <GuideSection id="sources" title="Sources">
        <ul className={list}>
          {sources.map((source) => (
            <li key={source.id} className="py-3 text-sm">
              <EvidenceLabel label={source.kind} />
              <SourceLink source={source} />
            </li>
          ))}
        </ul>
      </GuideSection>

      <div className="mt-10 border-t border-border pt-8">
        <a href={problemReport(guide)} target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
          <Icon name="flag" />
          Report a problem with this guide
        </a>
        <p className="mt-2 text-sm text-muted">Opens a GitHub issue for you to fill in.</p>
      </div>
    </GuideLayout>
  );
}
