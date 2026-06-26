import pg from "pg";
import { loadEnv } from "../lib/env";
import { loadIngestDocs } from "../lib/content";
import { embedBatch } from "../lib/embeddings";

loadEnv();

const { Pool } = pg;

function toVectorLiteral(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  }

  const docs = await loadIngestDocs();
  if (docs.length === 0) {
    console.log("No content found under content/. Nothing to ingest.");
    return;
  }

  const totalChunks = docs.reduce((n, d) => n + d.chunks.length, 0);
  console.log(`Loaded ${docs.length} documents, ${totalChunks} chunks.`);

  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    console.log("Clearing existing data…");
    await client.query("TRUNCATE chunks, documents RESTART IDENTITY CASCADE;");

    for (const doc of docs) {
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO documents (slug, title, kind, category, edition)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [doc.slug, doc.title, doc.kind, doc.category ?? null, doc.edition ?? "standard"]
      );
      const documentId = rows[0].id;

      if (doc.chunks.length === 0) continue;

      const embeddings = await embedBatch(doc.chunks.map((c) => c.content));

      for (let i = 0; i < doc.chunks.length; i++) {
        const chunk = doc.chunks[i];
        await client.query(
          `INSERT INTO chunks (document_id, doc_slug, doc_title, heading, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6::vector)`,
          [
            documentId,
            doc.slug,
            doc.title,
            chunk.heading ?? null,
            chunk.content,
            toVectorLiteral(embeddings[i]),
          ]
        );
      }
      console.log(`  embedded ${doc.chunks.length} chunks for ${doc.title}`);
    }

    console.log("Ingestion complete.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
