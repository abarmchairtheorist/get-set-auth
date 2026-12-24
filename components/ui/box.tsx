import type { ReactNode } from "react";

/** The bordered box that most lists sit in, with a line between rows. */
export const box = "rounded-lg border border-border bg-raised divide-y divide-border";

export const link = "text-accent underline underline-offset-[3px]";

/** What a set of labels means. */
export function KeyList({ rows }: { rows: { id: string; term: ReactNode; text: string }[] }) {
  return (
    <dl className={box}>
      {rows.map(({ id, term, text }) => (
        <div key={id} className="px-3.5 py-2.5 sm:flex sm:gap-4">
          <dt className="sm:w-[160px] sm:shrink-0">{term}</dt>
          <dd className="mt-1 sm:mt-0">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

const tiles = ["#6d3bd1", "#167a46", "#c2361d", "#b54700", "#0f766e", "#1d4ed8"];
/** Chosen by hand for the apps on the home page, so neighbours differ. */
const chosen: Record<string, number> = { slack: 0, shopify: 1, zoho: 2, swiggy: 3, spotify: 4, zerodha: 5 };

/** The app's first letter on a colour. Never a company's logo. */
export function LetterTile({ name }: { name: string }) {
  const sum = [...name].reduce((n, c) => n + c.codePointAt(0)!, 0);
  return (
    <span
      aria-hidden="true"
      style={{ background: tiles[chosen[name.toLowerCase()] ?? sum % tiles.length] }}
      className="grid size-[26px] shrink-0 place-items-center rounded-[7px] font-display text-sm leading-none font-semibold text-white"
    >
      {[...name][0]?.toUpperCase()}
    </span>
  );
}
