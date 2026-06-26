import { sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { embedQuery } from "../embeddings";

export interface RetrievedChunk {
  docSlug: string;
  docTitle: string;
  heading: string | null;
  content: string;
  similarity: number;
}

/**
 * Embeds the query and returns the top-k most similar chunks via pgvector
 * cosine distance. Returns [] if the store is empty or unavailable.
 */
export async function retrieve(
  query: string,
  topK = 6
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedQuery(query);
  const vectorLiteral = `[${queryEmbedding.join(",")}]`;

  try {
    const result = await getDb().execute(sql`
      SELECT
        doc_slug    AS "docSlug",
        doc_title   AS "docTitle",
        heading,
        content,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM chunks
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${topK}
    `);
    const rows = (result as unknown as { rows: RetrievedChunk[] }).rows ?? [];
    return rows;
  } catch (err) {
    console.error("[retrieve] query failed:", err);
    return [];
  }
}

/** Builds the numbered context block and the source list for citations. */
export function formatContext(chunks: RetrievedChunk[]): {
  context: string;
  sources: { index: number; title: string; slug: string; heading: string | null }[];
} {
  const sources = chunks.map((c, i) => ({
    index: i + 1,
    title: c.docTitle,
    slug: c.docSlug,
    heading: c.heading,
  }));
  const context = chunks
    .map((c, i) => {
      const label = c.heading ? `${c.docTitle} - ${c.heading}` : c.docTitle;
      return `[${i + 1}] ${label}\n${c.content}`;
    })
    .join("\n\n---\n\n");
  return { context, sources };
}
