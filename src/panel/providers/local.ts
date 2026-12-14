import OpenAI from 'openai';
import type { Translate } from '../../shared/i18n.ts';
import type { Settings } from '../../shared/types.ts';
import { turnText } from '../chat.ts';
import type { AskOutcome, CallArgs, ChatState, CompleteArgs, CompleteOutcome } from '../chat.ts';
import { askCompatible, completeCompatible } from './compatible.ts';
import type { CompatibleServer } from './compatible.ts';
import { describeOpenAIError } from './openai.ts';

// What Ollama's OLLAMA_ORIGINS has to list: requests come from the extension's own pages, not from leetcode.com.
export function extensionOrigin(): string {
  const id = typeof chrome === 'undefined' ? undefined : chrome.runtime?.id;
  return id ? `chrome-extension://${id}` : 'chrome-extension://*';
}

// A refused CORS request and a stopped server look the same to fetch; an opaque request tells them apart.
async function serverAnswers(url: string): Promise<boolean> {
  try {
    await fetch(new URL(url).origin, { mode: 'no-cors', signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}

// For a request that failed without any response: the server is either not running or refused the extension.
export async function describeUnreachable(t: Translate, url: string): Promise<string> {
  const host = new URL(url).host;
  return (await serverAnswers(url))
    ? t('errLocalBlocked', { host, origin: extensionOrigin() })
    : t('errLocalOffline', { host });
}

export async function describeLocalError(t: Translate, url: string, err: unknown, model: string): Promise<string> {
  const host = new URL(url).host;
  if (err instanceof OpenAI.APIConnectionError && !(err instanceof OpenAI.APIConnectionTimeoutError)) {
    return describeUnreachable(t, url);
  }
  if (err instanceof OpenAI.APIError && err.status === 403) return t('errLocalBlocked', { host, origin: extensionOrigin() });
  if (err instanceof OpenAI.APIError && err.status === 404) return t('errLocalNoModel', { host, model });
  return describeOpenAIError(t, 'local', err);
}

// Qwen on Ollama now and then writes a draft, a second </think> and then the answer into the reply itself.
export function withoutThinking(text: string): string {
  const end = text.lastIndexOf('</think>');
  const after = end >= 0 ? text.slice(end + '</think>'.length) : text;
  // Nothing but punctuation after the tag: the draft before it is the only answer there is.
  if (end >= 0 && !/[\p{L}\p{N}]/u.test(after)) return withoutThinking(text.slice(0, end).replace(/^\s*<think>/, ''));
  const open = after.indexOf('<think>');
  return (open >= 0 ? after.slice(0, open) : after).trimStart();
}

function localClient(settings: Settings): OpenAI {
  // Ollama and LM Studio ignore the key; the SDK refuses to start without one.
  return new OpenAI({ apiKey: 'local', baseURL: settings.localUrl, dangerouslyAllowBrowser: true, maxRetries: 0 });
}

function localServer(settings: Settings): CompatibleServer {
  return {
    label: new URL(settings.localUrl).host,
    client: localClient(settings),
    reasoning: (effort, thinking) => ({ reasoning_effort: thinking ? effort : 'none' }),
    price: () => 0,
    describeError: (t, err, model) => describeLocalError(t, settings.localUrl, err, model),
    clean: withoutThinking,
  };
}

export function askLocal(args: CallArgs): Promise<AskOutcome> {
  return askCompatible(localServer(args.settings), args, args.settings.models.local);
}

export function completeLocal(args: CompleteArgs): Promise<CompleteOutcome> {
  return completeCompatible(localServer(args.settings), args);
}

// Loads the model and caches the chat's prefix before the first question. Ollama keeps a prompt cache only where two
// consecutive prompts part, so two one-token requests that differ right after the shared prefix leave it there.
export async function warmLocal(settings: Settings, chat: Pick<ChatState, 'system' | 'turns'>, signal: AbortSignal): Promise<void> {
  const client = localClient(settings);
  const messages = [
    { role: 'system' as const, content: chat.system },
    ...chat.turns.map((t) => ({ role: t.role, content: turnText(t) })),
  ];
  for (const filler of ['0', '1']) {
    await client.chat.completions.create(
      {
        model: settings.models.local,
        messages: [...messages, { role: 'user', content: filler }],
        max_tokens: 1,
        reasoning_effort: 'none',
      } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming,
      { signal },
    );
  }
}
