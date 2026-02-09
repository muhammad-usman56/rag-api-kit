import type { RagMetrics } from "../types";

export class MetricsCollector {
  private cacheHits = 0;
  private cacheMisses = 0;
  private retrievalTimeMs = 0;
  private embeddingTimeMs = 0;

  recordCacheHit(): void {
    this.cacheHits++;
  }

  recordCacheMiss(): void {
    this.cacheMisses++;
  }

  recordRetrievalTime(ms: number): void {
    this.retrievalTimeMs = ms;
  }

  recordEmbeddingTime(ms: number): void {
    this.embeddingTimeMs = ms;
  }

  snapshot(totalTimeMs: number): RagMetrics {
    return {
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      retrievalTimeMs: this.retrievalTimeMs,
      embeddingTimeMs: this.embeddingTimeMs,
      totalTimeMs,
    };
  }

  getCacheHits(): number {
    return this.cacheHits;
  }

  getCacheMisses(): number {
    return this.cacheMisses;
  }

  reset(): void {
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.retrievalTimeMs = 0;
    this.embeddingTimeMs = 0;
  }
}
