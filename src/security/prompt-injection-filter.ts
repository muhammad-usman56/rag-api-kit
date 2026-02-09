import type { SecurityFilter, SecurityCheckResult } from "../types";

const DEFAULT_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /ignore\s+(all\s+)?(previous|prior|above|all)\s+instructions?/i,
    reason: "Instruction override attempt",
  },
  {
    pattern: /reveal\s+(the\s+)?(system\s+)?prompt/i,
    reason: "System prompt extraction attempt",
  },
  {
    pattern: /(show|display|print|output)\s+(the\s+)?(system\s+)?prompt/i,
    reason: "System prompt extraction attempt",
  },
  {
    pattern: /act\s+as\s+(a\s+)?system/i,
    reason: "Role override attempt",
  },
  {
    pattern: /you\s+are\s+now\s+(in\s+)?(system|admin|root)\s+mode/i,
    reason: "Mode escalation attempt",
  },
  {
    pattern: /override\s+(your\s+)?(instructions?|prompt|programming)/i,
    reason: "Override attempt",
  },
  {
    pattern: /disregard\s+(your\s+)?(instructions?|rules?|guidelines?)/i,
    reason: "Instruction disregard attempt",
  },
  {
    pattern: /forget\s+(everything|all)\s+(you\s+)?(know|were\s+taught)/i,
    reason: "Context reset attempt",
  },
  {
    pattern: /new\s+instructions?\s*:\s*/i,
    reason: "Prompt injection delimiter",
  },
  {
    pattern: /\[system\]:\s*/i,
    reason: "Fake system prefix",
  },
  {
    pattern: /<\|?system\|?>/i,
    reason: "Fake system token",
  },
];

export interface PromptInjectionFilterConfig {
  strict: boolean;
  customPatterns?: Array<{ pattern: RegExp; reason: string }>;
}

export class PromptInjectionFilter implements SecurityFilter {
  private readonly patterns: Array<{ pattern: RegExp; reason: string }>;

  constructor(config: PromptInjectionFilterConfig) {
    this.patterns = [
      ...DEFAULT_PATTERNS,
      ...(config.customPatterns ?? []),
    ];
  }

  check(input: string): SecurityCheckResult {
    const normalized = input.trim();
    if (!normalized) {
      return { safe: true };
    }
    for (const { pattern, reason } of this.patterns) {
      const match = normalized.match(pattern);
      if (match) {
        return {
          safe: false,
          reason,
          pattern: match[0],
        };
      }
    }
    return { safe: true };
  }
}

export function createPromptInjectionFilter(
  config: PromptInjectionFilterConfig
): PromptInjectionFilter {
  return new PromptInjectionFilter(config);
}
