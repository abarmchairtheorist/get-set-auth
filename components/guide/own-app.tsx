import type { Guide } from "@/types/guide";
import { EvidenceDetails, SourceLink } from "./evidence-details";
import { GuideSection } from "./guide-section";

const heading = "font-semibold";

export function OwnApp({ guide: { appName, ownApp, sources } }: { guide: Guide }) {
  const entry = ownApp?.directory;
  const cited = entry?.evidence.support[0]?.sourceId;
  const source = sources.find((s) => s.id === cited);
  const paths = ownApp
    ? [
        { title: `Connecting directly to ${appName}`, claims: [ownApp.direct] },
        { title: "Connecting through Composio", claims: ownApp.composio },
        {
          title: "When you would still want your own app",
          claims: ownApp.reasons ?? [],
        },
      ].filter(({ claims }) => claims.length > 0)
    : [];
  return (
    <GuideSection
      id="own-app"
      title="Do you need your own OAuth app?"
      intro={
        ownApp
          ? `The setup steps below are for registering your own ${appName} app.`
          : "Unknown. We have not checked this yet."
      }
    >
      <ul className="divide-y divide-border border-y border-border">
        <li className="py-5">
          <h3 className={heading}>Composio&apos;s directory says</h3>
          <p className="mt-1 font-medium">{entry?.text ?? "Unknown"}</p>
          <div className="text-sm">
            {source ? (
              <SourceLink source={source} />
            ) : (
              <p className="text-muted">No entry for {appName} was found.</p>
            )}
          </div>
        </li>
        {paths.map(({ title, claims }) => (
          <li key={title} className="py-5">
            <h3 className={heading}>{title}</h3>
            {claims.map(({ text, evidence }, i) => (
              <div key={text} className={i === 0 ? "mt-1" : "mt-3"}>
                <p>{text}</p>
                <EvidenceDetails evidence={evidence} sources={sources} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}
