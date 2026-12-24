"use server";

import { redirect } from "next/navigation";
import { researchMode } from "@/lib/mode";
import { describeDbError } from "@/lib/db";
import { createPretendRun } from "@/lib/runs";
import { siteOf } from "@/lib/site";

/** Runs only after someone confirms a site. Anyone can send this, so check it all. */
export async function startRun(form: FormData) {
  const site = siteOf(String(form.get("site") ?? "").slice(0, 200));
  if (!site || researchMode() !== "pretend") redirect("/");
  const appName = String(form.get("name") ?? "").trim().slice(0, 60) || site;
  let next: string;
  try {
    next = `/runs/${(await createPretendRun(appName, site)).id}`;
  } catch (error) {
    console.error("A run could not be saved.", describeDbError(error));
    next = `/search?q=${encodeURIComponent(site)}&problem=start`;
  }
  redirect(next);
}
