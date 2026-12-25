import { link } from "@/components/ui/box";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { plainText } from "@/lib/evidence";
import { formatDate } from "@/lib/format";
import { sourceName } from "@/lib/source-name";
import type { Evidence, Guide, Source } from "@/types/guide";

type Claim = Guide["steps"][number]["claims"][number];

/** Says a person opened the source and confirmed this statement. */
export function CheckedMark({ on }: { on?: string }) {
  return on ? <p className="text-sm text-muted">Checked by Abhinav, {formatDate(on)}</p> : null;
}

/** A claim's label and note, with the quotes behind it on request. */
export function EvidenceDetails({
  evidence: { label, support, note },
  sources,
  checked,
}: {
  evidence: Evidence;
  sources: Source[];
  /** The claim's `checkedByAbhinav`. */
  checked?: string;
}) {
  return (
    <div className="mt-1 text-sm">
      {support.length === 0 ? (
        <EvidenceLabel label={label} />
      ) : (
        <details>
          <summary className="arrow flex w-fit items-center gap-2 py-0.5 text-xs text-muted hover:text-text">
            <EvidenceLabel label={label} />
            {quoteCount(support)}
          </summary>
          <Quotes support={support} sources={sources} />
        </details>
      )}
      {note && <p className="text-muted">{note}</p>}
      <CheckedMark on={checked} />
    </div>
  );
}

const quoteCount = (support: Evidence["support"]) => {
  const count = new Set(support.map((s) => s.quote)).size;
  return count === 1 ? "1 quote" : `${count} quotes`;
};

/** Pages behind some quotes, each once, in the order they first appear. */
const pagesOf = (support: Evidence["support"], sources: Source[]) =>
  [...new Set(support.map((s) => s.sourceId))].flatMap((id) => sources.find((s) => s.id === id) ?? []);

/**
 * Facts with their labels and quotes in full. For use inside something that opens.
 * Facts from the same page are kept together, so its link appears once.
 */
export function Claims({ claims, sources }: { claims: Claim[]; sources: Source[] }) {
  const byPage = [...Map.groupBy(claims, ({ evidence }) => pagesOf(evidence.support, sources).map((s) => s.id).join(" "))];
  return (
    <div className="space-y-4">
      {byPage.map(([pages, list]) => (
        <div key={pages}>
          <ClaimList claims={list} />
          {pagesOf(list[0].evidence.support, sources).map((s) => (
            <SourceLink key={s.id} source={s} />
          ))}
        </div>
      ))}
    </div>
  );
}

function ClaimList({ claims }: { claims: Claim[] }) {
  return (
    <ul className="mb-1.5 space-y-3">
      {claims.map(({ text, evidence, checkedByAbhinav }) => (
        <li key={text}>
          <div className="flex items-start justify-between gap-3">
            <p>{text}</p>
            <EvidenceLabel label={evidence.label} />
          </div>
          {evidence.support.length > 0 && <Quotes support={evidence.support} />}
          {evidence.note && <p className="text-muted">{evidence.note}</p>}
          <CheckedMark on={checkedByAbhinav} />
        </li>
      ))}
    </ul>
  );
}

/** Quotes from the same page share one link. Without `sources` the caller gives the links. */
export function Quotes({ support, sources = [] }: { support: Evidence["support"]; sources?: Source[] }) {
  const byQuote = Map.groupBy(support, (s) => s.quote);
  const byPages = Map.groupBy(byQuote, ([, cited]) => pagesOf(cited, sources).map((s) => s.id).join(" "));
  return (
    <div className="my-1 space-y-2 border-l-2 border-border pl-3 text-sm">
      {[...byPages].map(([pages, quotes]) => (
        <div key={pages}>
          {quotes.map(([quote]) => (
            <blockquote key={quote}>“{plainText(quote)}”</blockquote>
          ))}
          {pagesOf(quotes[0][1], sources).map((source) => (
            <SourceLink key={source.id} source={source} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SourceLink({ source }: { source: Source }) {
  return (
    <p className="text-muted">
      <a href={source.url} target="_blank" rel="noreferrer" className={link}>
        {sourceName(source)}
      </a>{" "}
      <span className="break-all">({new URL(source.url).hostname})</span>,{" "}
      {source.savedCopy ? "saved copy from" : "read"} {formatDate(source.retrievedAt)}
    </p>
  );
}
