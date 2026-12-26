/** Keeps a number and its unit on one line. Changes only the space between them. */
const UNIT = /(\d) (?=(?:min|s|hours?|(?:business |idle |calendar )?days?|weeks?|months?|years?|reviews)\b)/g;

export const keepUnits = (text: string) => text.replace(UNIT, "$1\u00a0");

/** Quotes, titles, addresses and values to copy stay exactly as they are. */
const EXACT = new Set(["quote", "url", "value", "content", "id", "sourceId", "slug", "sources", "products"]);

/** The same guide with every number kept beside its unit. For showing, never for saving. */
export function unbroken<T>(data: T): T {
  if (typeof data === "string") return keepUnits(data) as T;
  if (Array.isArray(data)) return data.map((item) => unbroken(item)) as T;
  if (data && typeof data === "object") {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, EXACT.has(key) ? value : unbroken(value)]),
    ) as T;
  }
  return data;
}
