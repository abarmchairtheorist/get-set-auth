/**
 * "Claims" and "evidence" are our words for research notes. A reader has only
 * seen a guide, so its text talks about pages and quotes instead.
 *
 * Only our own phrases are matched. "The claims include an email" stays, because
 * OAuth has token claims too.
 */
const OURS =
  "(?:advise|answer|confirm|cover|describe|establish|explain|give|indicate|mention|say|settle|specify|state|support)";
const SAID =
  "(?:(?:also |only )?" + OURS + "|(?:do not|don't|does not|doesn't) (?:directly |explicitly )?" + OURS + ")";
const KIND = "(?:(?:available|checked|given|kept|provided|supplied) )?";

const phrases: [RegExp, string][] = [
  [new RegExp(`\\b(the|these|our) ${KIND}claims(?= ${SAID}\\b)`, "gi"), "the pages we read"],
  [new RegExp(`\\b(no) ${KIND}claim(?= ${OURS}s\\b)`, "gi"), "no page we read"],
  [
    new RegExp(
      `(?<=\\b(?:answered|confirmed|covered|described|found|given|mentioned|settled|stated|supported) (?:by|in) )(the) ${KIND}claims\\b`,
      "gi",
    ),
    "the pages we read",
  ],
  [new RegExp(`\\b(the) ${KIND}evidence(?: and context)?(?= ${SAID}\\b)`, "gi"), "the quotes we used"],
];

export function plain(text: string): string {
  return phrases
    .reduce(
      (t, [ours, theirs]) =>
        t.replace(ours, (found) =>
          found[0] === found[0].toUpperCase() ? theirs[0].toUpperCase() + theirs.slice(1) : theirs,
        ),
      text,
    )
    .replace(/\b(the quotes we used) (?:does not|doesn't)\b/gi, "$1 do not");
}

/** Quotes, addresses and values to copy must stay exactly as they are. */
const EXACT = new Set(["quote", "url", "value", "content", "id", "sourceId", "slug"]);

export function plainGuide<T>(data: T, key = ""): T {
  if (typeof data === "string") return (EXACT.has(key) ? data : plain(data)) as T;
  if (Array.isArray(data)) return data.map((item) => plainGuide(item, key)) as T;
  if (data && typeof data === "object") {
    return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, plainGuide(v, k)])) as T;
  }
  return data;
}
