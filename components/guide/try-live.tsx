import { connection } from "next/server";
import { Suspense } from "react";
import { TryCards } from "@/components/guide/guide-list";
import { SectionHead } from "@/components/layout/page";
import { guideFor, guides } from "@/lib/guides";
import { RESEARCH_OFF, researchMode } from "@/lib/mode";
import { savedGuides } from "@/lib/runs";
import type { Guide } from "@/types/guide";

/** Apps to suggest. One that has a guide is left out. */
const SUGGESTED = ["Spotify", "Zerodha"];
const without = (among: Guide[]) => SUGGESTED.filter((name) => !guideFor(name, among));

function TryApps({ names, on }: { names: string[]; on: boolean }) {
  if (names.length === 0) return null;
  return (
    <section>
      <SectionHead title="Try it live" note={on ? "About 2 to 3\u00a0minutes" : RESEARCH_OFF} />
      <TryCards names={names} on={on} />
    </section>
  );
}

/** Shows the cards at once, then again when we know if research is on. */
export const TryLive = () => (
  <Suspense fallback={<TryApps names={without(guides)} on={false} />}>
    <CurrentApps />
  </Suspense>
);

async function CurrentApps() {
  // Read the setting from the running site, not from when it was built.
  await connection();
  return (
    <TryApps names={without([...guides, ...(await savedGuides())])} on={researchMode() !== "off"} />
  );
}
