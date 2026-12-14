import type { Lang } from './i18n.ts';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export const HINT_LEVELS = ['nudge', 'hint', 'plan', 'solution'] as const;
export type HintLevel = (typeof HINT_LEVELS)[number];

export type CoachAction = HintLevel | 'explain' | 'review' | 'tests' | 'debug' | 'debrief' | 'chat';

export const COACH_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] as const;
export type CoachModel = (typeof COACH_MODELS)[number];

export const EFFORTS = ['low', 'medium', 'high'] as const;
export type Effort = (typeof EFFORTS)[number];

export interface Problem {
  slug: string;
  frontendId: string;
  title: string;
  difficulty: Difficulty;
  contentHtml: string | null;
  isPaidOnly: boolean;
}

export type JudgeKind = 'run' | 'submit';

export interface JudgeResult {
  kind: JudgeKind;
  accepted: boolean;
  statusMsg: string;
  passed: number | null;
  total: number | null;
  input: string | null;
  expectedOutput: string | null;
  codeOutput: string | null;
  errorMsg: string | null;
  at: number;
}

export interface Attempt {
  slug: string;
  startedAt: number;
  activeMs: number;
  paused: boolean;
  runs: number;
  submits: number;
  hints: Record<HintLevel, number>;
  lastResult: JudgeResult | null;
  solvedAt: number | null;
  solvedActiveMs: number | null;
  hotColdUsed?: boolean;
  // Absent on attempts saved before the timer waited for the first edit: those count as started.
  started?: boolean;
}

export interface HistoryEntry {
  slug: string;
  title: string;
  difficulty: Difficulty | null;
  activeMs: number;
  limitMs: number | null;
  runs: number;
  submits: number;
  hints: Record<HintLevel, number>;
  hotCold?: boolean;
  solvedAt: number;
}

export const PROVIDERS = ['anthropic', 'openai', 'openrouter', 'local'] as const;
export type Provider = (typeof PROVIDERS)[number];

export const KEY_PROVIDERS = ['anthropic', 'openai', 'openrouter'] as const;
export type KeyProvider = (typeof KEY_PROVIDERS)[number];

export interface Settings {
  uiLang: Lang;
  answerLang: Lang;
  provider: Provider;
  keys: Record<KeyProvider, string>;
  models: { anthropic: CoachModel; openai: string; openrouter: string; local: string };
  localUrl: string;
  checkModels: { openai: string; openrouter: string };
  effort: Effort;
  coachPrompt: string;
  limitsMin: Record<Difficulty, number>;
}

export type TabRequest =
  | { type: 'hello' }
  | { type: 'getCode'; slug: string }
  | { type: 'setPaused'; slug: string; paused: boolean }
  | { type: 'startTimer'; slug: string }
  | { type: 'resetAttempt'; slug: string }
  | { type: 'hintUsed'; slug: string; level: HintLevel }
  | { type: 'hotColdUsed'; slug: string }
  | { type: 'settingsChanged' }
  | { type: 'toggleDrawer' };

export type HelloResponse = { slug: string | null };
export type CodeResponse = { ok: true; code: string; lang: string } | { ok: false; error: string };
export type AckResponse = { ok: boolean; error?: string };

// Content scripts cannot open chrome.storage (it is restricted to the extension's own pages); they go through these.
export type StoreRequest =
  | { type: 'store'; op: 'get'; key: string }
  | { type: 'store'; op: 'set'; key: string; value: unknown }
  | { type: 'store'; op: 'settings' }
  | { type: 'store'; op: 'appendHistory'; entry: HistoryEntry };
export type StoreResponse = { ok: true; value?: unknown } | { ok: false; error: string };

export type RuntimeMessage = { type: 'slugChanged'; slug: string | null } | { type: 'whoami' } | StoreRequest;
export type WhoAmIResponse = { tabId: number | null };

export const BRIDGE = 'lc-coach';

export type ToMainMessage =
  | { source: typeof BRIDGE; dir: 'to-main'; id: number; type: 'getCode' }
  | { source: typeof BRIDGE; dir: 'to-main'; id: number; type: 'getProblem'; slug: string };

export type FromMainMessage =
  | { source: typeof BRIDGE; dir: 'from-main'; id: number; type: 'reply'; ok: true; value: unknown }
  | { source: typeof BRIDGE; dir: 'from-main'; id: number; type: 'reply'; ok: false; error: string }
  | { source: typeof BRIDGE; dir: 'from-main'; type: 'judge'; slug: string; result: JudgeResult };
