import { mkdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

/** A real Postgres engine inside Node, reachable only from this computer. */
export async function startLocalDb(options: { folder?: string; port: number }) {
  if (options.folder) mkdirSync(options.folder, { recursive: true });
  const engine = await PGlite.create(options.folder);
  await engine.exec(readFileSync("db/schema.sql", "utf8"));
  const server = new PGLiteSocketServer({
    db: engine,
    host: "127.0.0.1",
    port: options.port,
    maxConnections: 20,
  });
  await server.start();
  return {
    url: `postgres://postgres@${server.getServerConn()}/postgres`,
    stop: async () => {
      await server.stop();
      await engine.close();
    },
  };
}
