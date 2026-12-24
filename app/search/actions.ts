"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { describeDbError } from "@/lib/db";
import { guides, searchGuides } from "@/lib/guides";
import { researchMode } from "@/lib/mode";
import { runJob, TYPED_NAME } from "@/lib/research/job";
import * as runs from "@/lib/runs";
import { siteOf } from "@/lib/site";
import { cleanName, isOurChoice, visitorKey } from "@/lib/visitor";

/** Runs only after someone confirms a site. Anyone can send this, so check it all. */
export async function startRun(form: FormData) {
  const mode = researchMode();
  const site = siteOf(String(form.get("site") ?? "").slice(0, 200));
  const name = String(form.get("name") ?? "").slice(0, 200);
  if (mode === "off" || !site || !isOurChoice(site, name, String(form.get("token") ?? ""))) {
    redirect("/");
  }
  // Only asked for when we had no name to offer. It is checked against the site's own pages.
  const typed = name === site ? cleanName(String(form.get("typed") ?? "").slice(0, 200)) : "";
  redirect(await start(mode, name, site, typed));
}

/** The page to show next. */
async function start(mode: "pretend" | "live", name: string, site: string, typed: string): Promise<string> {
  const problem = (what: string) => `/search?q=${encodeURIComponent(site)}&problem=${what}`;
  try {
    if (mode === "pretend") return `/runs/${(await runs.createPretendRun(name, site)).id}`;

    // Somebody else's run may have finished while this page was open.
    const [guide] = searchGuides(site, [...guides, ...(await runs.savedGuides())]);
    if (guide) return `/guides/${guide.slug}`;

    const visitor = visitorKey((await headers()).get("x-real-ip"));
    const started = await runs.startRun(name, site, visitor);
    if (started.kind === "limit") return problem(started.limit);
    if (started.kind === "started") {
      if (typed) await runs.saveWork(started.run.id, TYPED_NAME, typed);
      // Works on after the visitor has been sent to the run's page.
      after(() => runJob(started.run));
    }
    return `/runs/${started.run.id}`;
  } catch (error) {
    console.error("A run could not be saved.", describeDbError(error));
    return problem("start");
  }
}
