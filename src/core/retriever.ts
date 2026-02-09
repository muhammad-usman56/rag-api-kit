import type {
  EmbeddingProvider,
  VectorStore,
  SearchResult,
  SearchOptions,
  RetrievalConfig,
} from "../types";
import { estimateTokens } from "../utils/tokens";

export interface RetrieverDeps {
  embedding: EmbeddingProvider;
  vectorStore: VectorStore;
}

export class Retriever {
  constructor(
    private readonly deps: RetrieverDeps,
    private readonly config: RetrievalConfig
  ) {}

  async retrieve(query: string): Promise<SearchResult[]> {
    const queryVector = await this.deps.embedding.embed(query);
    const options: SearchOptions = {
      topK: this.config.topK,
      ...(this.config.minScore != null && { minScore: this.config.minScore }),
    };
    const results = await this.deps.vectorStore.search(queryVector, options);
    const maxTokens = this.config.maxContextTokens;
    if (maxTokens == null || maxTokens <= 0) return results;
    let used = 0;
    const out: SearchResult[] = [];
    for (const r of results) {
      const tokens = estimateTokens(r.text);
      if (used + tokens > maxTokens) break;
      out.push(r);
      used += tokens;
    }
    return out;
  }
}

export function createRetriever(
  deps: RetrieverDeps,
  config: RetrievalConfig
): Retriever {
  return new Retriever(deps, config);
}
