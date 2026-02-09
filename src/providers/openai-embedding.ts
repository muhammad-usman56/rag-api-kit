import type { EmbeddingProvider } from "../types";
import OpenAI from "openai";
import { EmbeddingError } from "../core/errors";

export interface OpenAIEmbeddingConfig {
  apiKey: string;
  model?: string;
}

const DEFAULT_MODEL = "text-embedding-3-small";

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private readonly client: OpenAI;
  private readonly model: string;
  private _dimensions: number | null = null;

  constructor(config: OpenAIEmbeddingConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.model = config.model ?? DEFAULT_MODEL;
  }

  async embed(text: string): Promise<number[]> {
    const batch = await this.embedBatch([text]);
    return batch[0] ?? [];
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    try {
      const filtered = texts.filter((t) => t.trim().length > 0);
      if (filtered.length === 0) return texts.map(() => []);
      const response = await this.client.embeddings.create({
        model: this.model,
        input: filtered,
      });
      const vectors = response.data
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .map((e) => e.embedding);
      if (response.data[0]?.embedding) {
        this._dimensions = response.data[0].embedding.length;
      }
      const result: number[][] = [];
      let j = 0;
      for (const t of texts) {
        if (t.trim().length === 0) {
          result.push(this.emptyVector());
        } else {
          result.push(vectors[j] ?? this.emptyVector());
          j++;
        }
      }
      return result;
    } catch (err) {
      throw new EmbeddingError(
        err instanceof Error ? err.message : "OpenAI embedding failed",
        err
      );
    }
  }

  dimensions(): number {
    if (this._dimensions != null) return this._dimensions;
    return 1536;
  }

  private emptyVector(): number[] {
    const d = this.dimensions();
    return new Array(d).fill(0);
  }
}

export function createOpenAIEmbeddingProvider(
  config: OpenAIEmbeddingConfig
): OpenAIEmbeddingProvider {
  return new OpenAIEmbeddingProvider(config);
}
