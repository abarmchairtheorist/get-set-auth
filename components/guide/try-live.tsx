import { connection } from "next/server";
import { TryCards } from "@/components/guide/guide-list";
import { RESEARCH_OFF, researchMode } from "@/lib/mode";

const heading = "mb-3 text-lg font-semibold tracking-tight";

/** Plain text while research is off, so nothing looks clickable that does nothing. */
export function NotYet({ names }: { names: string[] }) {
  return (
    <>
      <h2 className={heading}>Not researched yet</h2>
      <p>{names.join(", ")}</p>
      <p className="text-sm text-muted">{RESEARCH_OFF}</p>
    </>
  );
}

export async function TryLive({ names }: { names: string[] }) {
  // Read the setting from the running site, not from when it was built.
  await connection();
  if (researchMode() === "off") return <NotYet names={names} />;
  return (
    <>
      <h2 className={heading}>Try it live</h2>
      <TryCards names={names} />
    </>
  );
}
