/**
 * What happens after someone confirms a site. Off unless RESEARCH_MODE says
 * otherwise, so a public site can never show a pretend run by accident.
 * Live research is not built yet.
 */
export type ResearchMode = "off" | "pretend";

export const researchMode = (): ResearchMode =>
  process.env.RESEARCH_MODE === "pretend" ? "pretend" : "off";
