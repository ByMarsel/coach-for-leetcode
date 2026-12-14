import { createDrawer } from './drawer.ts';
import type { Drawer, Theme } from './drawer.ts';
import { advance, isFirstEdit, isStarted, limitMsFor, newAttempt, newEditTracker, slugFromPath, startAttempt } from '../shared/logic.ts';
import { keys } from '../shared/storage.ts';
import { pageStore } from './store.ts';
import { BRIDGE } from '../shared/types.ts';
import type {
  AckResponse,
  Attempt,
  CodeResponse,
  FromMainMessage,
  HelloResponse,
  JudgeResult,
  Problem,
  RuntimeMessage,
  TabRequest,
  ToMainMessage,
  WhoAmIResponse,
} from '../shared/types.ts';

let drawer: Drawer | null = null;
let slug: string | null = null;
let attempt: Attempt | null = null;
let problemReady = false;
let problemLoading = false;
let problemRetryAt = 0;
let lastTick = Date.now();
let edits = newEditTracker();
let probing = false;
let chain: Promise<unknown> = Promise.resolve();

// This tab is the only writer of its attempt, so every mutation goes through one queue.
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task);
  chain = run.catch((err: unknown) => console.warn('[lc-coach]', err));
  return run;
}

let nextId = 1;
const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (err: Error) => void }>();

function callMain(build: (id: number) => ToMainMessage, timeoutMs = 5000): Promise<unknown> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error('the page did not respond'));
    }, timeoutMs);
    waiting.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (err) => {
        clearTimeout(timer);
        reject(err);
      },
    });
    window.postMessage(build(id), location.origin);
  });
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window || event.origin !== location.origin) return;
  const msg = event.data as FromMainMessage | undefined;
  if (msg?.source !== BRIDGE || msg.dir !== 'from-main') return;
  if (msg.type === 'judge') {
    void serial(() => applyJudge(msg.slug, msg.result));
    return;
  }
  const w = waiting.get(msg.id);
  if (!w) return;
  waiting.delete(msg.id);
  if (msg.ok) w.resolve(msg.value);
  else w.reject(new Error(msg.error));
});

function notify(event: RuntimeMessage): void {
  try {
    chrome.runtime.sendMessage(event).catch(() => undefined);
  } catch {
    // The extension was reloaded; this page keeps the stale script until it is refreshed.
  }
}

async function save(): Promise<void> {
  if (attempt) await pageStore.set(keys.attempt(attempt.slug), attempt);
}

async function ensureProblem(target: string): Promise<void> {
  if (!(await pageStore.get<Problem>(keys.problem(target)))) {
    const problem = (await callMain((id) => ({ source: BRIDGE, dir: 'to-main', id, type: 'getProblem', slug: target }))) as Problem;
    await pageStore.set(keys.problem(target), problem);
  }
  if (slug === target) problemReady = true;
}

async function activate(next: string | null): Promise<void> {
  slug = next;
  attempt = null;
  problemReady = false;
  problemRetryAt = 0;
  edits = newEditTracker();
  notify({ type: 'slugChanged', slug: next });
  drawer?.setAvailable(next !== null);
  if (!next) return;
  attempt = (await pageStore.get<Attempt>(keys.attempt(next))) ?? newAttempt(next, Date.now());
  await save();
}

async function tick(): Promise<void> {
  const now = Date.now();
  const delta = now - lastTick;
  lastTick = now;
  const current = slugFromPath(location.pathname);
  if (current !== slug) await activate(current);
  if (slug && !problemReady && !problemLoading && now >= problemRetryAt) {
    const target = slug;
    problemLoading = true;
    ensureProblem(target)
      .catch((err: unknown) => {
        problemRetryAt = Date.now() + 10_000;
        console.warn('[lc-coach] could not load the problem', err);
      })
      .finally(() => {
        problemLoading = false;
      });
  }
  if (attempt && !isStarted(attempt)) void probeFirstEdit(attempt.slug);
  if (attempt && advance(attempt, delta, document.visibilityState === 'visible')) await save();
}

// The timer waits for the first real edit; reading the editor runs outside the queue so a slow page never stalls it.
async function probeFirstEdit(target: string): Promise<void> {
  if (probing) return;
  probing = true;
  try {
    const value = (await callMain((id) => ({ source: BRIDGE, dir: 'to-main', id, type: 'getCode' }))) as {
      code: string;
      lang: string;
    };
    if (!isFirstEdit(edits, value.code, value.lang, Date.now())) return;
    await serial(async () => {
      if (!attempt || attempt.slug !== target || !startAttempt(attempt, Date.now())) return;
      lastTick = Date.now();
      await save();
    });
  } catch {
    // The editor is not ready yet; the next tick tries again.
  } finally {
    probing = false;
  }
}

async function applyJudge(judgeSlug: string, result: JudgeResult): Promise<void> {
  if (!attempt || attempt.slug !== judgeSlug) return;
  if (result.kind === 'run') attempt.runs += 1;
  else attempt.submits += 1;
  attempt.lastResult = result;
  if (result.kind === 'submit' && result.accepted && attempt.solvedAt === null) {
    attempt.solvedAt = result.at;
    attempt.solvedActiveMs = attempt.activeMs;
    const [problem, settings] = await Promise.all([pageStore.get<Problem>(keys.problem(judgeSlug)), pageStore.settings()]);
    await pageStore.appendHistory({
      slug: judgeSlug,
      title: problem?.title ?? judgeSlug,
      difficulty: problem?.difficulty ?? null,
      activeMs: attempt.activeMs,
      limitMs: limitMsFor(problem?.difficulty, settings),
      runs: attempt.runs,
      submits: attempt.submits,
      hints: { ...attempt.hints },
      hotCold: attempt.hotColdUsed ?? false,
      solvedAt: result.at,
    });
  }
  await save();
}

function ownAttempt(target: string): Attempt {
  if (!attempt || attempt.slug !== target) throw new Error('this problem is not open in the tab');
  return attempt;
}

async function handle(msg: TabRequest): Promise<HelloResponse | CodeResponse | AckResponse> {
  switch (msg.type) {
    case 'hello':
      return { slug: slugFromPath(location.pathname) };
    case 'settingsChanged':
      void pageStore.settings().then((s) => drawer?.setLang(s.uiLang), () => undefined);
      return { ok: true };
    case 'toggleDrawer':
      drawer?.toggle();
      return { ok: drawer !== null };
    case 'getCode':
      try {
        const value = (await callMain((id) => ({ source: BRIDGE, dir: 'to-main', id, type: 'getCode' }))) as {
          code: string;
          lang: string;
        };
        return { ok: true, code: value.code, lang: value.lang };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    case 'setPaused':
      return serial(async () => {
        ownAttempt(msg.slug).paused = msg.paused;
        lastTick = Date.now();
        await save();
        return { ok: true };
      });
    case 'startTimer':
      return serial(async () => {
        if (startAttempt(ownAttempt(msg.slug), Date.now())) {
          lastTick = Date.now();
          await save();
        }
        return { ok: true };
      });
    case 'resetAttempt':
      return serial(async () => {
        ownAttempt(msg.slug);
        attempt = newAttempt(msg.slug, Date.now());
        edits = newEditTracker();
        lastTick = Date.now();
        await save();
        return { ok: true };
      });
    case 'hotColdUsed':
      return serial(async () => {
        ownAttempt(msg.slug).hotColdUsed = true;
        await save();
        return { ok: true };
      });
    case 'hintUsed':
      return serial(async () => {
        ownAttempt(msg.slug).hints[msg.level] += 1;
        await save();
        return { ok: true };
      });
  }
}

chrome.runtime.onMessage.addListener((msg: TabRequest, _sender, sendResponse) => {
  handle(msg).then(sendResponse, (err: unknown) =>
    sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }),
  );
  return true;
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  void serial(async () => {
    lastTick = Date.now();
    // Another tab may have advanced the same attempt while this one was hidden.
    if (slug) attempt = (await pageStore.get<Attempt>(keys.attempt(slug))) ?? attempt;
  });
});

// LeetCode (next-themes, `lc-theme` in localStorage) puts `light` or `dark` on <html>; `system` resolves to one of them.
function pageTheme(): Theme {
  const classes = document.documentElement.classList;
  if (classes.contains('dark')) return 'dark';
  if (classes.contains('light')) return 'light';
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

let savedTheme: Theme | null = null;

async function syncTheme(): Promise<Theme> {
  const theme = pageTheme();
  drawer?.setTheme(theme);
  if (theme !== savedTheme) {
    savedTheme = theme;
    await pageStore.set(keys.theme, theme);
  }
  return theme;
}

new MutationObserver(() => void syncTheme().catch(() => undefined)).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['class'],
});

void (async () => {
  try {
    const theme = await syncTheme();
    const { tabId } = (await chrome.runtime.sendMessage({ type: 'whoami' } satisfies RuntimeMessage)) as WhoAmIResponse;
    if (tabId === null) return;
    const settings = await pageStore.settings();
    drawer = await createDrawer(
      chrome.runtime.getURL(`sidepanel.html?tab=${tabId}&theme=${theme}`),
      theme,
      settings.uiLang,
    );
    drawer.setTheme(pageTheme());
    drawer.setAvailable(slug !== null);
  } catch (err) {
    console.warn('[lc-coach] could not create the panel', err);
  }
})();

void serial(tick);
const interval = setInterval(() => {
  if (!chrome.runtime?.id) {
    clearInterval(interval);
    return;
  }
  void serial(tick);
}, 1000);
