// USD per million tokens, from Anthropic's price list. Cache writes use the default 5-minute TTL (1.25x input).
// Cache reads are not a fixed share of input: 0.05x on Opus and Sonnet 5.5, 0.1x on Haiku 5.5.
interface ClaudePrice {
  input: number;
  output: number;
  cacheRead: number;
}

const CLAUDE_PRICES: Record<string, ClaudePrice> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01 },
};

export const CLAUDE_MODEL_NAMES: { id: string; name: string }[] = [
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' },
];

export function claudePrice(model: string): { input: number; output: number } | null {
  const price = CLAUDE_PRICES[model];
  return price ? { input: price.input, output: price.output } : null;
}

// Haiku 5.5 bills a prompt above 100K tokens at a higher rate.
const HAIKU_LONG_PROMPT = 100_000;
const HAIKU_LONG: ClaudePrice = { input: 0.5, output: 2.5, cacheRead: 0.05 };

export interface ClaudeUsage {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
}

// Null when the price is not known, so the caller can say so instead of showing a wrong number.
export function claudeCost(model: string, usage: ClaudeUsage): number | null {
  let price = CLAUDE_PRICES[model];
  if (!price) return null;
  const read = usage.cache_read_input_tokens ?? 0;
  const write = usage.cache_creation_input_tokens ?? 0;
  if (model === 'claude-haiku-5-5' && usage.input_tokens + read + write > HAIKU_LONG_PROMPT) price = HAIKU_LONG;
  const usd =
    usage.input_tokens * price.input +
    write * price.input * 1.25 +
    read * price.cacheRead +
    usage.output_tokens * price.output;
  return usd / 1_000_000;
}

export interface Spend {
  usd: number;
  requests: number;
  unpriced: number;
}

export const NO_SPEND: Spend = { usd: 0, requests: 0, unpriced: 0 };

export function addSpend(total: Spend | undefined, usd: number | null): Spend {
  const base = total ?? NO_SPEND;
  return {
    usd: base.usd + (usd ?? 0),
    requests: base.requests + 1,
    unpriced: base.unpriced + (usd === null ? 1 : 0),
  };
}

export function formatUsd(usd: number): string {
  if (usd === 0) return '$0';
  if (usd < 0.0001) return '<$0.0001';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}

// A per-million-token price as a price list shows it: $2, $4.50, $0.10, $0.038, $0.0012.
export function formatPerMillion(price: number): string {
  // Catalogue prices come per token, so per-million values carry float noise (0.0999999…).
  const usd = Math.round(price * 1e6) / 1e6;
  if (usd === 0) return '$0';
  if (usd >= 1) return Number.isInteger(usd) ? `$${usd}` : `$${usd.toFixed(2)}`;
  if (usd >= 0.1) return `$${usd.toFixed(2)}`;
  if (usd >= 0.01) return `$${usd.toFixed(3)}`;
  return `$${usd.toPrecision(2)}`;
}
