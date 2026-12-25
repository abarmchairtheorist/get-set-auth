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

const UNIT = "(?:(?:business|calendar) )?(?:min|minutes?|hours?|days?|weeks?|months?|years?)\\b";
const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** The site's house style: US spelling, numerals for times, and ranges written with "to". */
const style: [RegExp, string | ((found: string) => string)][] = [
  [/\b(behavi|col|fav|hon)our/gi, "$1or"],
  [/\b(organ|author|recogn|custom|initial|minim|util|synchron|summar|final)is(e[ds]?|ing|ation|ations)\b/gi, "$1iz$2"],
  [/\b(label|cancel)l(ed|ing)\b/gi, "$1$2"],
  [/\bset-up\b/g, "setup"],
  [/\bSOC2\b/g, "SOC 2"],
  [new RegExp(`(\\d) ?[-–] ?(\\d+)(?= ${UNIT})`, "g"), "$1 to $2"],
  [new RegExp(`(\\d+)\\+ (${UNIT})`, "g"), "$1 $2 or more"],
  [
    new RegExp(`\\b(?:${NUMBERS.join("|")})(?= ${UNIT})`, "gi"),
    (word) => String(NUMBERS.indexOf(word.toLowerCase()) + 1),
  ],
];

/** Anything in quotation marks or code marks is somebody else's wording. */
const QUOTED = /("[^"]*"|“[^”]*”|`[^`]*`)/;

const styled = (text: string) =>
  text
    .split(QUOTED)
    .map((part, i) =>
      i % 2 === 1 ? part : style.reduce((t, [from, to]) => t.replace(from, to as string), part),
    )
    .join("");

export function plain(text: string): string {
  return styled(ourWords(text));
}

function ourWords(text: string): string {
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

/** Quotes, names, addresses, values to copy and earlier wording must stay exactly as they are. */
const EXACT = new Set([
  "quote",
  "url",
  "value",
  "content",
  "id",
  "sourceId",
  "slug",
  "sources",
  "products",
  "types",
  "appName",
  "before",
]);

export function plainGuide<T>(data: T, key = ""): T {
  if (EXACT.has(key)) return data;
  if (typeof data === "string") return plain(data) as T;
  if (Array.isArray(data)) return data.map((item) => plainGuide(item, key)) as T;
  if (data && typeof data === "object") {
    return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, plainGuide(v, k)])) as T;
  }
  return data;
}
