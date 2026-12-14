import OpenAI from 'openai';
import type { AskOutcome, CallArgs, CompleteArgs, CompleteOutcome } from '../chat.ts';
import { askCompatible, completeCompatible } from './compatible.ts';
import type { CompatibleServer } from './compatible.ts';
import { describeOpenAIError } from './openai.ts';

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

// Lists the extension in OpenRouter's public app rankings; the headers name the app, not the user.
export const OPENROUTER_APP_HEADERS = {
  'HTTP-Referer': 'https://github.com/ByMarsel/coach-for-leetcode',
  'X-OpenRouter-Title': 'AI Coach for LeetCode',
  'X-OpenRouter-Categories': 'programming-app',
};

function openRouter(apiKey: string): CompatibleServer {
  return {
    label: 'OpenRouter',
    client: new OpenAI({ apiKey, baseURL: OPENROUTER_BASE_URL, dangerouslyAllowBrowser: true, defaultHeaders: OPENROUTER_APP_HEADERS }),
    // OpenRouter extends the OpenAI request with a `reasoning` field.
    reasoning: (effort) => ({ reasoning: { effort } }),
    // OpenRouter reports the request's price itself, on the last chunk.
    price: (usage) => {
      const cost = (usage as { cost?: unknown } | null)?.cost;
      return typeof cost === 'number' ? cost : null;
    },
    describeError: (t, err) => describeOpenAIError(t, 'openrouter', err),
  };
}

// False only when OpenRouter refuses the key; a network failure is left for the first request to report.
export async function openRouterKeyAccepted(apiKey: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(`${OPENROUTER_BASE_URL}/key`, { headers: { Authorization: `Bearer ${apiKey}` }, signal });
    return response.status !== 401 && response.status !== 403;
  } catch {
    return true;
  }
}

export function askOpenRouter(args: CallArgs): Promise<AskOutcome> {
  return askCompatible(openRouter(args.settings.keys.openrouter), args, args.settings.models.openrouter);
}

export function completeOpenRouter(args: CompleteArgs): Promise<CompleteOutcome> {
  return completeCompatible(openRouter(args.settings.keys.openrouter), args);
}
