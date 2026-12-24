import { connection } from "next/server";
import { TryCards } from "@/components/guide/guide-list";
import { SectionHead } from "@/components/layout/page";
import { RESEARCH_OFF, researchMode } from "@/lib/mode";

export function TryApps({ names, on }: { names: string[]; on: boolean }) {
  return (
    <>
      <SectionHead title="Try it live" note={on ? "About 2 to 3\u00a0minutes" : RESEARCH_OFF} />
      <TryCards names={names} on={on} />
    </>
  );
}

export async function TryLive({ names }: { names: string[] }) {
  // Read the setting from the running site, not from when it was built.
  await connection();
  return <TryApps names={names} on={researchMode() !== "off"} />;
}
