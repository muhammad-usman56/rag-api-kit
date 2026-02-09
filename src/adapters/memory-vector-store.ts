import type {
  VectorStore,
  VectorDocument,
  SearchResult,
  SearchOptions,
} from "../types";
import { cosineSimilarity } from "../utils/cosine";
import { VectorStoreError } from "../core/errors";

function matchesFilter(
  doc: VectorDocument,
  filter?: Record<string, unknown>
): boolean {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, value] of Object.entries(filter)) {
    if (doc.metadata[key] !== value) return false;
  }
  return true;
}

export class MemoryVectorStore implements VectorStore {
  private documents: VectorDocument[] = [];

  async add(documents: VectorDocument[]): Promise<void> {
    try {
      for (const doc of documents) {
        if (
          doc.vector.length === 0 ||
          !doc.id ||
          typeof doc.text !== "string"
        ) {
          throw new VectorStoreError("Invalid document: id, text, and non-empty vector required");
        }
      }
      this.documents.push(...documents);
    } catch (err) {
      throw err instanceof VectorStoreError
        ? err
        : new VectorStoreError("Failed to add documents", err);
    }
  }

  async search(
    vector: number[],
    options: SearchOptions
  ): Promise<SearchResult[]> {
    try {
      const filtered = this.documents.filter((doc) =>
        matchesFilter(doc, options.metadataFilter)
      );
      const withScores = filtered.map((doc) => ({
        doc,
        score: cosineSimilarity(vector, doc.vector),
      }));
      const minScore = options.minScore ?? -1;
      const scored = withScores.filter((p) => p.score >= minScore);
      scored.sort((a, b) => b.score - a.score);
      const top = scored.slice(0, options.topK);
      return top.map(({ doc, score }) => ({
        id: doc.id,
        text: doc.text,
        metadata: doc.metadata,
        score,
      }));
    } catch (err) {
      throw err instanceof VectorStoreError
        ? err
        : new VectorStoreError("Search failed", err);
    }
  }

  async clear(): Promise<void> {
    this.documents = [];
  }

  size(): number {
    return this.documents.length;
  }
}

export function createMemoryVectorStore(): MemoryVectorStore {
  return new MemoryVectorStore();
}
