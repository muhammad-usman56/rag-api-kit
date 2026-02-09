import type {
  RagConfig,
  DocumentInput,
  AskOptions,
  AskResult,
  RagStats,
  SearchResult,
  VectorDocument,
} from "./types";
import { Chunker } from "./core/chunker";
import { Retriever } from "./core/retriever";
import { MemoryVectorStore } from "./adapters/memory-vector-store";
import { OpenAIEmbeddingProvider } from "./providers/openai-embedding";
import { PromptInjectionFilter } from "./security/prompt-injection-filter";
import { RedisSemanticCache } from "./cache/redis-semantic-cache";
import { MetricsCollector } from "./utils/metrics";
import { SecurityError, ConfigurationError } from "./core/errors";
import { randomUUID } from "crypto";

function assembleContext(context: SearchResult[]): string {
  return context.map((c) => c.text).join("\n\n");
}

export type RagKitConstructorConfig = Omit<RagConfig, "vectorStore"> & {
  vectorStore?: import("./types").VectorStoreConfig | import("./types").VectorStore;
  embeddingProvider?: import("./types").EmbeddingProvider;
  securityFilter?: import("./types").SecurityFilter;
};

export class RagKit {
  private readonly chunker: Chunker;
  private readonly retriever: Retriever;
  private readonly embedding: import("./types").EmbeddingProvider;
  private readonly vectorStore: import("./types").VectorStore;
  private readonly securityFilter: import("./types").SecurityFilter | null;
  private readonly semanticCache: import("./types").SemanticCache | null;
  private readonly metrics: MetricsCollector;
  private readonly cacheConfig: RagConfig["cache"];
  private chunkCount = 0;

  constructor(config: RagKitConstructorConfig) {
    if (!config.embedding && !config.embeddingProvider) {
      throw new ConfigurationError("embedding or embeddingProvider required");
    }
    if (config.embeddingProvider) {
      this.embedding = config.embeddingProvider;
    } else if (config.embedding?.provider === "openai") {
      if (!config.embedding.apiKey) {
        throw new ConfigurationError("embedding.apiKey required for OpenAI");
      }
      this.embedding = new OpenAIEmbeddingProvider({
        apiKey: config.embedding.apiKey,
        ...(config.embedding.model != null && { model: config.embedding.model }),
      });
    } else {
      throw new ConfigurationError("embedding or embeddingProvider required");
    }

    const vs = (config as RagKitConstructorConfig).vectorStore as
      | import("./types").VectorStore
      | { type: string }
      | undefined;
    if (vs && typeof (vs as import("./types").VectorStore).search === "function") {
      this.vectorStore = vs as import("./types").VectorStore;
    } else {
      this.vectorStore = new MemoryVectorStore();
    }

    this.chunker = new Chunker(config.chunk);
    this.retriever = new Retriever(
      { embedding: this.embedding, vectorStore: this.vectorStore },
      config.retrieval
    );

    this.securityFilter =
      config.security?.strict !== false
        ? new PromptInjectionFilter({
            strict: config.security?.strict ?? true,
          })
        : null;

    this.cacheConfig = config.cache;
    if (config.cache?.redisUrl) {
      this.semanticCache = new RedisSemanticCache({
        redisUrl: config.cache.redisUrl,
        ...(config.cache.ttlSeconds != null && { ttlSeconds: config.cache.ttlSeconds }),
        ...(config.cache.similarityThreshold != null && { similarityThreshold: config.cache.similarityThreshold }),
      });
    } else {
      this.semanticCache = null;
    }

    this.metrics = new MetricsCollector();
  }

  async ingest(documents: DocumentInput[]): Promise<void> {
    const chunks = this.chunker.chunk(documents);
    if (chunks.length === 0) return;
    const texts = chunks.map((c) => c.text);
    const vectors = await this.embedding.embedBatch(texts);
    const vectorDocs: VectorDocument[] = chunks.map((chunk, i) => ({
      id: randomUUID(),
      text: chunk.text,
      metadata: chunk.metadata,
      vector: vectors[i] ?? [],
    }));
    await this.vectorStore.add(vectorDocs);
    this.chunkCount += chunks.length;
  }

  async ask(query: string, options: AskOptions = {}): Promise<AskResult> {
    const startTotal = Date.now();

    if (this.securityFilter && !options.skipSecurityCheck) {
      const check = this.securityFilter.check(query);
      if (!check.safe) {
        throw new SecurityError(
          check.reason ?? "Query failed security check",
          check.pattern,
          check.reason
        );
      }
    }

    if (this.semanticCache && !options.skipCache) {
      const embedStart = Date.now();
      const queryVector = await this.embedding.embed(query);
      this.metrics.recordEmbeddingTime(Date.now() - embedStart);
      const cached = await this.semanticCache.getBySimilarity(queryVector);
      if (cached) {
        this.metrics.recordCacheHit();
        return {
          answer: cached.answer,
          context: cached.context,
          fromCache: true,
          metrics: this.metrics.snapshot(Date.now() - startTotal),
        };
      }
      this.metrics.recordCacheMiss();
    } else if (!options.skipCache) {
      this.metrics.recordCacheMiss();
    }

    const retrievalStart = Date.now();
    const context = await this.retriever.retrieve(query);
    this.metrics.recordRetrievalTime(Date.now() - retrievalStart);
    const answer = assembleContext(context);

    if (this.semanticCache && context.length > 0) {
      const queryVector = await this.embedding.embed(query);
      await this.semanticCache.set(
        queryVector,
        { answer, context, cachedAt: Date.now() },
        this.cacheConfig?.ttlSeconds
      );
    }

    return {
      answer,
      context,
      fromCache: false,
      metrics: this.metrics.snapshot(Date.now() - startTotal),
    };
  }

  stats(): RagStats {
    return {
      documentCount: this.vectorStore.size(),
      chunkCount: this.chunkCount,
      cacheHits: this.metrics.getCacheHits(),
      cacheMisses: this.metrics.getCacheMisses(),
    };
  }

  async clearCache(): Promise<void> {
    if (this.semanticCache) {
      await this.semanticCache.clear();
    }
    this.metrics.reset();
  }
}

export function createRagKit(config: RagKitConstructorConfig): RagKit {
  return new RagKit(config);
}
