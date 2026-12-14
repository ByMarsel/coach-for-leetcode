import type { HistoryEntry, Settings, StoreRequest, StoreResponse } from '../shared/types.ts';

async function call<T>(request: StoreRequest): Promise<T> {
  const response = (await chrome.runtime.sendMessage(request)) as StoreResponse | undefined;
  if (!response?.ok) throw new Error(response?.error ?? 'the extension did not answer');
  return response.value as T;
}

export const pageStore = {
  get: <T>(key: string) => call<T | undefined>({ type: 'store', op: 'get', key }),
  set: (key: string, value: unknown) => call<void>({ type: 'store', op: 'set', key, value }),
  settings: () => call<Settings>({ type: 'store', op: 'settings' }),
  appendHistory: (entry: HistoryEntry) => call<void>({ type: 'store', op: 'appendHistory', entry }),
};
