import type postgres from "postgres";
import { db } from "./db.ts";

/**
 * Tries to reach our tables the way Supabase's public API does: as the "anon" and
 * "authenticated" roles. Everything happens in a transaction that is always undone.
 */

const PUBLIC_ROLES = ["anon", "authenticated"];
class Undo extends Error {}

export type AccessReport = { tables: string[]; attempts: number; problems: string[] };

export async function checkPublicAccess(): Promise<AccessReport> {
  const problems: string[] = [];
  let attempts = 0;

  const tables = await db()<{ name: string; open: boolean; policies: number }[]>`
    select quote_ident(n.nspname) || '.' || quote_ident(c.relname) as name,
      not c.relrowsecurity as open,
      (select count(*)::int from pg_policy p where p.polrelid = c.oid) as policies
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p') and n.nspname in ('app', 'public')
    order by 1`;
  if (!tables.some((t) => t.name === "app.guides")) problems.push("Our tables were not found.");
  for (const t of tables) {
    if (t.open) problems.push(`${t.name}: row level security is off`);
    if (t.policies > 0) problems.push(`${t.name}: has a policy that may let people in`);
  }

  const roles = await db()<{ rolname: string }[]>`
    select rolname from pg_roles where rolname in ${db()(PUBLIC_ROLES)}`;
  if (roles.length !== PUBLIC_ROLES.length) problems.push("Supabase's public roles were not found.");

  /** Runs one statement as a public role. Returns its rows, or null if it was refused. */
  async function attempt(sql: postgres.TransactionSql, role: string, statement: string) {
    attempts++;
    try {
      return await sql.savepoint(async (inner) => {
        await inner.unsafe(`set local role ${role}`);
        return [...(await inner.unsafe(statement))];
      });
    } catch (error) {
      if ((error as { code?: string }).code === "42501") return null;
      throw error;
    } finally {
      await sql.unsafe("reset role");
    }
  }

  const undone = db().begin(async (sql) => {
    // Something to find, so "no rows" really means hidden.
    await sql`insert into app.runs (app_name, site, status) values ('Access check', 'access-check.example', 'pretend')`;
    const read = "select count(*)::int as n from app.runs";
    const change = "update app.runs set problem = 'x' returning id";
    const remove = "delete from app.runs returning id";
    const add = "insert into app.runs (app_name, site, status) values ('x', 'x.example', 'pretend') returning id";

    for (const { rolname: role } of roles) {
      for (const { name } of tables.filter((t) => t.name.startsWith("app."))) {
        if (await attempt(sql, role, `select * from ${name}`)) problems.push(`${role} could read ${name}`);
      }
      for (const statement of [change, remove, add]) {
        if (await attempt(sql, role, statement)) problems.push(`${role} could run: ${statement}`);
      }
    }

    // Now pretend someone opened the door by mistake. Row level security must still hold.
    for (const { rolname: role } of roles) {
      await sql.unsafe(`grant usage on schema app to ${role}`);
      await sql.unsafe(`grant all on all tables in schema app to ${role}`);
      const seen = await attempt(sql, role, read);
      if (seen?.[0]?.n !== 0) problems.push(`${role} could see rows once granted access`);
      for (const statement of [change, remove, add]) {
        const rows = await attempt(sql, role, statement);
        if (rows && rows.length > 0) problems.push(`${role}, once granted access, could run: ${statement}`);
      }
    }
    throw new Undo();
  });
  await undone.catch((error) => {
    if (!(error instanceof Undo)) throw error;
  });

  return { tables: tables.map((t) => t.name), attempts, problems };
}
