import { formatDate } from "@/lib/format";
import type { Guide } from "@/types/guide";
import { CheckedMark } from "./evidence-details";

type Listing = NonNullable<Guide["composioListing"]>;
type Entry = Extract<Listing, { status: "found" }>["entries"][number];

const link = "text-accent underline underline-offset-4";
const says = {
  yes: "Composio-managed OAuth available",
  no: "Composio-managed OAuth not available",
  not_oauth: "Listed, but it does not connect with OAuth",
};

function EntryLine({ entry }: { entry: Entry }) {
  return (
    <>
      <a href={entry.url} target="_blank" rel="noreferrer" className={link}>
        {entry.name}
      </a>
      : {says[entry.managed]}
    </>
  );
}

/** What Composio's list says. A lookup that failed is never shown as "no entry". */
export function ComposioListing({ listing }: { listing?: Listing }) {
  if (!listing || listing.status === "failed") {
    return <p className="mt-1 font-medium">We could not check Composio&apos;s directory.</p>;
  }
  const checked = `Checked on ${formatDate(listing.checkedAt)}.`;
  if (listing.status === "none") {
    return (
      <>
        <p className="mt-1 font-medium">No entry named “{listing.searched}” was found.</p>
        <p className="text-sm text-muted">{checked} It may be listed under another name.</p>
      </>
    );
  }
  const exact = listing.entries.filter((e) => e.match === "exact");
  const family = listing.entries.filter((e) => e.match === "family");
  const managed = family.filter((e) => e.managed === "yes").length;
  return (
    <>
      {exact.map((entry) => (
        <div key={entry.url} className="mt-1">
          <p className="font-medium">
            <EntryLine entry={entry} />
          </p>
          <CheckedMark on={entry.checkedByAbhinav} />
        </div>
      ))}
      {exact.length === 0 && (
        <p className="mt-1 font-medium">
          No single entry for “{listing.searched}”, but its products may be listed separately.
        </p>
      )}
      {family.length > 0 && (
        <details className="mt-1 text-sm">
          <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
            <span className="ml-1 underline underline-offset-4">
              {family.length} {exact.length > 0 && "more "}
              {family.length === 1 ? "entry starts" : "entries start"} with “{listing.searched}”,{" "}
              {managed} with managed OAuth
            </span>
          </summary>
          <ul className="mt-2 space-y-1">
            {family.map((entry) => (
              <li key={entry.url}>
                <EntryLine entry={entry} />
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="text-sm text-muted">
        {checked}
        {family.length > 0 && " Use the entry for the product you are connecting to."}
      </p>
    </>
  );
}
