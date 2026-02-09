import type { SemanticCache, CachedResponse } from "../types";
import Redis from "ioredis";
import { cosineSimilarity } from "../utils/cosine";
import { CacheError } from "../core/errors";

const CACHE_KEY = "rag:semantic:entries";
const DEFAULT_TTL_SECONDS = 3600;
const DEFAULT_SIMILARITY_THRESHOLD = 0.95;

interface StoredEntry {
  embedding: number[];
  value: CachedResponse;
  cachedAt: number;
}

export interface RedisSemanticCacheConfig {
  redisUrl: string;
  ttlSeconds?: number;
  similarityThreshold?: number;
}

export class RedisSemanticCache implements SemanticCache {
  private readonly redis: Redis;
  private readonly ttlSeconds: number;
  private readonly similarityThreshold: number;

  constructor(config: RedisSemanticCacheConfig) {
    this.redis = new Redis(config.redisUrl, { maxRetriesPerRequest: 3 });
    this.ttlSeconds = config.ttlSeconds ?? DEFAULT_TTL_SECONDS;
    this.similarityThreshold = config.similarityThreshold ?? DEFAULT_SIMILARITY_THRESHOLD;
  }

  async getBySimilarity(embedding: number[]): Promise<CachedResponse | null> {
    try {
      const raw = await this.redis.get(CACHE_KEY);
      if (!raw) return null;
      const entries: StoredEntry[] = JSON.parse(raw);
      if (entries.length === 0) return null;
      let best: { entry: StoredEntry; score: number } | null = null;
      for (const entry of entries) {
        const score = cosineSimilarity(embedding, entry.embedding);
        if (score >= this.similarityThreshold && (!best || score > best.score)) {
          best = { entry, score };
        }
      }
      return best ? best.entry.value : null;
    } catch (err) {
      throw new CacheError(
        err instanceof Error ? err.message : "Redis semantic cache get failed",
        err
      );
    }
  }

  async set(
    embedding: number[],
    value: CachedResponse,
    ttlSeconds?: number
  ): Promise<void> {
    try {
      const ttl = ttlSeconds ?? this.ttlSeconds;
      const raw = await this.redis.get(CACHE_KEY);
      const entries: StoredEntry[] = raw ? JSON.parse(raw) : [];
      entries.push({
        embedding,
        value,
        cachedAt: Date.now(),
      });
      await this.redis.setex(CACHE_KEY, ttl, JSON.stringify(entries));
    } catch (err) {
      throw new CacheError(
        err instanceof Error ? err.message : "Redis semantic cache set failed",
        err
      );
    }
  }

  async clear(): Promise<void> {
    try {
      await this.redis.del(CACHE_KEY);
    } catch (err) {
      throw new CacheError(
        err instanceof Error ? err.message : "Redis semantic cache clear failed",
        err
      );
    }
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}

export function createRedisSemanticCache(
  config: RedisSemanticCacheConfig
): RedisSemanticCache {
  return new RedisSemanticCache(config);
}
