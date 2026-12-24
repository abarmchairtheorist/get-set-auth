import type { Guide } from "../types/guide.ts";

/**
 * Looks an app up in Composio's public list of toolkits. It is one plain page,
 * so this costs nothing and uses no model. If anything about the page is not as
 * expected the answer is "failed", never "none".
 */

export type Listing = NonNullable<Guide["composioListing"]>;
type Entry = Extract<Listing, { status: "found" }>["entries"][number];

export const COMPOSIO_LIST = "https://docs.composio.dev/toolkits";
/** Says that existing users must reconnect, because a token belongs to one app. */
export const COMPOSIO_SWITCH = "https://docs.composio.dev/docs/migration-guide/managed-to-own-app";
const TIMEOUT_MS = 8000;
const COLUMNS = "| Toolkit | Slug | Tools | Triggers | Auth | Managed App |";
const ROW =
  /^\| \[(.+?)\]\((\/toolkits\/[\w-]+)\.md\) \| `([^`]+)` \| [^|]* \| [^|]* \| [^|]* \| (Yes|No|—) \|$/;
const MANAGED = { Yes: "yes", No: "no", "—": "not_oauth" } as const;

type Row = Omit<Entry, "match"> & { slug: string };

/** Every entry in the list. Throws if the page is not complete or not as we know it. */
export function readList(page: string): Row[] {
  const total = Number(page.match(/Composio supports ([\d,]+) toolkits/)?.[1].replace(/,/g, ""));
  if (!page.includes(COLUMNS) || !total) throw new Error("Composio's list has changed");
  const rows = page.split("\n").flatMap((line): Row[] => {
    const [quote, name, path, slug, managed] = line.trim().match(ROW) ?? [];
    return quote
      ? [
          {
            name,
            slug,
            url: `https://docs.composio.dev${path}`,
            managed: MANAGED[managed as keyof typeof MANAGED],
            quote,
          },
        ]
      : [];
  });
  // A row we could not read might be the app we were asked about.
  if (rows.length !== total) throw new Error(`Read ${rows.length} of ${total} entries`);
  return rows;
}

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** The entry with this name, then the ones that start with it, such as "Zoho" and "Zoho Mail". */
export function matchEntries(rows: Row[], name: string): Entry[] {
  const wanted = letters(name);
  if (!wanted) return [];
  const start = `${name.trim().toLowerCase()} `;
  const found = rows.flatMap(({ slug, ...row }) => {
    const exact = letters(row.name) === wanted || letters(slug) === wanted;
    if (!exact && !row.name.toLowerCase().startsWith(start)) return [];
    return [{ ...row, match: exact ? ("exact" as const) : ("family" as const) }];
  });
  return found.sort((a, b) => Number(b.match === "exact") - Number(a.match === "exact"));
}

/** "monday" for monday.com. Null where the first part may not be the company's name. */
const siteName = (site: string) => {
  const parts = site.split(".");
  return parts.length === 2 && parts[0].length > 2 ? parts[0] : null;
};

async function getList(): Promise<string> {
  const response = await fetch(`${COMPOSIO_LIST}.md`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Composio answered ${response.status}`);
  return response.text();
}

export async function lookUpComposio(
  name: string,
  site: string,
  get: () => Promise<string> = getList,
): Promise<Listing> {
  const checkedAt = new Date().toISOString();
  try {
    const rows = readList(await get());
    for (const searched of [name, siteName(site)]) {
      const entries = searched ? matchEntries(rows, searched) : [];
      if (searched && entries.length > 0) return { status: "found", checkedAt, searched, entries };
    }
    return { status: "none", checkedAt, searched: name };
  } catch (error) {
    console.error(`Composio lookup failed: ${(error as Error).message}`);
    return { status: "failed", checkedAt };
  }
}
