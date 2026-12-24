/** Prints a saved guide as text: node scripts/show-guide.ts <run> */
import { readFileSync } from "node:fs";
import type { Evidence, Guide } from "../types/guide.ts";

const run = process.argv[2];
const guide: Guide = JSON.parse(
  readFileSync(`research-runs/${run}/guide.json`, "utf8"),
);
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
const efforts = guide.steps.flatMap((s) => s.effort ?? []);
const total = (key: "minMinutes" | "maxMinutes") =>
  efforts.reduce((sum, e) => sum + e[key], 0);
console.log(`Hands-on time: ${total("minMinutes")} to ${total("maxMinutes")} minutes (our estimate)`);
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
  console.log(`${i + 1}. ${s.title} (${s.effort?.minMinutes}-${s.effort?.maxMinutes} min)\n   ${s.description}`);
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
    `Wait: ${wait.status}${wait.status === "estimate" ? ` ${wait.minDays ?? "up to"}${wait.minDays === null ? " " : "-"}${wait.maxDays} days` : ""}`,
    wait.evidence,
  );
}
console.log("\nUNVERIFIED OR UNKNOWN");
for (const u of guide.checkRecord.unverified) console.log(`- ${u.statement}\n    ${u.reason}`);
console.log("\nCORRECTED");
for (const c of guide.checkRecord.corrected) console.log(`- ${c.before}\n    now: ${c.after}\n    ${c.reason}`);
