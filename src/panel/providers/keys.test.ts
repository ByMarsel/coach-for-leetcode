import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { anthropicKeyAccepted } from './anthropic.ts';
import { openAIKeyAccepted } from './openai.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const signal = new AbortController().signal;

function answer(status: number): { url: string; headers: Headers }[] {
  const calls: { url: string; headers: Headers }[] = [];
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers) });
    return new Response('{}', { status });
  };
  return calls;
}

test('Anthropic key check: reads the model list with the key and rejects only a 401', async () => {
  const calls = answer(200);
  assert.equal(await anthropicKeyAccepted('sk-ant-1', signal), true);
  assert.equal(calls[0]?.url, 'https://api.anthropic.com/v1/models?limit=1');
  assert.equal(calls[0]?.headers.get('x-api-key'), 'sk-ant-1');
  assert.equal(calls[0]?.headers.get('anthropic-dangerous-direct-browser-access'), 'true');
  answer(401);
  assert.equal(await anthropicKeyAccepted('sk-ant-bad', signal), false);
  answer(529);
  assert.equal(await anthropicKeyAccepted('sk-ant-1', signal), true, 'an overloaded API does not reject the key');
});

test('OpenAI key check: reads the model list with the key and rejects only a 401', async () => {
  const calls = answer(200);
  assert.equal(await openAIKeyAccepted('sk-1', signal), true);
  assert.equal(calls[0]?.url, 'https://api.openai.com/v1/models');
  assert.equal(calls[0]?.headers.get('authorization'), 'Bearer sk-1');
  answer(401);
  assert.equal(await openAIKeyAccepted('sk-bad', signal), false);
  answer(403);
  assert.equal(await openAIKeyAccepted('sk-restricted', signal), true, 'a key without the models scope can still chat');
});

test('key checks let the key through when the network is down', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  assert.equal(await anthropicKeyAccepted('sk-ant-1', signal), true);
  assert.equal(await openAIKeyAccepted('sk-1', signal), true);
});
