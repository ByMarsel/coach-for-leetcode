import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  getApiKeys,
  getPublicSettings,
  getSettings,
  handlePageStore,
  keys,
  migrateKeys,
  pageMayUse,
  saveSettings,
} from './storage.ts';

let store: Record<string, unknown> = {};

beforeEach(() => {
  store = {};
  Object.assign(globalThis, {
    chrome: {
      storage: {
        local: {
          async get(key: string) {
            return key in store ? { [key]: structuredClone(store[key]) } : {};
          },
          async set(items: Record<string, unknown>) {
            for (const [k, v] of Object.entries(items)) store[k] = structuredClone(v);
          },
          async remove(key: string) {
            delete store[key];
          },
        },
      },
    },
  });
});

test('migrateKeys moves keys out of the settings and keeps a key already saved apart', async () => {
  store[keys.settings] = { uiLang: 'ru', apiKey: 'sk-ant-old', keys: { openai: 'sk-oa-old' }, effort: 'high' };
  store[keys.apiKeys] = { openai: 'sk-oa-new' };
  await migrateKeys();
  assert.deepEqual(store[keys.settings], { uiLang: 'ru', effort: 'high' });
  assert.deepEqual(store[keys.apiKeys], { anthropic: 'sk-ant-old', openai: 'sk-oa-new', openrouter: '' });
  await migrateKeys();
  assert.deepEqual(store[keys.apiKeys], { anthropic: 'sk-ant-old', openai: 'sk-oa-new', openrouter: '' }, 'idempotent');
});

test('public settings never carry keys, even before the migration ran', async () => {
  store[keys.settings] = { uiLang: 'de', keys: { anthropic: 'sk-ant-secret' } };
  store[keys.apiKeys] = { openrouter: 'sk-or-secret' };
  const pub = await getPublicSettings();
  assert.deepEqual(pub.keys, { anthropic: '', openai: '', openrouter: '' });
  assert.equal(pub.uiLang, 'de');
  assert.doesNotMatch(JSON.stringify(pub), /secret/);
  const full = await getSettings();
  assert.deepEqual(full.keys, { anthropic: '', openai: '', openrouter: 'sk-or-secret' }, 'keys come only from their own entry');
});

test('saveSettings stores the keys apart from everything else', async () => {
  const s = await getSettings();
  await saveSettings({ ...s, uiLang: 'fr', keys: { anthropic: 'sk-ant-1', openai: '', openrouter: '' } });
  assert.equal((store[keys.settings] as Record<string, unknown>).uiLang, 'fr');
  assert.equal('keys' in (store[keys.settings] as object), false);
  assert.deepEqual(await getApiKeys(), { anthropic: 'sk-ant-1', openai: '', openrouter: '' });
});

test('a LeetCode tab reaches only its own entries through the worker', async () => {
  for (const key of ['theme', 'drawer', 'problem:two-sum', 'attempt:two-sum']) assert.equal(pageMayUse(key), true, key);
  for (const key of ['apiKeys', 'settings', 'history', 'reviewAsk', 'chat:two-sum', 'rubric:two-sum', 'hotcold:two-sum', 'attempt:../apiKeys', 'problem:']) {
    assert.equal(pageMayUse(key), false, key);
  }
  store[keys.apiKeys] = { anthropic: 'sk-ant-secret' };
  await assert.rejects(handlePageStore({ type: 'store', op: 'get', key: 'apiKeys' }), /not readable/);
  await assert.rejects(handlePageStore({ type: 'store', op: 'set', key: 'settings', value: {} }), /not writable/);
  const settings = await handlePageStore({ type: 'store', op: 'settings' });
  assert.doesNotMatch(JSON.stringify(settings), /secret/);
  await handlePageStore({ type: 'store', op: 'set', key: 'attempt:two-sum', value: { slug: 'two-sum' } });
  assert.deepEqual(await handlePageStore({ type: 'store', op: 'get', key: 'attempt:two-sum' }), { slug: 'two-sum' });
});
