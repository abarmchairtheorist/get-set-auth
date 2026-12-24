import type { Guide } from "@/types/guide";
import { EvidenceDetails } from "./evidence-details";
import { GuideSection } from "./guide-section";

export function OwnApp({ guide: { appName, ownApp, sources } }: { guide: Guide }) {
  if (!ownApp) {
    return (
      <GuideSection id="own-app" title="Do you need your own OAuth app?">
        <p>Unknown. We have not checked this yet.</p>
      </GuideSection>
    );
  }
  const paths = [
    { title: `Connecting directly to ${appName}`, claims: [ownApp.direct] },
    { title: "Connecting through Composio", claims: ownApp.composio },
  ];
  return (
    <GuideSection
      id="own-app"
      title="Do you need your own OAuth app?"
      intro={`The setup steps below are for registering your own ${appName} app.`}
    >
      <ul className="divide-y divide-border border-y border-border">
        {paths.map(({ title, claims }) => (
          <li key={title} className="py-5">
            <h3 className="font-semibold">{title}</h3>
            {claims.map(({ text, evidence }, i) => (
              <div key={text} className={i === 0 ? "mt-1" : "mt-3"}>
                <p className={i === 0 ? "font-medium" : undefined}>{text}</p>
                <EvidenceDetails evidence={evidence} sources={sources} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}
