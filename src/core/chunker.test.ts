import { describe, it, expect } from "vitest";
import { Chunker } from "./chunker";

describe("Chunker", () => {
  it("chunks text by token count with overlap", () => {
    const chunker = new Chunker({ size: 5, overlap: 1 });
    const chunks = chunker.chunk(["one two three four five six seven eight"]);
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks[0].text).toBeDefined();
    expect(chunks[0].metadata).toEqual({});
    expect(chunks[0].startIndex).toBe(0);
  });

  it("preserves metadata", () => {
    const chunker = new Chunker({ size: 2, overlap: 0 });
    const chunks = chunker.chunk([
      { text: "a b c d", metadata: { source: "test" } },
    ]);
    expect(chunks.every((c) => c.metadata?.source === "test")).toBe(true);
  });

  it("rejects invalid config", () => {
    expect(() => new Chunker({ size: 0, overlap: 0 })).toThrow();
    expect(() => new Chunker({ size: 5, overlap: 5 })).toThrow();
  });
});
