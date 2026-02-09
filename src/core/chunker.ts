import type { ChunkWithMeta, DocumentInput } from "../types";

export interface ChunkerConfig {
  size: number;
  overlap: number;
}

export class Chunker {
  constructor(private readonly config: ChunkerConfig) {
    if (config.size < 1 || config.overlap < 0 || config.overlap >= config.size) {
      throw new Error("Invalid chunk config: size >= 1, 0 <= overlap < size");
    }
  }

  chunk(documents: DocumentInput[]): ChunkWithMeta[] {
    const result: ChunkWithMeta[] = [];
    for (const doc of documents) {
      const { text, metadata = {} } = this.normalize(doc);
      const chunks = this.chunkText(text, metadata);
      result.push(...chunks);
    }
    return result;
  }

  private normalize(doc: DocumentInput): { text: string; metadata: Record<string, unknown> } {
    if (typeof doc === "string") {
      return { text: doc.trim(), metadata: {} };
    }
    return {
      text: doc.text.trim(),
      metadata: doc.metadata ?? {},
    };
  }

  private chunkText(
    text: string,
    metadata: Record<string, unknown>
  ): ChunkWithMeta[] {
    if (!text) return [];
    const tokens = this.tokenize(text);
    const step = Math.max(1, this.config.size - this.config.overlap);
    const chunks: ChunkWithMeta[] = [];
    let start = 0;
    while (start < tokens.length) {
      const slice = tokens.slice(start, start + this.config.size);
      const chunkText = slice.join(" ").trim();
      const charStart = this.indexOfToken(text, tokens, start);
      const charEnd =
        start + slice.length >= tokens.length
          ? text.length
          : this.indexOfToken(text, tokens, start + slice.length);
      chunks.push({
        text: chunkText,
        metadata: { ...metadata },
        startIndex: charStart,
        endIndex: charEnd,
      });
      if (start + this.config.size >= tokens.length) break;
      start += step;
    }
    return chunks;
  }

  private tokenize(text: string): string[] {
    return text.split(/\s+/).filter(Boolean);
  }

  private indexOfToken(
    text: string,
    _tokens: string[],
    tokenIndex: number
  ): number {
    let pos = 0;
    let count = 0;
    const pattern = /\S+/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null && count < tokenIndex) {
      count++;
      pos = match.index;
    }
    if (count < tokenIndex) return text.length;
    return pos;
  }
}

export function createChunker(config: ChunkerConfig): Chunker {
  return new Chunker(config);
}
