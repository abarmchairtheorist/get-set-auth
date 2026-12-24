import postgres from "postgres";

/** Server only. DATABASE_URL holds a password, so never print it or an error's input. */

type Sql = postgres.Sql;
const shared = globalThis as typeof globalThis & { sql?: { url: string; sql: Sql } };

export class NoDatabaseError extends Error {}

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export function db(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new NoDatabaseError("DATABASE_URL is not set.");
  if (shared.sql?.url === url) return shared.sql.sql;
  if (!URL.canParse(url) || /[[\]]/.test(decodeURIComponentSafe(new URL(url).password))) {
    throw new NoDatabaseError(
      "DATABASE_URL is not a valid address. Check that you replaced the password placeholder, brackets included.",
    );
  }
  const local = ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
  const sql = postgres(url, {
    // Encrypted, but Supabase's certificate is not checked against its own root.
    ssl: local ? false : "require",
    // The local test database is one engine and mixes up simultaneous connections.
    max: local ? 1 : 5,
    connect_timeout: 8,
    idle_timeout: 20,
    // By default the wait grows with every failure, and pages hang during an outage.
    backoff: () => 0.5,
    // Works with every kind of Supabase connection address.
    prepare: false,
    onnotice: () => {},
  });
  shared.sql = { url, sql };
  return sql;
}

export async function closeDb(): Promise<void> {
  await shared.sql?.sql.end({ timeout: 5 });
  shared.sql = undefined;
}

/** Says what went wrong without repeating the address or any data. */
export function describeDbError(error: unknown): string {
  if (error instanceof NoDatabaseError) return error.message;
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? `Database error ${code}` : "Database error";
}

function decodeURIComponentSafe(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
