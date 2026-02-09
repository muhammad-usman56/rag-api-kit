export type DocumentInput =
  | string
  | { text: string; metadata?: Record<string, unknown> };

export interface ChunkWithMeta {
  text: string;
  metadata: Record<string, unknown>;
  startIndex: number;
  endIndex: number;
}

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
  dimensions(): number;
}

export interface VectorDocument {
  id: string;
  vector: number[];
  text: string;
  metadata: Record<string, unknown>;
}

export interface SearchResult {
  id: string;
  text: string;
  metadata: Record<string, unknown>;
  score: number;
}

export interface VectorStore {
  add(documents: VectorDocument[]): Promise<void>;
  search(
    vector: number[],
    options: SearchOptions
  ): Promise<SearchResult[]>;
  clear(): Promise<void>;
  size(): number;
}

export interface SearchOptions {
  topK: number;
  minScore?: number;
  metadataFilter?: Record<string, unknown>;
}

export interface CacheLayer {
  get(key: string): Promise<CachedResponse | null>;
  set(key: string, value: CachedResponse, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface SemanticCache {
  getBySimilarity(embedding: number[]): Promise<CachedResponse | null>;
  set(embedding: number[], value: CachedResponse, ttlSeconds?: number): Promise<void>;
  clear(): Promise<void>;
}

export interface CachedResponse {
  answer: string;
  context: SearchResult[];
  cachedAt: number;
}

export interface SecurityFilter {
  check(input: string): SecurityCheckResult;
}

export interface SecurityCheckResult {
  safe: boolean;
  reason?: string;
  pattern?: string;
}

export interface RagConfig {
  embedding: EmbeddingConfig;
  vectorStore: VectorStoreConfig;
  retrieval: RetrievalConfig;
  chunk: ChunkConfig;
  cache?: CacheConfig;
  security?: SecurityConfig;
}

export interface EmbeddingConfig {
  provider: "openai";
  apiKey: string;
  model?: string;
}

export interface VectorStoreConfig {
  type: "memory";
}

export interface RetrievalConfig {
  topK: number;
  minScore?: number;
  maxContextTokens?: number;
}

export interface ChunkConfig {
  size: number;
  overlap: number;
}

export interface CacheConfig {
  redisUrl: string;
  ttlSeconds?: number;
  similarityThreshold?: number;
}

export interface SecurityConfig {
  strict: boolean;
}

export interface AskOptions {
  skipCache?: boolean;
  skipSecurityCheck?: boolean;
}

export interface AskResult {
  answer: string;
  context: SearchResult[];
  fromCache: boolean;
  metrics: RagMetrics;
}

export interface RagMetrics {
  cacheHits: number;
  cacheMisses: number;
  retrievalTimeMs: number;
  embeddingTimeMs: number;
  totalTimeMs: number;
}

export interface RagStats {
  documentCount: number;
  chunkCount: number;
  cacheHits: number;
  cacheMisses: number;
}
