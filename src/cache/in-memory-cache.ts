import type { CacheLayer, CachedResponse } from "../types";

interface Entry {
  value: CachedResponse;
  expiresAt: number | null;
}

export class InMemoryCache implements CacheLayer {
  private store = new Map<string, Entry>();

  async get(key: string): Promise<CachedResponse | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt != null && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: CachedResponse, ttlSeconds?: number): Promise<void> {
    const expiresAt =
      ttlSeconds != null ? Date.now() + ttlSeconds * 1000 : null;
    this.store.set(key, { value, expiresAt });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async clear(): Promise<void> {
    this.store.clear();
  }
}

export function createInMemoryCache(): InMemoryCache {
  return new InMemoryCache();
}
