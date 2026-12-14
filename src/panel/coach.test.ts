import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mergeSettings } from '../shared/logic.ts';
import type { StoredSettings } from '../shared/logic.ts';
import { normalizeChat } from './chat.ts';
import type { ChatState } from './chat.ts';
import { CoachRequest, complete } from './coach.ts';
import { withoutThinking } from './providers/local.ts';

interface Captured {
  url: string;
  headers: Headers;
  body: Record<string, unknown>;
}

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function sse(events: object[]): string {
  return events.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
}

function mockFetch(body: string): Captured[] {
  const calls: Captured[] = [];
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream', 'request-id': 'req_1' } });
  };
  return calls;
}

function mockError(status: number, body: object): void {
  globalThis.fetch = async () =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function settings(overrides: StoredSettings): ReturnType<typeof mergeSettings> {
  return mergeSettings({ uiLang: 'en', ...overrides });
}

const ask = (stored: StoredSettings, chat: ChatState, text = 'q', seen: string[] = []) =>
  new CoachRequest().run(settings(stored), chat, text, (t) => seen.push(t));

// The first answer came from Claude (raw blocks kept), the second from another provider (text only).
const chat: ChatState = {
  system: 'system prompt',
  turns: [
    { role: 'user', text: 'first' },
    {
      role: 'assistant',
      text: 'first answer',
      anthropic: [
        { type: 'thinking', thinking: '', signature: 'sig0' },
        { type: 'text', text: 'first answer' },
      ],
    },
    { role: 'user', text: 'second' },
    { role: 'assistant', text: 'second answer' },
  ],
  view: [],
};

// ---------- Anthropic ----------

function anthropicStream(stopReason: string, delta: Record<string, unknown> = {}): string {
  return sse([
    {
      type: 'message_start',
      message: {
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 120, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 900 },
      },
    },
    { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig123' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'What if ' } },
    { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'you sort it?' } },
    { type: 'content_block_stop', index: 1 },
    { type: 'message_delta', delta: { stop_reason: stopReason, stop_sequence: null, ...delta }, usage: { output_tokens: 42 } },
    { type: 'message_stop' },
  ]);
}

test('Anthropic: request shape, replayed history and streamed answer', async () => {
  const calls = mockFetch(anthropicStream('end_turn'));
  const seen: string[] = [];
  const outcome = await ask({ keys: { anthropic: 'sk-test' }, effort: 'medium' }, chat, 'third', seen);

  const [call] = calls;
  assert.ok(call);
  assert.equal(call.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(call.headers.get('authorization'), 'Bearer sk-test');
  assert.equal(call.headers.get('anthropic-dangerous-direct-browser-access'), 'true');
  assert.deepEqual(call.headers.get('anthropic-beta')?.split(',').sort(), [
    'server-side-fallback-2026-07-01',
    'thinking-binding-controls-2026-08-01',
  ]);
  assert.deepEqual(call.body, {
    model: 'claude-sonnet-5-5',
    max_tokens: 64000,
    cache_control: { type: 'ephemeral' },
    system: 'system prompt',
    messages: [
      { role: 'user', content: 'first' },
      {
        role: 'assistant',
        content: [
          { type: 'thinking', thinking: '', signature: 'sig0' },
          { type: 'text', text: 'first answer' },
        ],
      },
      { role: 'user', content: 'second' },
      { role: 'assistant', content: 'second answer' },
      { role: 'user', content: 'third' },
    ],
    thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } },
    output_config: { effort: 'medium' },
    fallbacks: 'default',
    stream: true,
  });

  assert.deepEqual(seen, ['What if ', 'What if you sort it?']);
  assert.equal(outcome.kind, 'answer');
  if (outcome.kind !== 'answer') return;
  assert.equal(outcome.turn.text, 'What if you sort it?');
  assert.deepEqual(
    outcome.turn.anthropic?.map((b) => b.type),
    ['thinking', 'text'],
  );
  assert.equal(outcome.truncated, false);
  assert.equal(outcome.note, null);
});

test('Anthropic: Haiku requests carry no fallback parameter or header', async () => {
  const calls = mockFetch(anthropicStream('end_turn'));
  await ask({ keys: { anthropic: 'sk-test' }, models: { anthropic: 'claude-haiku-5-5' } }, chat);
  const [call] = calls;
  assert.ok(call);
  assert.equal('fallbacks' in call.body, false);
  assert.equal(call.headers.get('anthropic-beta'), 'thinking-binding-controls-2026-08-01');
});

test('Anthropic: a refusal is reported and not returned as an answer', async () => {
  mockFetch(anthropicStream('refusal', { stop_details: { type: 'refusal', category: 'cyber', explanation: null } }));
  const outcome = await ask({ keys: { anthropic: 'sk-test' } }, chat);
  assert.deepEqual(outcome, {
    kind: 'refusal',
    message: 'The model declined to answer (cyber). Try rephrasing the request.',
    partial: 'What if you sort it?',
  });
});

test('Anthropic: max_tokens marks the answer as truncated', async () => {
  mockFetch(anthropicStream('max_tokens'));
  const outcome = await ask({ keys: { anthropic: 'sk-test' } }, chat);
  assert.equal(outcome.kind === 'answer' && outcome.truncated, true);
});

test('Anthropic: an HTTP 401 becomes a readable error in the interface language', async () => {
  mockError(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } });
  const outcome = await ask({ keys: { anthropic: 'sk-bad' }, uiLang: 'ru' }, chat);
  assert.deepEqual(outcome, {
    kind: 'error',
    message: 'Неверный API-ключ Anthropic (401). Проверь его в настройках.',
    partial: '',
  });
});

test('Anthropic: one-shot requests switch thinking off for checks and keep it for the rubric', async () => {
  const calls = mockFetch(anthropicStream('end_turn'));
  const base = { settings: settings({ keys: { anthropic: 'sk-test' } }), effort: 'low' as const, system: 's', user: 'u' };
  const check = await complete({ ...base, model: 'claude-haiku-5-5', thinking: false, signal: new AbortController().signal });
  await complete({ ...base, model: 'claude-opus-5-5', thinking: true, signal: new AbortController().signal });
  assert.deepEqual(check, { ok: true, text: 'What if you sort it?' });
  assert.deepEqual(
    calls.map((c) => [c.body.model, c.body.thinking, c.body.output_config]),
    [
      ['claude-haiku-5-5', { type: 'disabled' }, { effort: 'low' }],
      ['claude-opus-5-5', { type: 'adaptive' }, { effort: 'low' }],
    ],
  );
  assert.deepEqual(calls[0]?.body.messages, [{ role: 'user', content: 'u' }]);
});

// ---------- OpenAI ----------

function openaiStream(final: { status: string; incomplete_details?: object; text: string }): string {
  const base = {
    id: 'resp_1',
    object: 'response',
    created_at: 1,
    model: 'gpt-6.1-sol',
    error: null,
    incomplete_details: null,
    instructions: 'system prompt',
    tools: [],
    parallel_tool_calls: true,
    tool_choice: 'auto',
    temperature: null,
    top_p: null,
    metadata: {},
  };
  const doneItem = {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    status: final.status === 'completed' ? 'completed' : 'incomplete',
    content: [{ type: 'output_text', text: final.text, annotations: [] }],
  };
  const usage = {
    input_tokens: 300,
    input_tokens_details: { cached_tokens: 200 },
    output_tokens: 90,
    output_tokens_details: { reasoning_tokens: 60 },
    total_tokens: 390,
  };
  const terminal =
    final.status === 'completed'
      ? { type: 'response.completed', sequence_number: 8, response: { ...base, status: 'completed', output: [doneItem], usage } }
      : {
          type: 'response.incomplete',
          sequence_number: 8,
          response: { ...base, status: 'incomplete', incomplete_details: final.incomplete_details, output: [doneItem], usage },
        };
  return sse([
    { type: 'response.created', sequence_number: 0, response: { ...base, status: 'in_progress', output: [], usage: null } },
    {
      type: 'response.output_item.added',
      sequence_number: 1,
      output_index: 0,
      item: { id: 'msg_1', type: 'message', role: 'assistant', status: 'in_progress', content: [] },
    },
    {
      type: 'response.content_part.added',
      sequence_number: 2,
      item_id: 'msg_1',
      output_index: 0,
      content_index: 0,
      part: { type: 'output_text', text: '', annotations: [] },
    },
    { type: 'response.output_text.delta', sequence_number: 3, item_id: 'msg_1', output_index: 0, content_index: 0, delta: final.text.slice(0, 8), logprobs: [] },
    { type: 'response.output_text.delta', sequence_number: 4, item_id: 'msg_1', output_index: 0, content_index: 0, delta: final.text.slice(8), logprobs: [] },
    { type: 'response.output_text.done', sequence_number: 5, item_id: 'msg_1', output_index: 0, content_index: 0, text: final.text, logprobs: [] },
    {
      type: 'response.content_part.done',
      sequence_number: 6,
      item_id: 'msg_1',
      output_index: 0,
      content_index: 0,
      part: { type: 'output_text', text: final.text, annotations: [] },
    },
    { type: 'response.output_item.done', sequence_number: 7, output_index: 0, item: doneItem },
    terminal,
  ]);
}

test('OpenAI: Responses request shape and streamed answer', async () => {
  const calls = mockFetch(openaiStream({ status: 'completed', text: 'What if you sort it?' }));
  const seen: string[] = [];
  const outcome = await ask(
    { provider: 'openai', keys: { openai: 'sk-oa' }, models: { openai: 'gpt-6.1-sol' }, effort: 'high' },
    chat,
    'third',
    seen,
  );
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.url, 'https://api.openai.com/v1/responses');
  assert.equal(call.headers.get('authorization'), 'Bearer sk-oa');
  assert.deepEqual(call.body, {
    model: 'gpt-6.1-sol',
    instructions: 'system prompt',
    input: [
      { role: 'user', content: 'first' },
      { role: 'assistant', content: 'first answer' },
      { role: 'user', content: 'second' },
      { role: 'assistant', content: 'second answer' },
      { role: 'user', content: 'third' },
    ],
    reasoning: { effort: 'high' },
    store: false,
    stream: true,
  });
  assert.deepEqual(seen, ['What if ', 'What if you sort it?']);
  assert.deepEqual(outcome, {
    kind: 'answer',
    turn: { role: 'assistant', text: 'What if you sort it?' },
    note: null,
    truncated: false,
  });
});

test('OpenAI: an incomplete response is a truncated answer', async () => {
  mockFetch(openaiStream({ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, text: 'Partial answer' }));
  const outcome = await ask({ provider: 'openai', keys: { openai: 'sk-oa' } }, chat);
  assert.equal(outcome.kind, 'answer');
  assert.equal(outcome.kind === 'answer' && outcome.truncated, true);
  assert.equal(outcome.kind === 'answer' && outcome.turn.text, 'Partial answer');
});

test('OpenAI: an unknown model becomes a readable 404 error', async () => {
  mockError(404, { error: { message: 'The model `gpt-x` does not exist', type: 'invalid_request_error', code: 'model_not_found' } });
  const outcome = await ask({ provider: 'openai', keys: { openai: 'sk-oa' }, models: { openai: 'gpt-x' } }, chat);
  assert.equal(outcome.kind, 'error');
  assert.match(outcome.kind === 'error' ? outcome.message : '', /^Model not found \(404\)\. Check the model name in the settings\./);
});

// ---------- OpenRouter ----------

function chunks(list: object[]): string {
  return `: OPENROUTER PROCESSING\n\n${list.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('')}data: [DONE]\n\n`;
}

function chunk(delta: object, finish: string | null, extra: object = {}): object {
  return {
    id: 'gen-1',
    object: 'chat.completion.chunk',
    created: 1,
    model: 'anthropic/claude-sonnet-5.5',
    choices: [{ index: 0, delta, finish_reason: finish }],
    ...extra,
  };
}

test('OpenRouter: chat completions request shape and streamed answer', async () => {
  const calls = mockFetch(
    chunks([
      chunk({ role: 'assistant', content: 'What if ' }, null),
      chunk({ content: 'you sort it?' }, null),
      chunk({ content: '' }, 'stop', {
        usage: {
          prompt_tokens: 400,
          completion_tokens: 50,
          total_tokens: 450,
          cost: 0.00123,
          prompt_tokens_details: { cached_tokens: 0 },
          completion_tokens_details: { reasoning_tokens: 20 },
        },
      }),
    ]),
  );
  const seen: string[] = [];
  const outcome = await ask(
    { provider: 'openrouter', keys: { openrouter: 'sk-or' }, models: { openrouter: 'anthropic/claude-sonnet-5.5' } },
    chat,
    'third',
    seen,
  );
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(call.headers.get('authorization'), 'Bearer sk-or');
  assert.equal(call.headers.get('http-referer'), 'https://github.com/ByMarsel/coach-for-leetcode');
  assert.equal(call.headers.get('x-openrouter-title'), 'AI Coach for LeetCode');
  assert.equal(call.headers.get('x-openrouter-categories'), 'programming-app');
  assert.deepEqual(call.body, {
    model: 'anthropic/claude-sonnet-5.5',
    stream: true,
    messages: [
      { role: 'system', content: 'system prompt' },
      { role: 'user', content: 'first' },
      { role: 'assistant', content: 'first answer' },
      { role: 'user', content: 'second' },
      { role: 'assistant', content: 'second answer' },
      { role: 'user', content: 'third' },
    ],
    reasoning: { effort: 'medium' },
  });
  assert.deepEqual(seen, ['What if ', 'What if you sort it?']);
  assert.deepEqual(outcome, {
    kind: 'answer',
    turn: { role: 'assistant', text: 'What if you sort it?' },
    note: null,
    truncated: false,
  });
});

test('OpenRouter: finish_reason length marks the answer as truncated', async () => {
  mockFetch(chunks([chunk({ content: 'Partial' }, 'length')]));
  const outcome = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.equal(outcome.kind === 'answer' && outcome.truncated, true);
});

test('OpenRouter: a mid-stream error chunk becomes an error', async () => {
  mockFetch(
    chunks([
      chunk({ content: 'Par' }, null),
      { ...(chunk({ content: '' }, 'error') as object), error: { code: 502, message: 'Upstream provider failed' } },
    ]),
  );
  const outcome = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.equal(outcome.kind, 'error');
  assert.equal(outcome.kind === 'error' && outcome.partial, 'Par');
  assert.match(outcome.kind === 'error' ? outcome.message : '', /Upstream provider failed/);
});

test('OpenRouter: an empty answer is asked again without reasoning, then reported', async () => {
  const empty = () => streamOf(chunks([chunk({ content: '' }, 'stop')]))();
  const calls = mockSequence([empty, streamOf(chunks([chunk({ content: 'Why a map?' }, 'stop')]))]);
  const outcome = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.equal(outcome.kind === 'answer' && outcome.turn.text, 'Why a map?');
  assert.deepEqual(calls.map((c) => c.body.reasoning), [{ effort: 'medium' }, undefined]);

  mockSequence([empty, empty]);
  const failed = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.deepEqual(failed, { kind: 'error', message: 'OpenRouter returned an empty answer. Try again, or pick another model in the settings.', partial: '' });

  mockSequence([empty, empty]);
  const check = await complete({ settings: settings({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }), model: 'm', effort: 'low', thinking: true, system: 's', user: 'u', signal: new AbortController().signal });
  assert.deepEqual(check, { ok: false, message: 'OpenRouter returned an empty answer. Try again, or pick another model in the settings.' });
});

test('OpenRouter: HTTP 402 explains the missing credits', async () => {
  mockError(402, { error: { code: 402, message: 'Insufficient credits' } });
  const outcome = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.deepEqual(outcome, { kind: 'error', message: 'Not enough credits on the OpenRouter account (402).', partial: '' });
});

// ---------- local model ----------

test('Local: chat completions go to the configured server with its model, reasoning effort and a zero price', async () => {
  const calls = mockFetch(chunks([chunk({ content: 'Why a hash map?' }, null), chunk({ content: '' }, 'stop')]));
  const spent: (number | null)[] = [];
  const outcome = await new CoachRequest().run(
    settings({ provider: 'local', localUrl: 'http://localhost:1234', models: { local: 'qwen3.8:27b' } }),
    chat,
    'third',
    () => undefined,
    (usd) => spent.push(usd),
  );
  const [call] = calls;
  assert.ok(call);
  assert.equal(call.url, 'http://localhost:1234/v1/chat/completions');
  assert.equal(call.headers.get('http-referer'), null, 'local requests carry no OpenRouter attribution');
  assert.equal(call.body.model, 'qwen3.8:27b');
  assert.equal(call.body.reasoning_effort, 'medium');
  assert.equal(call.body.reasoning, undefined);
  assert.equal(outcome.kind === 'answer' && outcome.turn.text, 'Why a hash map?');
  assert.deepEqual(spent, [0]);
});

test('Local: the pending status follows the stream from reading to thinking', async () => {
  const statuses = async () => {
    const seen: string[] = [];
    await new CoachRequest().run(
      settings({ provider: 'local', models: { local: 'qwen3.8:27b' } }),
      chat,
      'q',
      () => undefined,
      undefined,
      (status) => seen.push(status),
    );
    return seen;
  };
  mockFetch(chunks([chunk({ content: '', reasoning: 'The' }, null), chunk({ content: '', reasoning: ' user' }, null), chunk({ content: 'Why?' }, 'stop')]));
  assert.deepEqual(await statuses(), ['reading', 'thinking']);
  mockFetch(chunks([chunk({ reasoning_content: 'Hmm' }, null), chunk({ content: 'Why?' }, 'stop')]));
  assert.deepEqual(await statuses(), ['reading', 'thinking']);
  mockFetch(chunks([chunk({ content: 'Why?' }, 'stop')]));
  assert.deepEqual(await statuses(), ['reading']);
});

test('Local: a draft before a stray </think> is dropped from the answer and from what streams', async () => {
  mockFetch(chunks([chunk({ content: 'Draft question?\n</thi' }, null), chunk({ content: 'nk>\n\nFinal question?' }, 'stop')]));
  const seen: string[] = [];
  const outcome = await ask({ provider: 'local', models: { local: 'qwen3.8:27b' } }, chat, 'q', seen);
  assert.equal(outcome.kind === 'answer' && outcome.turn.text, 'Final question?');
  assert.equal(seen.at(-1), 'Final question?');
  assert.equal(withoutThinking('<think>still thinking'), '');
  assert.equal(withoutThinking('plain answer'), 'plain answer');
  assert.equal(withoutThinking('Try coins = [1, 3, 4]?\n</think>\n\n.'), 'Try coins = [1, 3, 4]?\n');
  assert.equal(withoutThinking('<think>Is it greedy?</think>\n'), 'Is it greedy?');
});

test('Local: one-shot checks without thinking ask the server not to reason', async () => {
  const calls = mockFetch(chunks([chunk({ content: '{}' }, 'stop')]));
  const result = await complete({
    settings: settings({ provider: 'local', models: { local: 'qwen3.8:27b' } }),
    model: 'qwen3.8:27b',
    effort: 'low',
    thinking: false,
    system: 's',
    user: 'u',
    signal: new AbortController().signal,
  });
  assert.deepEqual(result, { ok: true, text: '{}' });
  assert.equal(calls[0]?.url, 'http://localhost:11434/v1/chat/completions');
  assert.equal(calls[0]?.body.reasoning_effort, 'none');
});

test('Local: a missing model names the pull command', async () => {
  mockError(404, { error: { message: 'model "qwen9" not found, try pulling it first', type: 'api_error' } });
  const outcome = await ask({ provider: 'local', models: { local: 'qwen9' } }, chat);
  assert.deepEqual(outcome, {
    kind: 'error',
    message: 'The server at localhost:11434 has no model “qwen9”. Pick one in the settings, or for Ollama run: ollama pull qwen9',
    partial: '',
  });
});

test('Local: a server that is not running and one that refuses the extension get different advice', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  const offline = await ask({ provider: 'local', models: { local: 'qwen3.8:27b' } }, chat);
  assert.equal(
    offline.kind === 'error' && offline.message,
    'No local model server at localhost:11434. Start Ollama or LM Studio, or check the address in the settings.',
  );

  // CORS refuses the API call, while an opaque no-cors request still reaches the server.
  globalThis.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.mode === 'no-cors') return new Response(null, { status: 200 });
    throw new TypeError('Failed to fetch');
  };
  const blocked = await ask({ provider: 'local', models: { local: 'qwen3.8:27b' } }, chat);
  assert.match(blocked.kind === 'error' ? blocked.message : '', /^The server at localhost:11434 refused this extension\. Ollama: add chrome-extension:\/\/\* to OLLAMA_ORIGINS/);
});

// ---------- spend ----------

test('every finished request reports its price: Claude from usage, OpenRouter as billed, OpenAI unknown', async () => {
  const seen: (number | null)[] = [];
  const onSpend = (usd: number | null) => seen.push(usd);

  mockFetch(anthropicStream('end_turn'));
  await new CoachRequest().run(settings({ keys: { anthropic: 'k' } }), chat, 'q', () => undefined, onSpend);
  // The stream reports claude-opus-5-5: 120 input, 900 written to cache, 42 output.
  assert.equal(seen[0], (120 * 4 + 900 * 5 + 42 * 20) / 1e6);

  mockFetch(
    chunks([
      chunk({ content: 'ok' }, 'stop', {
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, cost: 0.00123 },
      }),
    ]),
  );
  await new CoachRequest().run(settings({ provider: 'openrouter', keys: { openrouter: 'k' } }), chat, 'q', () => undefined, onSpend);
  assert.equal(seen[1], 0.00123);

  mockFetch(openaiStream({ status: 'completed', text: 'ok' }));
  await new CoachRequest().run(settings({ provider: 'openai', keys: { openai: 'k' } }), chat, 'q', () => undefined, onSpend);
  assert.equal(seen[2], null);

  mockError(401, { type: 'error', error: { type: 'authentication_error', message: 'bad' } });
  await new CoachRequest().run(settings({ keys: { anthropic: 'k' } }), chat, 'q', () => undefined, onSpend);
  assert.equal(seen.length, 3, 'a failed request reports nothing');
});

// ---------- models without reasoning ----------

function mockSequence(responses: (() => Response)[]): Captured[] {
  const calls: Captured[] = [];
  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    const next = responses[calls.length - 1];
    assert.ok(next, `unexpected request #${calls.length}`);
    return next();
  };
  return calls;
}

const rejectReasoning = () =>
  new Response(
    JSON.stringify({ error: { message: "Unsupported parameter: 'reasoning.effort' is not supported with this model.", type: 'invalid_request_error' } }),
    { status: 400, headers: { 'content-type': 'application/json' } },
  );
const streamOf = (body: string) => () => new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });

test('OpenAI: a model without reasoning gets the same request again without the parameter', async () => {
  const calls = mockSequence([rejectReasoning, streamOf(openaiStream({ status: 'completed', text: 'Plain answer' }))]);
  const outcome = await ask({ provider: 'openai', keys: { openai: 'sk-oa' }, models: { openai: 'gpt-4.1-mini' } }, chat);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0]?.body.reasoning, { effort: 'medium' });
  assert.equal('reasoning' in (calls[1]?.body ?? {}), false);
  assert.equal(outcome.kind === 'answer' && outcome.turn.text, 'Plain answer');
});

test('OpenRouter: one-shot requests also retry without reasoning, once', async () => {
  const calls = mockSequence([rejectReasoning, streamOf(chunks([chunk({ content: '{"ok":1}' }, 'stop')]))]);
  const outcome = await complete({
    settings: settings({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }),
    model: 'cheap/model',
    effort: 'low',
    thinking: true,
    system: 's',
    user: 'u',
    signal: new AbortController().signal,
  });
  assert.deepEqual(outcome, { ok: true, text: '{"ok":1}' });
  assert.equal(calls.length, 2);
  assert.equal('reasoning' in (calls[1]?.body ?? {}), false);
  assert.equal(calls[1]?.headers.get('x-openrouter-title'), 'AI Coach for LeetCode', 'hot-cold checks are attributed too');

  const twice = mockSequence([rejectReasoning, rejectReasoning]);
  const failed = await ask({ provider: 'openrouter', keys: { openrouter: 'sk-or' } }, chat);
  assert.equal(twice.length, 2, 'no endless retries');
  assert.equal(failed.kind, 'error');
});

// ---------- chat storage ----------

test('normalizeChat converts chats saved as raw Anthropic messages', () => {
  const legacy = {
    system: 'old system',
    messages: [
      { role: 'user', content: 'question' },
      {
        role: 'assistant',
        content: [
          { type: 'thinking', thinking: '', signature: 's' },
          { type: 'text', text: 'Part one. ' },
          { type: 'text', text: 'Part two.' },
        ],
      },
    ],
    view: [{ role: 'notice', tone: 'info', text: 'x' }],
  };
  assert.deepEqual(normalizeChat(legacy), {
    system: 'old system',
    turns: [
      { role: 'user', text: 'question' },
      { role: 'assistant', text: 'Part one. Part two.', anthropic: legacy.messages[1]?.content },
    ],
    view: legacy.view,
  });
  assert.equal(normalizeChat(undefined), null);
  assert.equal(normalizeChat({ turns: [] }), null);
  assert.deepEqual(normalizeChat(chat), chat);
});
