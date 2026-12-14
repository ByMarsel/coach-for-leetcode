import { detectLang } from './i18n.ts';
import { mergeSettings } from './logic.ts';
import type { StoredSettings } from './logic.ts';
import type { Spend } from './pricing.ts';
import { KEY_PROVIDERS } from './types.ts';
import type { Attempt, HistoryEntry, KeyProvider, Problem, Settings, StoreRequest } from './types.ts';

export const keys = {
  settings: 'settings',
  apiKeys: 'apiKeys',
  history: 'history',
  drawer: 'drawer',
  theme: 'theme',
  reviewAsk: 'reviewAsk',
  problem: (slug: string) => `problem:${slug}`,
  attempt: (slug: string) => `attempt:${slug}`,
  chat: (slug: string) => `chat:${slug}`,
  hotCold: (slug: string) => `hotcold:${slug}`,
  rubric: (slug: string) => `rubric:${slug}`,
  spend: (slug: string) => `spend:${slug}`,
};

export async function getItem<T>(key: string): Promise<T | undefined> {
  const result = await chrome.storage.local.get(key);
  return result[key] as T | undefined;
}

export async function setItem(key: string, value: unknown): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

export async function removeItem(key: string): Promise<void> {
  await chrome.storage.local.remove(key);
}

// API keys live apart from the settings, so anything that reads the settings never sees them.
export async function getApiKeys(): Promise<Record<KeyProvider, string>> {
  return mergeSettings({ keys: await getItem<Partial<Record<KeyProvider, unknown>>>(keys.apiKeys) }).keys;
}

export async function setApiKeys(next: Record<KeyProvider, string>): Promise<void> {
  await setItem(keys.apiKeys, next);
}

function withoutKeys(stored: StoredSettings | undefined): StoredSettings {
  const { keys: _keys, apiKey: _apiKey, ...rest } = stored ?? {};
  return rest;
}

// Earlier versions kept the keys inside the settings; move them out once, keeping any key already saved apart.
export async function migrateKeys(): Promise<void> {
  const stored = await getItem<StoredSettings>(keys.settings);
  if (!stored || (stored.keys === undefined && stored.apiKey === undefined)) return;
  const legacy = mergeSettings(stored).keys;
  const current = await getApiKeys();
  const merged = { ...legacy };
  for (const p of KEY_PROVIDERS) if (current[p]) merged[p] = current[p];
  await setApiKeys(merged);
  await setItem(keys.settings, withoutKeys(stored));
}

export async function getPublicSettings(): Promise<Settings> {
  return mergeSettings(withoutKeys(await getItem<StoredSettings>(keys.settings)), detectLang(navigator.language));
}

// Extension pages only: the settings together with the API keys.
export async function getSettings(): Promise<Settings> {
  const [publicSettings, apiKeys] = await Promise.all([getPublicSettings(), getApiKeys()]);
  return { ...publicSettings, keys: apiKeys };
}

export async function saveSettings(next: Settings): Promise<void> {
  const { keys: apiKeys, ...rest } = next;
  await Promise.all([setItem(keys.settings, rest), setApiKeys(apiKeys)]);
}

export const getProblem = (slug: string) => getItem<Problem>(keys.problem(slug));
export const getAttempt = (slug: string) => getItem<Attempt>(keys.attempt(slug));

export async function getHistory(): Promise<HistoryEntry[]> {
  return (await getItem<HistoryEntry[]>(keys.history)) ?? [];
}

const HISTORY_LIMIT = 500;

export async function appendHistory(entry: HistoryEntry): Promise<void> {
  const history = await getHistory();
  history.push(entry);
  await setItem(keys.history, history.slice(-HISTORY_LIMIT));
}

// What a LeetCode tab may read and write through the background worker; the API keys and chats are not on the list.
const PAGE_KEYS = /^(theme|drawer|problem:[a-z0-9-]+|attempt:[a-z0-9-]+)$/;

export function pageMayUse(key: string): boolean {
  return PAGE_KEYS.test(key);
}

export async function handlePageStore(msg: StoreRequest): Promise<unknown> {
  switch (msg.op) {
    case 'get':
      if (!pageMayUse(msg.key)) throw new Error(`not readable from the page: ${msg.key}`);
      return getItem(msg.key);
    case 'set':
      if (!pageMayUse(msg.key)) throw new Error(`not writable from the page: ${msg.key}`);
      return setItem(msg.key, msg.value);
    case 'settings':
      return getPublicSettings();
    case 'appendHistory':
      return appendHistory(msg.entry);
  }
}

export async function getAllSpend(): Promise<Record<string, Spend>> {
  const local = chrome.storage.local as chrome.storage.LocalStorageArea & { getKeys?: () => Promise<string[]> };
  const names = local.getKeys ? (await local.getKeys()).filter((k) => k.startsWith('spend:')) : null;
  const items = (await chrome.storage.local.get(names)) as Record<string, unknown>;
  const spend: Record<string, Spend> = {};
  for (const [key, value] of Object.entries(items)) {
    if (key.startsWith('spend:') && value && typeof value === 'object') spend[key.slice('spend:'.length)] = value as Spend;
  }
  return spend;
}
