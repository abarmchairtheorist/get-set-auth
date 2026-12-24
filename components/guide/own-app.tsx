import { box } from "@/components/ui/box";
import { Fold } from "@/components/ui/fold";
import { ownAppAnswer } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { ComposioListing } from "./composio-listing";
import { Claims, SourceLink } from "./evidence-details";
import { GuideSection } from "./guide-section";

export function OwnApp({ guide }: { guide: Guide }) {
  const { appName, ownApp, composioListing, sources } = guide;
  const entry = ownApp?.directory;
  const cited = entry?.evidence.support[0]?.sourceId;
  const source = sources.find((s) => s.id === cited);
  // If you always need your own app, there is no choice left to explain.
  const always = ownApp && /^yes\b/i.test(ownApp.answer);
  const managed =
    composioListing?.status === "found" && composioListing.entries.some((e) => e.managed === "yes");
  const claims = ownApp
    ? [
        { title: "When you would still want your own app", list: always ? [] : (ownApp.reasons ?? []) },
        { title: "Why this is the answer", list: [...ownApp.composio, ownApp.direct] },
      ].filter(({ list }) => list.length > 0)
    : [];
  return (
    <GuideSection id="own-app" title="Do you need your own OAuth app?">
      <p>{ownAppAnswer(guide)}</p>
      <p className="text-sm text-muted">
        The setup steps below are for registering your own {appName} app.
        {!ownApp && managed && " With a managed app, Composio provides it instead."}
      </p>
      <div className={`${box} mt-2.5`}>
        {claims.map(({ title, list }) => (
          <Fold key={title} title={title} count={list.length}>
            <Claims claims={list} sources={sources} />
          </Fold>
        ))}
        <Fold
          title="Composio's directory says"
          count={entry ? 1 : composioListing?.status === "found" ? composioListing.entries.length : 0}
        >
          {entry && source ? (
            <>
              <p>{entry.text}</p>
              <SourceLink source={source} />
            </>
          ) : (
            <ComposioListing listing={composioListing} />
          )}
        </Fold>
      </div>
    </GuideSection>
  );
}
