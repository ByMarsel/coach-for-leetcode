import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSpend, claudeCost, formatUsd } from './pricing.ts';

test('claudeCost prices input, cache writes, cache reads and output per model', () => {
  const usage = { input_tokens: 1_000, output_tokens: 2_000, cache_creation_input_tokens: 4_000, cache_read_input_tokens: 10_000 };
  // Sonnet 5.5: $2 in, $10 out, cache write 1.25x in, cache read $0.10
  assert.equal(claudeCost('claude-sonnet-5-5', usage), (1_000 * 2 + 4_000 * 2.5 + 10_000 * 0.1 + 2_000 * 10) / 1e6);
  // Opus 5.5: $4 in, $20 out, cache read $0.20
  assert.equal(claudeCost('claude-opus-5-5', usage), (1_000 * 4 + 4_000 * 5 + 10_000 * 0.2 + 2_000 * 20) / 1e6);
  // Haiku 5.5: $0.10 in, $0.50 out
  const haiku = claudeCost('claude-haiku-5-5', { input_tokens: 1_100, output_tokens: 300 }) ?? 0;
  assert.ok(Math.abs(haiku - (1_100 * 0.1 + 300 * 0.5) / 1e6) < 1e-15);
  assert.equal(claudeCost('claude-opus-4-8', usage), null, 'unknown prices stay unknown');
});

test('a million cached tokens read costs $0.10 on Sonnet 5.5 and $0.20 on Opus 5.5', () => {
  const base = { input_tokens: 1_000, output_tokens: 500 };
  const cacheRead = (model: string) =>
    (claudeCost(model, { ...base, cache_read_input_tokens: 1_000_000 }) ?? 0) - (claudeCost(model, base) ?? 0);
  assert.ok(Math.abs(cacheRead('claude-sonnet-5-5') - 0.1) < 1e-12);
  assert.ok(Math.abs(cacheRead('claude-opus-5-5') - 0.2) < 1e-12);
});

test('a Haiku prompt over 100K tokens is billed at the higher rate', () => {
  const long = claudeCost('claude-haiku-5-5', { input_tokens: 150_000, output_tokens: 1_000 }) ?? 0;
  assert.ok(Math.abs(long - (150_000 * 0.5 + 1_000 * 2.5) / 1e6) < 1e-12);
});

test('addSpend counts requests and those without a price', () => {
  const a = addSpend(undefined, 0.01);
  const b = addSpend(a, null);
  const c = addSpend(b, 0.005);
  assert.equal(c.requests, 3);
  assert.equal(c.unpriced, 1);
  assert.ok(Math.abs(c.usd - 0.015) < 1e-12);
});

test('formatUsd keeps small sums readable', () => {
  assert.equal(formatUsd(0), '$0');
  assert.equal(formatUsd(0.00004), '<$0.0001');
  assert.equal(formatUsd(0.0031), '$0.0031');
  assert.equal(formatUsd(0.0349), '$0.03');
  assert.equal(formatUsd(1.5), '$1.50');
});
