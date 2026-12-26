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

/** `on` is null until we know if research is on. */
function TryApps({ names, on }: { names: string[]; on: boolean | null }) {
  if (names.length === 0) return null;
  const note =
    on === null ? "Checking if live research is on…" : on ? "About 2 to 3\u00a0minutes" : RESEARCH_OFF;
  return (
    <section>
      <SectionHead title="Try it live" note={note} />
      <TryCards names={names} on={on === true} />
    </section>
  );
}

/** Shows the cards at once, then again when we know if research is on. */
export const TryLive = () => (
  <Suspense fallback={<TryApps names={without(guides)} on={null} />}>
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
