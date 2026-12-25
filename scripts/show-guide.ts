/** Prints a saved guide as text: node scripts/show-guide.ts <run> */
import { readFileSync } from "node:fs";
import { stageTotal, stepTime, totalText } from "../lib/effort.ts";
import { waitInDays } from "../lib/format.ts";
import { StepSchema } from "../lib/schemas.ts";
import type { Evidence, Guide } from "../types/guide.ts";

const run = process.argv[2];
const guide: Guide = JSON.parse(readFileSync(`research-runs/${run}/guide.json`, "utf8"));
// Drops the times older runs saved.
for (const step of guide.steps) step.effort = StepSchema.shape.effort.parse(step.effort);
const url = new Map(guide.sources.map((s) => [s.id, s.url]));

function show(text: string, { label, support, note }: Evidence) {
  console.log(`- ${text}\n    [${label}]${note ? ` ${note}` : ""}`);
  for (const { sourceId, quote } of support) {
    console.log(`    "${quote.replace(/\s+/g, " ")}"\n      ${url.get(sourceId)}`);
  }
}

console.log(`${guide.appName}: ${guide.summary}`);
console.log(`Portal: ${guide.developerPortal}\nDocs: ${guide.oauthDocs}`);
console.log(`Difficulty: ${guide.difficulty.level}. ${guide.difficulty.reason}`);
for (const [name, stage] of [["Test app", "test_app"], ["Launch", "public_launch"]] as const) {
  console.log(`${name}: ${totalText(stageTotal(guide.steps, stage))} (starting estimate, not measured)`);
}
console.log(`Agent: ${guide.responsibilitySummary.agent}`);
console.log(`Developer: ${guide.responsibilitySummary.developer}`);

console.log("\nBLOCKERS (main one first)");
for (const b of guide.blockers) show(`${b.title}. ${b.detail} Fix: ${b.resolution}`, b.evidence);
console.log("\nPREREQUISITES");
for (const p of guide.prerequisites) show(p.text, p.evidence);
console.log("\nREADY TO USE");
if (guide.readyToUse.status === "available") {
  for (const item of guide.readyToUse.items) {
    show(`${item.title}: ${item.instructions}`, item.evidence);
    console.log(item.kind === "app_manifest" ? item.content : item.url);
  }
} else console.log(guide.readyToUse.note);
console.log("\nSTEPS");
guide.steps.forEach((s, i) => {
  console.log(`${i + 1}. ${s.title} (${stepTime(s.effort)})\n   ${s.description}`);
  console.log(`   Agent: ${s.responsibility.agent}\n   Developer: ${s.responsibility.developer}`);
  for (const v of s.values) console.log(`   ${v.label}: ${v.value}`);
});
console.log("\nSCOPES");
for (const s of guide.scopes) show(`${s.name}: ${s.purpose} (${s.requirement}, ${s.sensitivity})`, s.evidence);
console.log("\nVERIFICATION AND WAITING");
for (const v of guide.verification) {
  show(`${v.condition}: review required = ${v.required}. Submit: ${v.submission.join("; ")}`, v.evidence);
  const { wait } = v;
  show(
    `Wait: ${wait.status}${wait.status === "estimate" ? ` ${waitInDays(wait)}` : ""}`,
    wait.evidence,
  );
}
console.log("\nUNVERIFIED OR UNKNOWN");
for (const u of guide.checkRecord.unverified) console.log(`- ${u.statement}\n    ${u.reason}`);
console.log("\nCORRECTED");
for (const c of guide.checkRecord.corrected) console.log(`- ${c.before}\n    now: ${c.after}\n    ${c.reason}`);
