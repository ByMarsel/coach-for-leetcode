import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPerMillion } from '../shared/pricing.ts';
import {
  chatModelIds,
  filterModelOptions,
  isFreeOption,
  localModelIds,
  openRouterOptions,
  plainOptions,
} from './models.ts';

test('isFreeOption is true only for models priced $0 both ways', () => {
  const options = openRouterOptions({
    data: [
      { id: 'anthropic/claude-haiku-5.5', name: 'Haiku', pricing: { prompt: '0.0000001', completion: '0.0000005' } },
      { id: 'google/gemma-4-31b-it:free', name: 'Gemma', pricing: { prompt: '0', completion: '0' }, architecture: { output_modalities: ['text'] } },
      { id: 'half/free', name: 'Half', pricing: { prompt: '0', completion: '0.000001' } },
      { id: 'no-pricing/model', name: 'Unpriced' },
    ],
  });
  assert.deepEqual(options.filter(isFreeOption).map((o) => o.id), ['google/gemma-4-31b-it:free']);
});

test('chatModelIds keeps chat models and drops audio, image and embedding ones', () => {
  assert.deepEqual(
    chatModelIds(['gpt-6-luna', 'text-embedding-3-small', 'gpt-6-realtime', 'o4-mini', 'dall-e-3', 'gpt-6-luna', 'whisper-1', 'gpt-image-2', 'chatgpt-6o']),
    ['chatgpt-6o', 'gpt-6-luna', 'o4-mini'],
  );
});

test('openRouterOptions lists models cheapest first with prices per million tokens', () => {
  const options = openRouterOptions({
    data: [
      { id: 'anthropic/claude-opus-5.5', name: 'Claude Opus 5.5', pricing: { prompt: '0.000004', completion: '0.00002' } },
      { id: 'meta/free-model:free', name: 'Free model', pricing: { prompt: '0', completion: '0' } },
      { id: 'openai/gpt-6-luna', name: 'GPT-6 Luna', pricing: { prompt: '0.0000001', completion: '0.0000004' } },
      { id: 'no-pricing/model', name: 'Unpriced' },
      { id: 'bad id with spaces', name: 'x', pricing: { prompt: '0', completion: '0' } },
      { id: 'google/lyria-3', name: 'Music', pricing: { prompt: '0', completion: '0' }, architecture: { output_modalities: ['text', 'audio'] } },
      { id: 'anthropic/claude-haiku-5.5:batch', name: 'Batch', pricing: { prompt: '0', completion: '0' }, architecture: { output_modalities: ['text'] } },
    ],
  });
  assert.deepEqual(
    options.map((o) => [o.id, o.input === null ? null : Number(o.input.toFixed(6)), o.output === null ? null : Number(o.output.toFixed(6))]),
    [
      ['meta/free-model:free', 0, 0],
      ['openai/gpt-6-luna', 0.1, 0.4],
      ['anthropic/claude-opus-5.5', 4, 20],
      ['no-pricing/model', null, null],
    ],
  );
  assert.deepEqual(openRouterOptions({ unexpected: true }), []);
  assert.deepEqual(openRouterOptions(null), []);
  assert.deepEqual(plainOptions(['gpt-6-luna']), [{ id: 'gpt-6-luna', name: 'gpt-6-luna', input: null, output: null }]);
});

test('filterModelOptions matches every word against the id or the name, keeping the order', () => {
  const options = [
    { id: 'anthropic/claude-haiku-5.5', name: 'Anthropic: Claude Haiku 5.5', input: 0.1, output: 0.5 },
    { id: 'anthropic/claude-sonnet-5.5', name: 'Anthropic: Claude Sonnet 5.5', input: 2, output: 10 },
    { id: 'openai/gpt-6-luna', name: 'OpenAI: GPT-6 Luna', input: 0.1, output: 0.4 },
  ];
  assert.deepEqual(filterModelOptions(options, '').map((o) => o.id), options.map((o) => o.id));
  assert.deepEqual(filterModelOptions(options, '  Sonnet  5.5 ').map((o) => o.id), ['anthropic/claude-sonnet-5.5']);
  assert.deepEqual(filterModelOptions(options, 'claude').map((o) => o.id), ['anthropic/claude-haiku-5.5', 'anthropic/claude-sonnet-5.5']);
  assert.deepEqual(filterModelOptions(options, 'gpt-6 luna').map((o) => o.id), ['openai/gpt-6-luna']);
  assert.deepEqual(filterModelOptions(options, 'mistral'), []);
});

test('formatPerMillion reads like a price list', () => {
  assert.equal(formatPerMillion(0), '$0');
  assert.equal(formatPerMillion(0.1), '$0.10');
  assert.equal(formatPerMillion(0.5), '$0.50');
  assert.equal(formatPerMillion(0.0372), '$0.037');
  assert.equal(formatPerMillion(0.0012), '$0.0012');
  assert.equal(formatPerMillion(2), '$2');
  assert.equal(formatPerMillion(4.5), '$4.50');
  assert.equal(formatPerMillion(0.0000001 * 1_000_000), '$0.10', 'per-token prices carry float noise');
});

test('localModelIds lists installed chat models once, sorted, without embedding models', () => {
  assert.deepEqual(
    localModelIds({ object: 'list', data: [{ id: 'qwen3.8:27b' }, { id: 'nomic-embed-text:latest' }, { id: 'llama4:8b' }, { id: 'qwen3.8:27b' }, { id: 7 }] }),
    ['llama4:8b', 'qwen3.8:27b'],
  );
  assert.deepEqual(localModelIds({ error: 'nope' }), []);
});
