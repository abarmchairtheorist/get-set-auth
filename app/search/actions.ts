"use server";

import { redirect } from "next/navigation";
import { researchMode } from "@/lib/mode";
import { createRun } from "@/lib/runs";
import { siteOf } from "@/lib/site";

/** Runs only after someone confirms a site. Anyone can send this, so check it all. */
export async function startRun(form: FormData) {
  const site = siteOf(String(form.get("site") ?? "").slice(0, 200));
  if (!site || researchMode() !== "pretend") redirect("/");
  const appName = String(form.get("name") ?? "").trim().slice(0, 60) || site;
  const run = await createRun({ appName, site, pretend: true });
  redirect(`/runs/${run.id}`);
}
