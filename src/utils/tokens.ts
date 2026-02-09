export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function truncateToTokenLimit(
  chunks: Array<{ text: string; [key: string]: unknown }>,
  maxTokens: number
): Array<{ text: string; [key: string]: unknown }> {
  let used = 0;
  const result: Array<{ text: string; [key: string]: unknown }> = [];
  for (const chunk of chunks) {
    const tokens = estimateTokens(chunk.text);
    if (used + tokens > maxTokens) break;
    result.push(chunk);
    used += tokens;
  }
  return result;
}
