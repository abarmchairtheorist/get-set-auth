/**
 * What happens after someone confirms a site. Live research is not built yet.
 *
 * Pretend mode is for this computer only. It must be asked for, and it stays off
 * on Railway even if someone sets it there: Railway always adds its own
 * RAILWAY_ settings to a running site.
 */
export type ResearchMode = "off" | "pretend";

const onPublicHost = () =>
  Object.keys(process.env).some((name) => name.startsWith("RAILWAY_"));

export const researchMode = (): ResearchMode =>
  process.env.RESEARCH_MODE === "pretend" && !onPublicHost() ? "pretend" : "off";

export const RESEARCH_OFF = "Live research isn’t switched on yet.";
