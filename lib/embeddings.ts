import {
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";
import { EMBEDDING_DIMS } from "./db/schema";

// Local, key-free embedding model. all-MiniLM-L6-v2 outputs 384-dim vectors
// and runs on CPU via ONNX. The model is downloaded once and cached locally.
const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2";

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

// Narrow the heavily-overloaded pipeline() signature to avoid TS2590.
const createPipeline = pipeline as unknown as (
  task: "feature-extraction",
  model: string
) => Promise<FeatureExtractionPipeline>;

function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = createPipeline("feature-extraction", EMBEDDING_MODEL);
  }
  return extractorPromise;
}

export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await embedBatch([text]);
  return embedding;
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const extractor = await getExtractor();
  const output = await extractor(texts, {
    pooling: "mean",
    normalize: true,
  });
  const embeddings = output.tolist() as number[][];
  embeddings.forEach(assertDims);
  return embeddings;
}

function assertDims(embedding: number[]) {
  if (embedding.length !== EMBEDDING_DIMS) {
    throw new Error(
      `Embedding dimension mismatch: expected ${EMBEDDING_DIMS}, got ${embedding.length}. ` +
        `EMBEDDING_DIMS (lib/db/schema.ts) must match the EMBEDDING_MODEL's output size.`
    );
  }
}
