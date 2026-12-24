import type { Guide } from "@/types/guide";

/** The split over the whole setup. Each step gives its own. */
export function WhoActs({ guide }: { guide: Guide }) {
  const { agent, developer } = guide.responsibilitySummary;
  return (
    <div id="who-acts" className="mb-2.5 rounded-lg border border-border bg-raised px-3.5 py-3">
      <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {[
          ["What your AI assistant can do", agent],
          ["What you need to do yourself", developer],
        ].map(([term, text]) => (
          <div key={term}>
            <dt className="font-medium text-accent">{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-sm text-muted">
        This means a coding assistant you already use, such as Claude Code or Cursor. Get Set Auth doesn’t do
        the setup for you.
      </p>
    </div>
  );
}
