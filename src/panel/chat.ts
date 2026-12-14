import type Anthropic from '@anthropic-ai/sdk';
import type { Translate } from '../shared/i18n.ts';
import type { Effort, Provider, Settings } from '../shared/types.ts';

export type ViewItem =
  | { role: 'user'; label: string; text: string }
  // `offer` puts the Show solution button under a reply that declined to give the solution.
  | { role: 'assistant'; text: string; note?: string; offer?: 'solution' }
  | { role: 'notice'; text: string; tone: 'info' | 'error' };

export type UserTurn = { role: 'user'; text: string };
// `anthropic` keeps the raw blocks so Claude gets its own thinking back; other providers replay `text`.
export type AssistantTurn = { role: 'assistant'; text: string; anthropic?: Anthropic.Beta.BetaContentBlockParam[] };
export type ChatTurn = UserTurn | AssistantTurn;

// `system` is frozen when the chat starts: the API ties thinking blocks to an unchanged prefix.
export interface ChatState {
  system: string;
  turns: ChatTurn[];
  view: ViewItem[];
}

export type AskOutcome =
  | { kind: 'answer'; turn: AssistantTurn; note: string | null; truncated: boolean }
  | { kind: 'refusal'; message: string; partial: string }
  | { kind: 'aborted'; partial: string }
  | { kind: 'error'; message: string; partial: string };

// What the model is doing before its answer starts: taking in the request, or reasoning about it.
export type PendingStatus = 'reading' | 'thinking';

export interface CallArgs {
  settings: Settings;
  chat: ChatState;
  userText: string;
  onText: (textSoFar: string) => void;
  // Only servers whose stream shows these phases report them.
  onStatus?: (status: PendingStatus) => void;
  signal: AbortSignal;
  // Called once per finished request with its price in USD, or null when the price is not known.
  onSpend?: (usd: number | null) => void;
}

// A single request outside the chat: hidden from the user and never added to the conversation.
export interface CompleteArgs {
  settings: Settings;
  model: string;
  effort: Effort;
  // Only Claude honours this; other providers always reason at `effort`.
  thinking: boolean;
  system: string;
  user: string;
  signal: AbortSignal;
  onSpend?: (usd: number | null) => void;
}

export type CompleteOutcome = { ok: true; text: string } | { ok: false; message: string };

export const PROVIDER_LABELS: Record<Provider, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  openrouter: 'OpenRouter',
  local: 'Ollama / LM Studio',
};

const PROVIDER_HOSTS: Record<Provider, string> = {
  anthropic: 'api.anthropic.com',
  openai: 'api.openai.com',
  openrouter: 'openrouter.ai',
  local: 'localhost',
};

export function turnText(turn: ChatTurn): string {
  return turn.text.trim() === '' ? '(empty reply)' : turn.text;
}

export interface Failure {
  provider: Provider;
  status: number | undefined;
  message: string;
  connection: boolean;
}

export function describeFailure(t: Translate, { provider, status, message, connection }: Failure): string {
  const params = { provider: PROVIDER_LABELS[provider], host: PROVIDER_HOSTS[provider], message, status: status ?? '' };
  if (connection) return t('errNoConnection', params);
  switch (status) {
    case 400:
      return t('errBadRequest', params);
    case 401:
      return t('errBadKey', params);
    case 402:
      return t('errNoCredits', params);
    case 403:
      return t('errForbidden', params);
    case 404:
      return t('errNoModel', params);
    case 429:
      return t('errRateLimit', params);
    case undefined:
      return t('errProvider', params);
    default:
      return t('errApi', params);
  }
}

type StoredBlock = { type?: unknown; text?: unknown };
type StoredMessage = { role?: unknown; content?: unknown };

function blocksText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return (content as StoredBlock[])
    .filter((b) => b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text as string)
    .join('');
}

// Chats saved before providers existed kept raw Anthropic `messages` instead of `turns`.
export function normalizeChat(stored: unknown): ChatState | null {
  if (!stored || typeof stored !== 'object') return null;
  const s = stored as { system?: unknown; turns?: unknown; messages?: unknown; view?: unknown };
  if (typeof s.system !== 'string') return null;
  const view = Array.isArray(s.view) ? (s.view as ViewItem[]) : [];
  if (Array.isArray(s.turns)) return { system: s.system, turns: s.turns as ChatTurn[], view };
  const messages = Array.isArray(s.messages) ? (s.messages as StoredMessage[]) : [];
  const turns = messages.map((m): ChatTurn => {
    if (m.role !== 'assistant') return { role: 'user', text: blocksText(m.content) };
    const turn: AssistantTurn = { role: 'assistant', text: blocksText(m.content) };
    if (Array.isArray(m.content)) turn.anthropic = m.content as Anthropic.Beta.BetaContentBlockParam[];
    return turn;
  });
  return { system: s.system, turns, view };
}
