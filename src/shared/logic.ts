import type Anthropic from '@anthropic-ai/sdk';
import { LANGS } from './i18n.ts';
import type { Lang } from './i18n.ts';
import { COACH_MODELS, EFFORTS, KEY_PROVIDERS, PROVIDERS } from './types.ts';
import type {
  Attempt,
  CoachModel,
  Difficulty,
  Effort,
  HintLevel,
  JudgeKind,
  JudgeResult,
  KeyProvider,
  Provider,
  Settings,
} from './types.ts';

export const DEFAULT_LOCAL_URL = 'http://localhost:11434/v1';

export const DEFAULT_SETTINGS: Settings = {
  uiLang: 'en',
  answerLang: 'en',
  // OpenRouter connects in three steps and has free models, so a first run starts there.
  provider: 'openrouter',
  keys: { anthropic: '', openai: '', openrouter: '' },
  models: { anthropic: 'claude-sonnet-5-5', openai: 'gpt-6.1-sol', openrouter: 'anthropic/claude-sonnet-5.5', local: '' },
  checkModels: { openai: 'gpt-6-luna', openrouter: 'anthropic/claude-haiku-5.5' },
  localUrl: DEFAULT_LOCAL_URL,
  effort: 'medium',
  coachPrompt: '',
  limitsMin: { Easy: 15, Medium: 30, Hard: 45 },
};

const DIFFICULTIES: readonly Difficulty[] = ['Easy', 'Medium', 'Hard'];

// Settings saved before providers existed: { apiKey, model } meant Anthropic.
export interface StoredSettings extends Partial<Omit<Settings, 'keys' | 'models' | 'checkModels'>> {
  keys?: Partial<Record<KeyProvider, unknown>>;
  models?: Partial<Record<Provider, unknown>>;
  checkModels?: Partial<Record<'openai' | 'openrouter', unknown>>;
  apiKey?: unknown;
  model?: unknown;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

// Only a server on this computer, so the code and the chat never leave it; "/v1" is added when the path is empty.
export function normalizeLocalUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null;
  if (url.search || url.hash || url.username || url.password) return null;
  const path = url.pathname.replace(/\/+$/, '');
  return `${url.origin}${path || '/v1'}`;
}

function lang(value: unknown, fallback: Lang): Lang {
  return LANGS.includes(value as Lang) ? (value as Lang) : fallback;
}

// `browserLang` picks both languages for someone who has never saved settings.
export function mergeSettings(stored: StoredSettings | undefined, browserLang: Lang = 'en'): Settings {
  const s = stored ?? {};
  const limitsMin = { ...DEFAULT_SETTINGS.limitsMin };
  for (const d of DIFFICULTIES) {
    const v = s.limitsMin?.[d];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) limitsMin[d] = v;
  }
  const anthropicModel = s.models?.anthropic ?? s.model;
  const keys = {
    anthropic: str(s.keys?.anthropic ?? s.apiKey),
    openai: str(s.keys?.openai),
    openrouter: str(s.keys?.openrouter),
  };
  // Settings saved before providers existed name none: the provider that has a key is the one in use.
  const keyed = KEY_PROVIDERS.find((p) => keys[p] !== '');
  return {
    uiLang: lang(s.uiLang, browserLang),
    answerLang: lang(s.answerLang, browserLang),
    provider: PROVIDERS.includes(s.provider as Provider) ? (s.provider as Provider) : (keyed ?? DEFAULT_SETTINGS.provider),
    keys,
    models: {
      anthropic: COACH_MODELS.includes(anthropicModel as CoachModel)
        ? (anthropicModel as CoachModel)
        : DEFAULT_SETTINGS.models.anthropic,
      openai: str(s.models?.openai) || DEFAULT_SETTINGS.models.openai,
      openrouter: str(s.models?.openrouter) || DEFAULT_SETTINGS.models.openrouter,
      local: str(s.models?.local),
    },
    checkModels: {
      openai: str(s.checkModels?.openai) || DEFAULT_SETTINGS.checkModels.openai,
      openrouter: str(s.checkModels?.openrouter) || DEFAULT_SETTINGS.checkModels.openrouter,
    },
    localUrl: normalizeLocalUrl(str(s.localUrl)) ?? DEFAULT_SETTINGS.localUrl,
    effort: EFFORTS.includes(s.effort as Effort) ? (s.effort as Effort) : DEFAULT_SETTINGS.effort,
    coachPrompt: typeof s.coachPrompt === 'string' ? s.coachPrompt.trim() : DEFAULT_SETTINGS.coachPrompt,
    limitsMin,
  };
}

// Whether a request can go out: a key for the chosen provider, or a model picked on the local server.
export function aiReady(s: Settings): boolean {
  return s.provider === 'local' ? s.models.local !== '' : s.keys[s.provider] !== '';
}

// The setup card's OpenRouter path with the model the user picked. A free model also runs the hot-cold checks,
// so an account without credits works; a paid one keeps the check model the user already had.
export function connectOpenRouter(s: Settings, key: string, model: string, free: boolean): Settings {
  return {
    ...s,
    provider: 'openrouter',
    keys: { ...s.keys, openrouter: key.trim() },
    models: { ...s.models, openrouter: model },
    checkModels: { ...s.checkModels, openrouter: free ? model : s.checkModels.openrouter },
  };
}

// The setup card's Anthropic path: the checked key and the Claude model picked on the card.
export function connectAnthropic(s: Settings, key: string, model: CoachModel): Settings {
  return { ...s, provider: 'anthropic', keys: { ...s.keys, anthropic: key.trim() }, models: { ...s.models, anthropic: model } };
}

// The setup card's OpenAI path: only the key, since the account's model list can be read only with it.
export function connectOpenAI(s: Settings, key: string): Settings {
  return { ...s, provider: 'openai', keys: { ...s.keys, openai: key.trim() } };
}

export function slugFromPath(pathname: string): string | null {
  const m = /^\/problems\/([a-z0-9-]+)(?:\/|$)/i.exec(pathname);
  return m?.[1] ?? null;
}

export function isContestPath(pathname: string): boolean {
  return pathname.startsWith('/contest/');
}

export function emptyHints(): Record<HintLevel, number> {
  return { nudge: 0, hint: 0, plan: 0, solution: 0 };
}

export function newAttempt(slug: string, now: number): Attempt {
  return {
    slug,
    startedAt: now,
    activeMs: 0,
    paused: false,
    runs: 0,
    submits: 0,
    hints: emptyHints(),
    lastResult: null,
    solvedAt: null,
    solvedActiveMs: null,
    hotColdUsed: false,
    started: false,
  };
}

// Caps one tick so a sleeping laptop or a throttled background tab cannot add minutes at once.
export const MAX_TICK_MS = 5000;

export function isStarted(attempt: Attempt): boolean {
  return attempt.started !== false;
}

export function startAttempt(attempt: Attempt, now: number): boolean {
  if (isStarted(attempt)) return false;
  attempt.started = true;
  attempt.startedAt = now;
  attempt.paused = false;
  return true;
}

export function advance(attempt: Attempt, deltaMs: number, visible: boolean): boolean {
  if (!visible || !isStarted(attempt) || attempt.paused || attempt.solvedAt !== null) return false;
  attempt.activeMs += Math.min(Math.max(deltaMs, 0), MAX_TICK_MS);
  return true;
}

// Whitespace-only edits neither start the timer nor trigger a paid check.
export function normalizeCode(code: string): string {
  return code.replace(/\s+/g, ' ').trim();
}

// LeetCode fills the editor itself after a load or a language switch (template, then the saved draft, sometimes late).
export const EDIT_SETTLE_MS = 10_000;

export interface EditTracker {
  baseline: string | null;
  lang: string | null;
  settleUntil: number;
}

export function newEditTracker(): EditTracker {
  return { baseline: null, lang: null, settleUntil: 0 };
}

export function isFirstEdit(tracker: EditTracker, code: string, lang: string, now: number): boolean {
  const norm = normalizeCode(code);
  if (tracker.baseline === null || tracker.lang !== lang) {
    tracker.baseline = norm;
    tracker.lang = lang;
    tracker.settleUntil = now + EDIT_SETTLE_MS;
    return false;
  }
  if (norm === tracker.baseline) return false;
  if (now < tracker.settleUntil) {
    tracker.baseline = norm;
    return false;
  }
  return true;
}

export function limitMsFor(difficulty: Difficulty | null | undefined, settings: Settings): number | null {
  return difficulty ? settings.limitsMin[difficulty] * 60_000 : null;
}

export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(ms, 0) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export interface TimeStatus {
  elapsedMs: number;
  limitMs: number | null;
  remainingMs: number | null;
  overtimeMs: number | null;
  fraction: number | null;
}

export function timeStatus(activeMs: number, limitMs: number | null): TimeStatus {
  if (limitMs === null || limitMs <= 0) {
    return { elapsedMs: activeMs, limitMs: null, remainingMs: null, overtimeMs: null, fraction: null };
  }
  return {
    elapsedMs: activeMs,
    limitMs,
    remainingMs: Math.max(limitMs - activeMs, 0),
    overtimeMs: activeMs > limitMs ? activeMs - limitMs : null,
    fraction: activeMs / limitMs,
  };
}

const STATUS_BY_CODE: Record<number, string> = {
  10: 'Accepted',
  11: 'Wrong Answer',
  12: 'Memory Limit Exceeded',
  13: 'Output Limit Exceeded',
  14: 'Time Limit Exceeded',
  15: 'Runtime Error',
  20: 'Compile Error',
};

const MAX_FIELD_CHARS = 2000;

export function clip(value: string | null, max = MAX_FIELD_CHARS): string | null {
  if (value === null) return null;
  return value.length > max ? `${value.slice(0, max)}… [truncated, ${value.length} characters in total]` : value;
}

function text(v: unknown): string | null {
  if (typeof v === 'string') return v.trim() === '' ? null : clip(v);
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (Array.isArray(v) && v.every((x) => typeof x === 'string')) {
    const joined = (v as string[]).join('\n');
    return joined.trim() === '' ? null : clip(joined);
  }
  return null;
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function trimTrailingEmpty(xs: string[]): string[] {
  const out = [...xs];
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
}

function sameAnswers(a: unknown[], b: unknown[]): boolean {
  if (!a.every((x) => typeof x === 'string') || !b.every((x) => typeof x === 'string')) return false;
  const x = trimTrailingEmpty(a as string[]);
  const y = trimTrailingEmpty(b as string[]);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

const UNFINISHED_STATES = new Set(['PENDING', 'STARTED', 'JUDGING']);

export function parseJudge(kind: JudgeKind, data: unknown, runInput: string | null, now: number): JudgeResult | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const state = typeof d.state === 'string' ? d.state : null;
  const statusCode = num(d.status_code);
  const finished = state === 'SUCCESS' || (statusCode !== null && (state === null || !UNFINISHED_STATES.has(state)));
  if (!finished) return null;

  const compare = typeof d.compare_result === 'string' ? d.compare_result : '';
  const ranOk = statusCode === 10;
  let accepted: boolean;
  if (kind === 'submit') {
    accepted = ranOk && !compare.includes('0');
  } else if (typeof d.correct_answer === 'boolean') {
    accepted = ranOk && d.correct_answer;
  } else if (Array.isArray(d.code_answer) && Array.isArray(d.expected_code_answer)) {
    accepted = ranOk && sameAnswers(d.code_answer, d.expected_code_answer);
  } else {
    accepted = ranOk && !compare.includes('0');
  }

  const reported =
    (typeof d.status_msg === 'string' && d.status_msg) ||
    (statusCode !== null ? (STATUS_BY_CODE[statusCode] ?? `Status ${statusCode}`) : 'Unknown');
  const statusMsg = ranOk && !accepted ? 'Wrong Answer' : reported;

  const passed = num(d.total_correct) ?? (compare ? [...compare].filter((c) => c === '1').length : null);
  const total = num(d.total_testcases) ?? (compare ? compare.length : null);
  const errorMsg =
    text(d.full_compile_error) ?? text(d.compile_error) ?? text(d.full_runtime_error) ?? text(d.runtime_error);

  return {
    kind,
    accepted,
    statusMsg,
    passed,
    total,
    input: accepted ? null : kind === 'submit' ? text(d.last_testcase) : clip(runInput),
    expectedOutput: accepted ? null : kind === 'submit' ? text(d.expected_output) : text(d.expected_code_answer),
    codeOutput: accepted ? null : kind === 'submit' ? text(d.code_output) : text(d.code_answer),
    errorMsg,
    at: now,
  };
}

// A mid-output fallback leaves the declined model's non-text blocks before the last `fallback` block;
// the API rejects them when the turn is sent back, while the `fallback` block itself must stay in place.
export function sanitizeAssistantContent(
  content: readonly Anthropic.Beta.BetaContentBlock[],
): Anthropic.Beta.BetaContentBlockParam[] {
  let boundary = -1;
  content.forEach((block, i) => {
    if (block.type === 'fallback') boundary = i;
  });
  return content.filter((block, i) => i >= boundary || block.type === 'text' || block.type === 'fallback');
}

export function assistantText(content: readonly Anthropic.Beta.BetaContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

export function fallbackBetas(model: CoachModel): { betas: string[]; fallbacks: 'default' | undefined } {
  return model === 'claude-haiku-5-5'
    ? { betas: [], fallbacks: undefined }
    : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
}
