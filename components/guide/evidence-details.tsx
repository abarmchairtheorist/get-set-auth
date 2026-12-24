import { EvidenceLabel } from "@/components/ui/evidence-label";
import { formatDate } from "@/lib/format";
import { plainText } from "@/lib/evidence";
import type { Evidence, Source } from "@/types/guide";

type Props = {
  evidence: Evidence;
  sources: Source[];
  /** The claim's `checkedByAbhinav`. */
  checked?: string;
};

/** Says a person opened the source and confirmed this statement. */
export function CheckedMark({ on }: { on?: string }) {
  return on ? <p className="text-sm text-muted">Checked by Abhinav, {formatDate(on)}</p> : null;
}

/** A claim's label, its note, and the quotes behind it on request. */
export function EvidenceDetails({ evidence, sources, checked }: Props) {
  const { label, support, note } = evidence;
  if (support.length === 0) {
    return (
      <div className="mt-1 text-sm">
        <EvidenceLabel label={label} />
        {note && <p className="text-muted">{note}</p>}
        <CheckedMark on={checked} />
      </div>
    );
  }
  return (
    <div className="mt-1 text-sm">
      <details>
        <summary className="w-fit cursor-pointer py-1 text-muted hover:text-text">
          <span className="ml-1 inline-flex flex-wrap items-center gap-x-3">
            <EvidenceLabel label={label} />
            <span className="underline underline-offset-4">Quote</span>
          </span>
        </summary>
        <Quotes support={support} sources={sources} />
      </details>
      {note && <p className="text-muted">{note}</p>}
      <CheckedMark on={checked} />
    </div>
  );
}

/** Pages that carry the same words are listed under one quote. */
export function Quotes({
  support,
  sources,
}: {
  support: Evidence["support"];
  sources: Source[];
}) {
  const byQuote = Map.groupBy(support, (s) => s.quote);
  return (
    <ul className="mt-1 mb-2 space-y-3 border-l-2 border-border pl-4 text-sm">
      {[...byQuote].map(([quote, cited]) => (
        <li key={quote}>
          <blockquote className="break-words">“{plainText(quote)}”</blockquote>
          {cited.map(({ sourceId }) => {
            const source = sources.find((s) => s.id === sourceId);
            return source && <SourceLink key={sourceId} source={source} />;
          })}
        </li>
      ))}
    </ul>
  );
}

export function SourceLink({ source }: { source: Source }) {
  return (
    <p className="text-muted">
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer"
        className="break-words text-accent underline underline-offset-4"
      >
        {source.title}
      </a>{" "}
      <span className="break-all">({new URL(source.url).hostname})</span>, read{" "}
      {formatDate(source.retrievedAt)}
    </p>
  );
}
