import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Approval } from "@/components/guide/approval";
import { GuideDetails } from "@/components/guide/guide-details";
import { GuideHeader } from "@/components/guide/guide-header";
import { GuideSection } from "@/components/guide/guide-section";
import { GuideStepItem } from "@/components/guide/guide-step";
import { WhoActs } from "@/components/guide/who-acts";
import { OwnApp } from "@/components/guide/own-app";
import { Prerequisites } from "@/components/guide/prerequisites";
import { ExpandSteps, StepProgress } from "@/components/guide/step-fold";
import { GuideLayout } from "@/components/layout/guide-layout";
import { MadeUpNote } from "@/components/research/pretend-note";
import { box, link } from "@/components/ui/box";
import { failedCheck } from "@/lib/format";
import { findGuide, guides } from "@/lib/guides";
import { problemReport } from "@/lib/links";
import { isMadeUp } from "@/lib/mode";
import { findSavedGuide } from "@/lib/runs";
import { unbroken } from "@/lib/units";

const sections = [
  { id: "summary", title: "Summary" },
  { id: "own-app", title: "Your own OAuth app" },
  { id: "prerequisites", title: "Before you start" },
  { id: "steps", title: "Setup steps" },
  { id: "approval", title: "Approval" },
  { id: "details", title: "Details and sources" },
];

/** Guides in the repo come first and never need the database. */
const load = async (slug: string) => {
  const guide = findGuide(slug) ?? (await findSavedGuide(slug));
  return guide && unbroken(guide);
};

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

  return (
    <GuideLayout
      sections={sections}
      progress={<StepProgress slug={guide.slug} ids={guide.steps.map((s) => s.id)} />}
    >
      {isMadeUp(guide) && <MadeUpNote />}
      <GuideHeader guide={guide} />
      <OwnApp guide={guide} />
      <Prerequisites guide={guide} />
      <GuideSection id="steps" title="Setup steps" action={<ExpandSteps />}>
        <WhoActs guide={guide} />
        <ol className={box}>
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
        <p className="mt-1.5 text-xs text-muted">Times are our estimates of hands-on work.</p>
      </GuideSection>
      <Approval guide={guide} />
      <GuideDetails guide={guide} />
      <p className="mt-2 text-sm">
        <a href={problemReport(guide)} target="_blank" rel="noreferrer" className={link}>
          Report a problem with this guide
        </a>{" "}
        <span className="text-muted">Opens a GitHub issue for you to fill in.</span>
      </p>
    </GuideLayout>
  );
}
