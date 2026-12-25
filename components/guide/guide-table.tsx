"use client";

import Link from "next/link";
import { useState } from "react";
import { LetterTile, link } from "@/components/ui/box";
import { StatusBadge, statuses, type StatusName } from "./status-badge";

/** Short values only, worked out on the server. The guide has the full wording. */
export type GuideRow = {
  slug: string;
  name: string;
  status: StatusName;
  testApp: string;
  approval: string;
  wait: string;
  blocker: { text: string; id: string } | null;
  tested: string;
  researched: string;
};

const columns = [
  "App",
  "Status",
  "Time to a test app",
  "Approval",
  "Approval wait",
  "Main blocker",
  "Tested",
  "Researched",
];
const field = "rounded-[7px] border border-control bg-raised px-3 py-[7px] text-sm";

export function GuideTable({ rows }: { rows: GuideRow[] }) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<StatusName | "all">("all");
  const wanted = name.trim().toLowerCase();
  const shown = rows.filter(
    (r) => r.name.toLowerCase().includes(wanted) && (status === "all" || r.status === status),
  );

  return (
    <>
      <div role="search" aria-label="Filter guides" className="mb-3 flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 text-sm font-medium sm:max-w-[240px]">
          App name
          <input
            type="search"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
            className={`${field} mt-1 block w-full font-normal`}
          />
        </label>
        <label className="text-sm font-medium">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusName | "all")}
            className={`${field} mt-1 block font-normal`}
          >
            <option value="all">All</option>
            {(Object.keys(statuses) as StatusName[]).map((s) => (
              <option key={s} value={s}>
                {statuses[s].name}
              </option>
            ))}
          </select>
        </label>
        <p role="status" className="py-2 text-sm text-muted">
          {shown.length === rows.length
            ? `${rows.length} ${rows.length === 1 ? "guide" : "guides"}`
            : `${shown.length} of ${rows.length} guides`}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-lg border border-border bg-raised px-4 py-3.5">No guide matches this filter.</p>
      ) : (
        <>
          <Table rows={shown} />
          <Rows rows={shown} />
        </>
      )}

      <p className="mt-4">
        Can’t find your app?{" "}
        <Link href="/search" className={link}>
          Research it
        </Link>
      </p>
    </>
  );
}

const Blocker = ({ row }: { row: GuideRow }) =>
  row.blocker ? (
    <Link href={`/guides/${row.slug}#${row.blocker.id}`} className="hover:text-accent hover:underline">
      {row.blocker.text}
    </Link>
  ) : (
    "None found"
  );

function Table({ rows }: { rows: GuideRow[] }) {
  return (
    <div className="hidden overflow-hidden rounded-lg border border-border bg-raised md:block">
      <table className="w-full text-left text-sm/[18px] [overflow-wrap:break-word]">
        <caption className="sr-only">Guides</caption>
        <thead className="bg-surface text-xs text-muted">
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-2.5 py-2 font-medium first:pl-3.5 last:pr-3.5">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.slug} className="align-top *:px-2.5 *:py-3 *:first:pl-3.5 *:last:pr-3.5">
              <th scope="row" className="font-normal">
                <Link href={`/guides/${r.slug}`} className="type-name flex items-center gap-2 hover:text-accent">
                  <LetterTile name={r.name} />
                  {r.name}
                </Link>
              </th>
              <td>
                <StatusBadge label={r.status} />
              </td>
              <td>{r.testApp}</td>
              <td>{r.approval}</td>
              <td>{r.wait}</td>
              <td className="w-[21%]">
                <Blocker row={r} />
              </td>
              <td>{r.tested}</td>
              <td className="xl:whitespace-nowrap">{r.researched}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The same facts for phones. */
function Rows({ rows }: { rows: GuideRow[] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-raised md:hidden">
      {rows.map((r) => (
        <li key={r.slug} className="px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <LetterTile name={r.name} />
            <Link href={`/guides/${r.slug}`} className="type-name min-w-0 flex-1 hover:text-accent">
              {r.name}
            </Link>
            <StatusBadge label={r.status} />
          </div>
          <dl className="mt-1.5 text-sm/[19px]">
            {[
              [columns[2], r.testApp],
              [columns[3], r.approval],
              [columns[4], r.wait],
              [columns[5], <Blocker key="blocker" row={r} />],
              [columns[6], r.tested],
              [columns[7], r.researched],
            ].map(([term, value], i) => (
              <div key={i} className="grid grid-cols-[118px_1fr] gap-2">
                <dt className="text-muted">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
