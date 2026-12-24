/**
 * Creates the tables in the database from DATABASE_URL, then checks that saving
 * and reading work and that the public cannot reach the tables. Safe to run
 * again. It removes only its own test row.
 *
 *   npm run db:setup
 */
import { readFileSync } from "node:fs";
import { checkPublicAccess } from "../lib/db-access.ts";
import { closeDb, db, describeDbError } from "../lib/db.ts";
import { createPretendRun, findRun } from "../lib/runs.ts";

try {
  await db().unsafe(readFileSync("db/schema.sql", "utf8")).simple();
  console.log("Tables are ready.");
  const run = await createPretendRun("Setup check", "setup-check.example");
  const found = await findRun(run.id);
  await db()`delete from app.runs where id = ${run.id}`;
  if (found?.site !== run.site) throw new Error("The test row did not come back");
  console.log("Saving and reading work.");

  const { tables, attempts, problems } = await checkPublicAccess();
  for (const problem of problems) console.error(`Public access problem: ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
  else console.log(`The public cannot read or change our ${tables.length} tables (${attempts} attempts, all blocked).`);
} catch (error) {
  console.error(describeDbError(error));
  const code = (error as { code?: string }).code;
  if (code === "28P01") console.error("The password was not accepted.");
  if (code === "ENOTFOUND" || code === "CONNECT_TIMEOUT") {
    console.error("The address could not be reached. Use the Session pooler address.");
  }
  process.exitCode = 1;
} finally {
  await closeDb();
}
