import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

type Db = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  pool: pg.Pool | undefined;
  db: Db | undefined;
};

function getConnectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and configure it."
    );
  }
  return url;
}

/** Lazily creates the connection pool so importing this module never connects. */
export function getPool(): pg.Pool {
  if (!globalForDb.pool) {
    globalForDb.pool = new Pool({ connectionString: getConnectionString() });
  }
  return globalForDb.pool;
}

export function getDb(): Db {
  if (!globalForDb.db) {
    globalForDb.db = drizzle(getPool(), { schema });
  }
  return globalForDb.db;
}
