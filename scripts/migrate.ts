import pg from "pg";
import { loadEnv } from "../lib/env";
import { EMBEDDING_DIMS } from "../lib/db/schema";

loadEnv();

const { Pool } = pg;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  }

  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    console.log("Enabling pgvector extension…");
    await client.query("CREATE EXTENSION IF NOT EXISTS vector;");

    console.log("Creating tables…");
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id          SERIAL PRIMARY KEY,
        slug        TEXT NOT NULL UNIQUE,
        title       TEXT NOT NULL,
        kind        TEXT NOT NULL,
        category    TEXT,
        edition     TEXT DEFAULT 'standard',
        url         TEXT,
        metadata    JSONB,
        created_at  TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS chunks (
        id           SERIAL PRIMARY KEY,
        document_id  INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        doc_slug     TEXT NOT NULL,
        doc_title    TEXT NOT NULL,
        heading      TEXT,
        content      TEXT NOT NULL,
        embedding    vector(${EMBEDDING_DIMS}) NOT NULL
      );
    `);

    console.log("Creating vector index…");
    await client.query(`
      CREATE INDEX IF NOT EXISTS chunks_embedding_idx
      ON chunks USING hnsw (embedding vector_cosine_ops);
    `);

    console.log("Migration complete.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
