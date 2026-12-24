import type { Guide } from "../types/guide.ts";

const SITE = "https://get-set-auth-production.up.railway.app";
/** People can open this only while they can see the repository. */
const REPO = "https://github.com/abarmchairtheorist/get-set-auth";

/** A new GitHub issue with the guide already named. Nothing is sent until they submit it. */
export function problemReport({ appName, slug }: Pick<Guide, "appName" | "slug">): string {
  const body = [
    `Guide: ${appName}`,
    `Link: ${SITE}/guides/${slug}`,
    "",
    "What is wrong?",
    "",
    "",
    "Where did you see the right information? A link helps.",
    "",
    "",
    "Please leave out client secrets, tokens and personal details.",
  ].join("\n");
  return `${REPO}/issues/new?${new URLSearchParams({ title: `Problem with the ${appName} guide`, body })}`;
}
