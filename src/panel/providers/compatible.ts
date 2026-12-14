import type OpenAI from 'openai';
import { translator } from '../../shared/i18n.ts';
import type { Translate } from '../../shared/i18n.ts';
import type { Effort } from '../../shared/types.ts';
import { turnText } from '../chat.ts';
import type { AskOutcome, CallArgs, CompleteArgs, CompleteOutcome } from '../chat.ts';
import { rejectsReasoning } from './openai.ts';

// A server that speaks the OpenAI Chat Completions API: OpenRouter, or a local Ollama or LM Studio.
export interface CompatibleServer {
  label: string;
  client: OpenAI;
  reasoning: (effort: Effort, thinking: boolean) => Record<string, unknown>;
  // The request's price from the usage on the last chunk, or null when it is not known.
  price: (usage: unknown) => number | null;
  describeError: (t: Translate, err: unknown, model: string) => Promise<string> | string;
  // The reply as the user should see it, for servers that let stray markup into the text.
  clean?: (text: string) => string;
}

type Params = OpenAI.Chat.ChatCompletionCreateParamsStreaming & Record<string, unknown>;

export async function askCompatible(
  server: CompatibleServer,
  args: CallArgs,
  model: string,
  withReasoning = true,
): Promise<AskOutcome> {
  const { settings, chat, userText, onText, onStatus, signal, onSpend } = args;
  const t = translator(settings.uiLang);
  const params: Params = {
    model,
    stream: true,
    messages: [
      { role: 'system', content: chat.system },
      ...chat.turns.map((t) => ({ role: t.role, content: turnText(t) })),
      { role: 'user', content: userText },
    ],
    ...(withReasoning ? server.reasoning(settings.effort, true) : {}),
  };
  const clean = server.clean ?? ((text: string) => text);
  let raw = '';
  let partial = '';
  let refusal = '';
  let finish: string | null = null;
  let cost: number | null = null;
  let thinking = false;
  onStatus?.('reading');
  try {
    const stream = await server.client.chat.completions.create(params, { signal });
    for await (const chunk of stream) {
      if (chunk.usage) cost = server.price(chunk.usage);
      const choice = chunk.choices[0];
      if (!choice) continue;
      // Ollama and OpenRouter stream the reasoning as `reasoning`; servers following DeepSeek's API use `reasoning_content`.
      const delta = choice.delta as { reasoning?: string | null; reasoning_content?: string | null };
      if (!thinking && raw === '' && (delta.reasoning || delta.reasoning_content)) {
        thinking = true;
        onStatus?.('thinking');
      }
      if (choice.delta.content) {
        raw += choice.delta.content;
        partial = clean(raw);
        onText(partial);
      }
      if (choice.delta.refusal) refusal += choice.delta.refusal;
      if (choice.finish_reason) finish = choice.finish_reason;
    }
  } catch (err) {
    if (signal.aborted) return { kind: 'aborted', partial };
    if (withReasoning && partial === '' && rejectsReasoning(err)) return askCompatible(server, args, model, false);
    return { kind: 'error', message: await server.describeError(t, err, model), partial };
  }
  onSpend?.(cost ?? server.price(null));
  if (refusal || finish === 'content_filter') {
    return { kind: 'refusal', message: t('refused', { detail: refusal ? ` (${refusal})` : '' }), partial };
  }
  if (finish === 'error') return { kind: 'error', message: t('errCutOff', { provider: server.label }), partial };
  if (partial.trim() === '') {
    // Some models put the whole answer into their reasoning when asked to reason (Nemotron 3 Ultra, free on OpenRouter).
    if (withReasoning) return askCompatible(server, args, model, false);
    return { kind: 'error', message: t('errEmpty', { provider: server.label }), partial };
  }
  return {
    kind: 'answer',
    turn: { role: 'assistant', text: partial },
    note: null,
    truncated: finish === 'length',
  };
}

export async function completeCompatible(
  server: CompatibleServer,
  args: CompleteArgs,
  withReasoning = true,
): Promise<CompleteOutcome> {
  const { settings, model, effort, thinking, system, user, signal, onSpend } = args;
  const t = translator(settings.uiLang);
  const params: Params = {
    model,
    stream: true,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    ...(withReasoning ? server.reasoning(effort, thinking) : {}),
  };
  let raw = '';
  let finish: string | null = null;
  let cost: number | null = null;
  try {
    const stream = await server.client.chat.completions.create(params, { signal });
    for await (const chunk of stream) {
      if (chunk.usage) cost = server.price(chunk.usage);
      const choice = chunk.choices[0];
      if (!choice) continue;
      if (choice.delta.content) raw += choice.delta.content;
      if (choice.finish_reason) finish = choice.finish_reason;
    }
  } catch (err) {
    if (withReasoning && rejectsReasoning(err)) return completeCompatible(server, args, false);
    return { ok: false, message: await server.describeError(t, err, model) };
  }
  onSpend?.(cost ?? server.price(null));
  if (finish === 'content_filter') return { ok: false, message: t('refused', { detail: '' }) };
  if (finish === 'error') return { ok: false, message: t('errCutOff', { provider: server.label }) };
  const text = (server.clean ?? ((text: string) => text))(raw);
  if (text.trim() === '') {
    if (withReasoning) return completeCompatible(server, args, false);
    return { ok: false, message: t('errEmpty', { provider: server.label }) };
  }
  return { ok: true, text };
}
