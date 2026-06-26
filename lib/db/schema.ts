import {
  pgTable,
  serial,
  text,
  timestamp,
  vector,
  index,
  jsonb,
} from "drizzle-orm/pg-core";

// Dimension of the local embedding model (all-MiniLM-L6-v2 = 384).
export const EMBEDDING_DIMS = 384;

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  kind: text("kind").notNull(),
  category: text("category"),
  edition: text("edition").default("standard"),
  url: text("url"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chunks = pgTable(
  "chunks",
  {
    id: serial("id").primaryKey(),
    documentId: serial("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    docSlug: text("doc_slug").notNull(),
    docTitle: text("doc_title").notNull(),
    heading: text("heading"),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMS }).notNull(),
  },
  (table) => ({
    embeddingIdx: index("chunks_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    ),
  })
);

export type Document = typeof documents.$inferSelect;
export type Chunk = typeof chunks.$inferSelect;
