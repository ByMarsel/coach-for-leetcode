import { handlePageStore, keys, migrateKeys } from './shared/storage.ts';
import type { RuntimeMessage, StoreResponse, TabRequest, WhoAmIResponse } from './shared/types.ts';

// Only the extension's own pages and this worker may open the storage; the LeetCode tab never holds the API keys.
void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
void migrateKeys();

function fromLeetCodeTab(sender: chrome.runtime.MessageSender): boolean {
  return sender.id === chrome.runtime.id && sender.tab !== undefined && (sender.url ?? '').startsWith('https://leetcode.com/');
}

chrome.action.onClicked.addListener((tab) => {
  if (tab.id === undefined) return;
  chrome.tabs.sendMessage(tab.id, { type: 'toggleDrawer' } satisfies TabRequest).catch(() => undefined);
});

chrome.runtime.onMessage.addListener((msg: RuntimeMessage, sender, sendResponse) => {
  if (msg?.type === 'whoami') {
    sendResponse({ tabId: sender.tab?.id ?? null } satisfies WhoAmIResponse);
    return;
  }
  if (msg?.type !== 'store') return;
  if (!fromLeetCodeTab(sender)) {
    sendResponse({ ok: false, error: 'forbidden' } satisfies StoreResponse);
    return;
  }
  handlePageStore(msg).then(
    (value) => sendResponse({ ok: true, value } satisfies StoreResponse),
    (err: unknown) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) } satisfies StoreResponse),
  );
  return true;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes[keys.settings]) return;
  void chrome.tabs.query({ url: 'https://leetcode.com/*' }).then((tabs) => {
    for (const tab of tabs) {
      if (tab.id !== undefined) {
        chrome.tabs.sendMessage(tab.id, { type: 'settingsChanged' } satisfies TabRequest).catch(() => undefined);
      }
    }
  });
});
