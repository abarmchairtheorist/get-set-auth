import { link } from "@/components/ui/box";
import { EvidenceLabel } from "@/components/ui/evidence-label";
import { plainText } from "@/lib/evidence";
import { formatDate } from "@/lib/format";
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

/** Facts with their labels and quotes in full. For use inside something that opens. */
export function Claims({ claims, sources }: { claims: Claim[]; sources: Source[] }) {
  return (
    <ul className="space-y-3">
      {claims.map(({ text, evidence, checkedByAbhinav }) => (
        <li key={text}>
          <div className="flex items-start justify-between gap-3">
            <p>{text}</p>
            <EvidenceLabel label={evidence.label} />
          </div>
          {evidence.support.length > 0 && <Quotes support={evidence.support} sources={sources} />}
          {evidence.note && <p className="text-muted">{evidence.note}</p>}
          <CheckedMark on={checkedByAbhinav} />
        </li>
      ))}
    </ul>
  );
}

/** Pages that carry the same words are listed under one quote. */
export function Quotes({ support, sources }: { support: Evidence["support"]; sources: Source[] }) {
  const byQuote = Map.groupBy(support, (s) => s.quote);
  return (
    <ul className="my-1 space-y-2 border-l-2 border-border pl-3 text-sm">
      {[...byQuote].map(([quote, cited]) => (
        <li key={quote}>
          <blockquote>“{plainText(quote)}”</blockquote>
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
      <a href={source.url} target="_blank" rel="noreferrer" className={link}>
        {source.title}
      </a>{" "}
      <span className="break-all">({new URL(source.url).hostname})</span>, read{" "}
      {formatDate(source.retrievedAt)}
    </p>
  );
}
