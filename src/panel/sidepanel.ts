import { CoachRequest } from './coach.ts';
import { HotCold } from './hotcold.ts';
import {
  fetchLocalModelIds,
  fetchOpenAIModelIds,
  fetchOpenRouterOptions,
  filterModelOptions,
  isFreeOption,
  plainOptions,
} from './models.ts';
import { anthropicKeyAccepted } from './providers/anthropic.ts';
import { openAIKeyAccepted } from './providers/openai.ts';
import { openRouterKeyAccepted } from './providers/openrouter.ts';
import { describeUnreachable, extensionOrigin, warmLocal } from './providers/local.ts';
import type { ModelOption } from './models.ts';
import type { HotColdView } from './hotcold.ts';
import { Typewriter } from './typewriter.ts';
import { PatternsView } from './patterns/view.ts';
import { ReviewPrompt } from './review-ask.ts';
import { normalizeChat } from './chat.ts';
import type { AskOutcome, ChatState, PendingStatus, ViewItem } from './chat.ts';
import {
  aiReady,
  connectAnthropic,
  connectOpenAI,
  connectOpenRouter,
  formatClock,
  isContestPath,
  isStarted,
  limitMsFor,
  mergeSettings,
  normalizeLocalUrl,
  timeStatus,
} from '../shared/logic.ts';
import { contactMailto } from '../shared/contact.ts';
import { renderMarkdown, stablePartial } from '../shared/markdown.ts';
import { addSpend, CLAUDE_MODEL_NAMES, claudePrice, formatPerMillion, formatUsd, NO_SPEND } from '../shared/pricing.ts';
import type { Spend } from '../shared/pricing.ts';
import { LANG_NATIVE_NAMES, LANGS, translator } from '../shared/i18n.ts';
import type { Lang, MessageKey, Translate } from '../shared/i18n.ts';
import { buildSystemPrompt, buildUserTurn, defaultCoachPrompt, isDefaultCoachPrompt, splitOffer } from '../shared/prompts.ts';
import { getAllSpend, getAttempt, getHistory, getItem, getProblem, getSettings, keys, migrateKeys, removeItem, saveSettings, setItem } from '../shared/storage.ts';
import { HINT_LEVELS, KEY_PROVIDERS } from '../shared/types.ts';
import type {
  AckResponse,
  Attempt,
  CoachAction,
  CoachModel,
  CodeResponse,
  Effort,
  HelloResponse,
  HintLevel,
  KeyProvider,
  Problem,
  Provider,
  RuntimeMessage,
  Settings,
  TabRequest,
} from '../shared/types.ts';

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
}

const ui = {
  notice: byId('notice'),
  problemBox: byId('problem-box'),
  title: byId('p-title'),
  diff: byId('p-diff'),
  timer: byId('timer'),
  timerSub: byId('timer-sub'),
  progress: byId('progress-bar'),
  stats: byId('stats'),
  pause: byId<HTMLButtonElement>('btn-pause'),
  hotcold: byId<HTMLButtonElement>('btn-hotcold'),
  hcRow: byId('hc-row'),
  hcBar: byId('hc-bar'),
  hcValue: byId('hc-value'),
  reset: byId<HTMLButtonElement>('btn-reset'),
  lastResult: byId('last-result'),
  chat: byId('chat'),
  viewCoach: byId('view-coach'),
  viewSettings: byId('view-settings'),
  aiGate: byId('ai-gate'),
  aiGateBtn: byId<HTMLButtonElement>('ai-gate-btn'),
  setup: byId('ai-setup'),
  setupLead: byId('setup-lead'),
  setupForm: byId<HTMLFormElement>('setup-form'),
  setupSteps: byId('setup-steps'),
  setupKeyRow: byId('setup-key-row'),
  setupKey: byId<HTMLInputElement>('setup-key'),
  setupModelRow: byId('setup-model-row'),
  setupModel: byId<HTMLSelectElement>('setup-model'),
  setupConnect: byId<HTMLButtonElement>('setup-connect'),
  setupNote: byId('setup-model-note'),
  setupHint: byId('setup-hint'),
  setupStatus: byId('setup-status'),
  aiMore: byId('ai-more'),
  aboutSite: byId<HTMLAnchorElement>('about-site'),
  aboutSupport: byId<HTMLAnchorElement>('about-support'),
  composer: byId<HTMLFormElement>('composer'),
  input: byId<HTMLTextAreaElement>('input'),
  actions: byId('actions'),
  actionsToggle: byId<HTMLButtonElement>('btn-actions'),
  send: byId<HTMLButtonElement>('btn-send'),
  stop: byId<HTMLButtonElement>('btn-stop'),
  newChat: byId<HTMLButtonElement>('btn-newchat'),
  historySummary: byId('history-summary'),
  historyList: byId('history-list'),
  settingsForm: byId<HTMLFormElement>('settings-form'),
  settingsStatus: byId('settings-status'),
  sUiLang: byId<HTMLSelectElement>('s-ui-lang'),
  sAnswerLang: byId<HTMLSelectElement>('s-answer-lang'),
  sProvider: byId<HTMLSelectElement>('s-provider'),
  sKeys: {
    anthropic: byId<HTMLInputElement>('s-key-anthropic'),
    openai: byId<HTMLInputElement>('s-key-openai'),
    openrouter: byId<HTMLInputElement>('s-key-openrouter'),
  },
  sModelAnthropic: byId<HTMLSelectElement>('s-model-anthropic'),
  sLocalUrl: byId<HTMLInputElement>('s-local-url'),
  sLocalStatus: byId('s-local-status'),
  sLocalOrigin: byId('s-local-origin'),
  sKeyRemove: [...document.querySelectorAll<HTMLButtonElement>('.key-remove')],
  sPrompt: byId<HTMLTextAreaElement>('s-prompt'),
  sPromptToggle: byId<HTMLButtonElement>('s-prompt-toggle'),
  sPromptBox: byId('s-prompt-box'),
  sPromptReset: byId<HTMLButtonElement>('s-prompt-reset'),
  providerFields: [...document.querySelectorAll<HTMLElement>('.provider-fields')],
  sEffort: byId<HTMLSelectElement>('s-effort'),
  sEasy: byId<HTMLInputElement>('s-easy'),
  sMedium: byId<HTMLInputElement>('s-medium'),
  sHard: byId<HTMLInputElement>('s-hard'),
  actionButtons: [...document.querySelectorAll<HTMLButtonElement>('[data-action]')],
  tabButtons: [...document.querySelectorAll<HTMLButtonElement>('[data-view]')],
};
ui.aboutSupport.href = contactMailto();

type ViewName = 'coach' | 'patterns' | 'history' | 'settings' | 'help';

const state = {
  tabId: null as number | null,
  slug: null as string | null,
  problem: null as Problem | null,
  attempt: null as Attempt | null,
  chat: null as ChatState | null,
  settings: mergeSettings(undefined),
  request: null as CoachRequest | null,
  view: 'coach' as ViewName,
  notice: null as MessageKey | null,
};

let t: Translate = translator(state.settings.uiLang);
const patternsView = new PatternsView(byId('view-patterns'));
const reviewPrompt = new ReviewPrompt(
  byId<HTMLDialogElement>('review-ask'),
  () => t,
  () => ({ solvedAt: state.attempt?.solvedAt ?? null, visible: state.view === 'coach' && state.slug !== null }),
);

const ACTION_KEYS: Record<CoachAction, MessageKey> = {
  explain: 'actExplain',
  nudge: 'actNudge',
  hint: 'actHint',
  plan: 'actPlan',
  review: 'actReview',
  tests: 'actTests',
  debug: 'actDebug',
  debrief: 'actDebrief',
  solution: 'actSolution',
  chat: 'actChat',
};

for (const select of [ui.sUiLang, ui.sAnswerLang]) {
  select.replaceChildren(...LANGS.map((lang) => new Option(LANG_NATIVE_NAMES[lang], lang)));
}

function applyLang(lang: Lang): void {
  t = translator(lang);
  document.documentElement.lang = lang;
  patternsView.setLang(lang);
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n as MessageKey, { provider: el.dataset.i18nProvider ?? '' });
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria as MessageKey));
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    el.title = t(el.dataset.i18nTitle as MessageKey);
  }
  for (const el of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]')) {
    el.placeholder = t(el.dataset.i18nPlaceholder as MessageKey);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-rich]')) {
    fillRich(el, t(el.dataset.i18nRich as MessageKey));
  }
  renderSetupModels();
  ui.chat.dataset.empty = t('chatEmpty');
  refreshModelLabels(lang);
  const manifest = chrome.runtime.getManifest();
  byId('about-version').textContent = `${manifest.name} ${manifest.version}`;
  // The site has English and Russian.
  // UTM tags (MAR-338): the site's analytics tell visits from the extension's Settings apart.
  ui.aboutSite.href = `https://www.patternshero.com/${lang === 'ru' ? 'ru' : 'en'}/?utm_source=ai-coach&utm_medium=extension&utm_content=settings`;
  ui.notice.textContent = state.notice ? t(state.notice) : '';
  reviewPrompt.relabel();
}

// The panel lives in an iframe that the content script puts on one LeetCode tab and names in `?tab=`.
const boundTabId = (() => {
  const id = Number(new URLSearchParams(location.search).get('tab'));
  return Number.isInteger(id) && id > 0 ? id : null;
})();

function applyTheme(theme: unknown): void {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
}

applyTheme(new URLSearchParams(location.search).get('theme'));

async function sendToTab<R>(tabId: number, msg: TabRequest): Promise<R> {
  return (await chrome.tabs.sendMessage(tabId, msg)) as R;
}

function htmlToText(html: string | null): string | null {
  if (!html) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('img').forEach((img) => {
    img.replaceWith(`[image: ${img.getAttribute('alt') || img.getAttribute('src') || ''}]\n`);
  });
  doc.querySelectorAll('sup').forEach((el) => el.prepend('^'));
  doc.querySelectorAll('li').forEach((el) => el.prepend('- '));
  doc.querySelectorAll('br').forEach((el) => el.replaceWith('\n'));
  doc.querySelectorAll('p, pre, li, div, ul, ol, h1, h2, h3, h4, table, tr').forEach((el) => el.append('\n'));
  return (doc.body.textContent ?? '')
    .replace(/ /g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------- target tab ----------

let refreshSeq = 0;

async function refreshTarget(): Promise<void> {
  const seq = ++refreshSeq;
  const tab = boundTabId === null ? undefined : await chrome.tabs.get(boundTabId).catch(() => undefined);
  let url: URL | null = null;
  try {
    url = tab?.url ? new URL(tab.url) : null;
  } catch {
    url = null;
  }
  let next: { tabId: number | null; slug: string | null; notice: MessageKey | null };
  if (!tab?.id || !url || url.origin !== 'https://leetcode.com') {
    next = { tabId: null, slug: null, notice: 'noticeOpenProblem' };
  } else if (isContestPath(url.pathname)) {
    next = {
      tabId: null,
      slug: null,
      notice: 'noticeContest',
    };
  } else {
    try {
      const hello = await sendToTab<HelloResponse>(tab.id, { type: 'hello' });
      next = hello?.slug
        ? { tabId: tab.id, slug: hello.slug, notice: null }
        : { tabId: null, slug: null, notice: 'noticeProblemPage' };
    } catch {
      next = {
        tabId: null,
        slug: null,
        notice: 'noticeReload',
      };
    }
  }
  if (seq !== refreshSeq) return;
  await setTarget(next.tabId, next.slug, next.notice);
}

async function setTarget(tabId: number | null, slug: string | null, notice: MessageKey | null): Promise<void> {
  state.tabId = tabId;
  state.notice = notice;
  ui.notice.textContent = notice ? t(notice) : '';
  if (slug !== state.slug) {
    state.slug = slug;
    state.problem = null;
    state.attempt = null;
    state.chat = null;
    if (slug) {
      const [problem, attempt, chat] = await Promise.all([
        getProblem(slug),
        getAttempt(slug),
        getItem<unknown>(keys.chat(slug)),
      ]);
      if (state.slug !== slug) return;
      state.problem = problem ?? null;
      state.attempt = attempt ?? null;
      state.chat = normalizeChat(chat);
    }
    await hotCold.load(slug);
  }
  render();
}

// ---------- rendering ----------

function render(): void {
  ui.problemBox.hidden = state.slug === null;
  renderProblem();
  renderAttempt();
  renderChat();
  renderSetup();
  renderControls();
  hotCold.render();
  warmUp();
  reviewPrompt.check();
}

function chatFor(problem: Problem): ChatState {
  return (
    state.chat ?? {
      system: buildSystemPrompt(
        problem,
        htmlToText(problem.contentHtml),
        state.settings.coachPrompt || defaultCoachPrompt(state.settings.provider),
        state.settings.answerLang,
      ),
      turns: [],
      view: [],
    }
  );
}

// A local model is free to run ahead of time; the chat it prepares for is the one the next question will extend.
let warmed: { key: string; controller: AbortController } | null = null;

function warmUp(): void {
  const { settings, problem } = state;
  if (settings.provider !== 'local' || !settings.models.local || !problem || state.request) return;
  const chat = chatFor(problem);
  const key = JSON.stringify([settings.localUrl, settings.models.local, chat.system, chat.turns.length]);
  if (warmed?.key === key) return;
  warmed?.controller.abort();
  const controller = new AbortController();
  warmed = { key, controller };
  warmLocal(settings, chat, controller.signal).catch(() => undefined);
}

function renderProblem(): void {
  const p = state.problem;
  ui.title.textContent = p ? `${p.frontendId}. ${p.title}` : (state.slug ?? '');
  ui.diff.textContent = p ? p.difficulty : t('loadingProblem');
  ui.diff.className = `badge ${p ? p.difficulty : 'muted'}`;
}

function hintTotal(hints: Record<HintLevel, number>): number {
  return HINT_LEVELS.reduce((sum, level) => sum + hints[level], 0);
}

function renderAttempt(): void {
  const a = state.attempt;
  const limitMs = limitMsFor(state.problem?.difficulty, state.settings);
  ui.timer.className = 'timer';
  ui.progress.className = '';
  if (!a) {
    ui.timer.textContent = '00:00';
    ui.timerSub.textContent = limitMs ? t('limit', { time: formatClock(limitMs) }) : '';
    ui.progress.style.width = '0';
    ui.stats.textContent = t('timerHint');
    ui.lastResult.hidden = true;
    return;
  }
  if (!isStarted(a)) {
    ui.timer.textContent = '00:00';
    ui.timerSub.textContent = limitMs ? t('limit', { time: formatClock(limitMs) }) : '';
    ui.progress.style.width = '0';
    ui.stats.textContent = t('timerWaiting');
    ui.pause.classList.add('paused');
    ui.pause.title = t('startTimer');
    ui.pause.setAttribute('aria-label', t('startTimer'));
    renderLastResult(a);
    return;
  }
  const time = timeStatus(a.solvedActiveMs ?? a.activeMs, limitMs);
  ui.timer.textContent = formatClock(time.elapsedMs);
  let sub: string;
  if (a.solvedAt !== null) {
    ui.timer.classList.add('ok');
    sub = `${t('solved')}${time.limitMs !== null ? ` · ${t('limit', { time: formatClock(time.limitMs) })}` : ''}`;
  } else if (time.overtimeMs !== null) {
    ui.timer.classList.add('bad');
    sub = `${t('timeUp')} · +${formatClock(time.overtimeMs)}`;
  } else if (time.limitMs !== null) {
    if ((time.fraction ?? 0) >= 0.8) ui.timer.classList.add('warn');
    sub = t('ofRemaining', { limit: formatClock(time.limitMs), remaining: formatClock(time.remainingMs ?? 0) });
  } else {
    sub = '';
  }
  if (a.paused && a.solvedAt === null) {
    ui.timer.classList.add('paused');
    sub = sub ? `${t('paused')} · ${sub}` : t('paused');
  }
  ui.timerSub.textContent = sub;
  const fraction = Math.min(time.fraction ?? 0, 1);
  ui.progress.style.width = `${fraction * 100}%`;
  if (time.overtimeMs !== null) ui.progress.className = 'bad';
  else if (fraction >= 0.8) ui.progress.className = 'warn';
  ui.stats.textContent = t('stats', { runs: a.runs, submits: a.submits, hints: hintTotal(a.hints) });
  const pauseLabel = a.paused ? t('resume') : t('pause');
  ui.pause.classList.toggle('paused', a.paused);
  ui.pause.title = pauseLabel;
  ui.pause.setAttribute('aria-label', pauseLabel);

  renderLastResult(a);
}

function renderLastResult(a: Attempt): void {
  const r = a.lastResult;
  ui.lastResult.hidden = r === null;
  if (r) {
    ui.lastResult.className = `result${r.accepted ? ' ok' : ''}`;
    const status = document.createElement('span');
    status.className = 'status';
    status.textContent = r.statusMsg;
    const kind = document.createElement('span');
    kind.className = 'kind';
    kind.textContent = r.kind === 'submit' ? 'Submit' : 'Run';
    const parts: (HTMLElement | string)[] = [status];
    if (r.passed !== null && r.total !== null) parts.push(t('testsPassed', { passed: r.passed, total: r.total }));
    parts.push(kind);
    ui.lastResult.replaceChildren(...parts);
  }
}

function hotColdWord(view: HotColdView, progress: number): string {
  if (view.direction === 'solved') return t('hcSolved');
  if (view.direction === 'wrong' || progress < 0.34) return t('hcCold');
  return progress < 0.67 ? t('hcWarm') : t('hcHot');
}

function renderHotCold(view: HotColdView): void {
  ui.hotcold.classList.toggle('on', view.enabled);
  const label = view.enabled ? t('hcOff') : t('hcOn');
  ui.hotcold.title = label;
  ui.hotcold.setAttribute('aria-label', label);
  ui.hotcold.disabled = state.slug === null;
  ui.hcRow.hidden = !view.enabled;
  ui.hcRow.classList.toggle('busy', view.busy);
  const known = view.progress !== null && view.direction !== 'unclear';
  const progress = view.progress ?? 0;
  // Red at 0, through yellow, to green at 1; a dead end stays red but visible.
  const shown = view.direction === 'wrong' ? 0.06 : known ? Math.max(progress, 0.03) : 0;
  const hue = view.direction === 'wrong' ? 0 : Math.round(120 * progress);
  ui.hcBar.style.width = `${shown * 100}%`;
  ui.hcRow.classList.toggle('pending', shown === 0);
  ui.hcBar.style.backgroundColor = `hsl(${hue} 72% 46%)`;
  ui.hcValue.textContent = known ? `${Math.round(progress * 100)}%` : view.busy ? t('hcChecking') : '—';
  ui.hcRow.title = view.error
    ? t('hcError', { error: view.error })
    : known
      ? [hotColdWord(view, progress), view.note].filter(Boolean).join(' · ')
      : view.note || t('hcWaiting');
}

function renderControls(): void {
  const busy = state.request !== null;
  const ready = aiReady(state.settings);
  const a = state.attempt;
  for (const btn of ui.actionButtons) {
    const action = btn.dataset.action as CoachAction;
    if (action === 'debug') btn.hidden = !a?.lastResult || a.lastResult.accepted;
    if (action === 'debrief') btn.hidden = !a || a.solvedAt === null;
    btn.disabled = busy || !ready;
  }
  for (const btn of ui.chat.querySelectorAll<HTMLButtonElement>('.msg-actions button')) btn.disabled = busy;
  ui.send.hidden = busy;
  ui.newChat.disabled = busy || state.chat === null;
  ui.reset.disabled = busy || !a;
  const resetLabel = a && a.solvedAt !== null ? t('resetSolved') : t('reset');
  ui.reset.title = resetLabel;
  ui.reset.setAttribute('aria-label', resetLabel);
  ui.pause.disabled = !a || a.solvedAt !== null;
  ui.stop.hidden = !busy;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

function addCopyButtons(root: HTMLElement): void {
  for (const pre of root.querySelectorAll('pre')) {
    const code = pre.querySelector('code')?.textContent ?? '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn s';
    btn.textContent = t('copy');
    btn.addEventListener('click', () => {
      void copyText(code).then((ok) => {
        if (!ok) return;
        btn.textContent = t('copied');
        setTimeout(() => {
          btn.textContent = t('copy');
        }, 1500);
      });
    });
    const block = document.createElement('div');
    block.className = 'codeblock';
    pre.replaceWith(block);
    block.append(pre, btn);
  }
}

function nearBottom(): boolean {
  return ui.chat.scrollTop + ui.chat.clientHeight >= ui.chat.scrollHeight - 120;
}

function scrollDown(): void {
  ui.chat.scrollTop = ui.chat.scrollHeight;
}

function messageElement(item: ViewItem): HTMLElement {
  const el = document.createElement('div');
  if (item.role === 'user') {
    el.className = 'msg user';
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = item.label;
    el.append(label);
    if (item.text) el.append(item.text);
  } else if (item.role === 'assistant') {
    el.className = 'msg assistant';
    const body = document.createElement('div');
    body.innerHTML = renderMarkdown(item.text);
    addCopyButtons(body);
    el.append(body);
    if (item.note) {
      const note = document.createElement('div');
      note.className = 'meta';
      note.textContent = item.note;
      el.append(note);
    }
    if (item.offer === 'solution') el.append(offerActions());
  } else {
    el.className = `msg notice${item.tone === 'error' ? ' error' : ''}`;
    el.textContent = item.text;
  }
  return el;
}

// The same Show solution as in Coach actions: a second click to confirm, and the peek is counted.
function offerActions(): HTMLElement {
  const solution = offerButton('actSolution', 'tipSolution', 'chip danger');
  solution.addEventListener('click', () => armOnce(solution, t('confirmSolution'), () => void ask('solution')));
  const hint = offerButton('actHint', 'tipHint', 'chip');
  hint.addEventListener('click', () => void ask('hint'));
  const row = document.createElement('div');
  row.className = 'msg-actions';
  row.append(solution, hint);
  return row;
}

function offerButton(label: MessageKey, tip: MessageKey, className: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.dataset.i18n = label;
  btn.textContent = t(label);
  btn.dataset.i18nTitle = tip;
  btn.title = t(tip);
  btn.disabled = state.request !== null;
  return btn;
}

function renderChat(): void {
  ui.chat.replaceChildren(...(state.chat?.view ?? []).map(messageElement));
}

// ---------- asking Claude ----------

function flashNotice(text: string): void {
  ui.notice.textContent = text;
}

function isHintLevel(action: CoachAction): action is HintLevel {
  return (HINT_LEVELS as readonly string[]).includes(action);
}

// Anything that needs a model leads to the AI section of Settings while there is none.
function openSetup(): boolean {
  if (aiReady(state.settings)) return false;
  showView('settings');
  ui.viewSettings.scrollTop = 0;
  if (!ui.setup.hidden) ui.setupKey.focus();
  return true;
}

async function ask(action: CoachAction): Promise<void> {
  const { slug, tabId, problem } = state;
  if (state.request || !slug || tabId === null) return;
  if (openSetup()) return;
  if (!problem) {
    flashNotice(t('problemLoading'));
    return;
  }
  const message = ui.input.value.trim();
  if (action === 'chat' && !message) return;
  ui.input.value = '';
  fitInput();
  flashNotice('');

  const request = new CoachRequest();
  state.request = request;
  renderControls();
  try {
    await converse(request, action, message, slug, tabId, problem);
  } catch (err) {
    flashNotice(t('somethingWrong', { error: err instanceof Error ? err.message : String(err) }));
  } finally {
    state.request = null;
    renderControls();
  }
}

// Shorter waits show just the status; longer ones count the seconds so a slow model visibly is still working.
const PENDING_SECONDS_FROM = 2;

async function converse(
  request: CoachRequest,
  action: CoachAction,
  message: string,
  slug: string,
  tabId: number,
  problem: Problem,
): Promise<void> {
  const code = await sendToTab<CodeResponse>(tabId, { type: 'getCode', slug }).catch(
    (err: unknown): CodeResponse => ({ ok: false, error: err instanceof Error ? err.message : String(err) }),
  );
  const chat = chatFor(problem);
  const userText = buildUserTurn(
    action,
    {
      attempt: state.attempt,
      limitMs: limitMsFor(problem.difficulty, state.settings),
      code: code.ok ? { code: code.code, lang: code.lang } : null,
      codeError: code.ok ? null : code.error,
      solutionButton: t('actSolution'),
    },
    message,
  );

  chat.view.push({ role: 'user', label: t(ACTION_KEYS[action]), text: message });
  if (state.slug === slug) state.chat = chat;
  await setItem(keys.chat(slug), chat);

  if (state.slug === slug) renderChat();
  const bubble = document.createElement('div');
  bubble.className = 'msg assistant';
  const pending = document.createElement('span');
  pending.className = 'thinking';
  bubble.append(pending);
  const startedAt = Date.now();
  let status: PendingStatus = 'thinking';
  const showPending = () => {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    pending.textContent = seconds < PENDING_SECONDS_FROM ? t(status) : t('pendingFor', { status: t(status), seconds });
  };
  showPending();
  const pendingTimer = setInterval(showPending, 1000);
  if (state.slug === slug) {
    ui.chat.append(bubble);
    scrollDown();
  }

  const typewriter = new Typewriter((text) => {
    clearInterval(pendingTimer);
    if (state.slug !== slug) return;
    const follow = nearBottom();
    bubble.innerHTML = renderMarkdown(stablePartial(splitOffer(text, true).text));
    if (follow) scrollDown();
  });
  let outcome: AskOutcome;
  try {
    outcome = await request.run(
      state.settings,
      chat,
      userText,
      (textSoFar) => typewriter.update(textSoFar),
      (usd) => recordSpend(slug, usd),
      (next) => {
        status = next;
        showPending();
      },
    );
  } finally {
    clearInterval(pendingTimer);
  }
  await typewriter.finish();

  switch (outcome.kind) {
    case 'answer': {
      // The turn keeps the mark, so the model sees it already pointed to the button.
      chat.turns.push({ role: 'user', text: userText }, outcome.turn);
      const reply = splitOffer(outcome.turn.text);
      chat.view.push({
        role: 'assistant',
        text: outcome.truncated ? `${reply.text}\n\n${t('truncated')}` : reply.text,
        ...(outcome.note ? { note: outcome.note } : {}),
        ...(reply.offer ? { offer: 'solution' as const } : {}),
      });
      if (isHintLevel(action)) {
        await sendToTab<AckResponse>(tabId, { type: 'hintUsed', slug, level: action }).catch(() => undefined);
      }
      break;
    }
    case 'refusal':
      chat.view.push({ role: 'notice', tone: 'error', text: outcome.message });
      break;
    case 'aborted':
      chat.view.push(
        outcome.partial
          ? { role: 'assistant', text: splitOffer(outcome.partial, true).text, note: t('stoppedMeta') }
          : { role: 'notice', tone: 'info', text: t('stopped') },
      );
      break;
    case 'error':
      chat.view.push({ role: 'notice', tone: 'error', text: outcome.message });
      break;
  }
  await setItem(keys.chat(slug), chat);
  if (state.slug === slug) {
    state.chat = chat;
    const follow = nearBottom();
    renderChat();
    if (follow) scrollDown();
  }
}

// How long a button waits for the confirming click; CSS drains the button over the same time.
const ARM_MS = 4000;
const armTimers = new WeakMap<HTMLButtonElement, ReturnType<typeof setTimeout>>();

function disarm(btn: HTMLButtonElement): void {
  clearTimeout(armTimers.get(btn));
  btn.classList.remove('armed');
  if (btn.dataset.armedText !== undefined) {
    delete btn.dataset.armedText;
    if (btn.dataset.i18n) btn.textContent = t(btn.dataset.i18n as MessageKey);
  }
}

// With `armedText` null the button keeps its content (an icon) and CSS shows the armed state.
function armOnce(btn: HTMLButtonElement, armedText: string | null, onConfirm: () => void): void {
  if (btn.classList.contains('armed')) {
    disarm(btn);
    onConfirm();
    return;
  }
  btn.style.setProperty('--arm-ms', `${ARM_MS}ms`);
  btn.classList.add('armed');
  if (armedText !== null) {
    btn.dataset.armedText = armedText;
    btn.textContent = armedText;
  }
  armTimers.set(
    btn,
    setTimeout(() => {
      disarm(btn);
      renderControls();
    }, ARM_MS),
  );
}

for (const btn of ui.actionButtons) {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action as CoachAction;
    if (action === 'solution') {
      armOnce(btn, t('confirmSolution'), () => void ask('solution'));
      return;
    }
    void ask(action);
  });
}

// Remembered per browser; until the user chooses, the buttons fold away whenever the panel is short.
const ACTIONS_KEY = 'lc-coach.actionsCollapsed';
const shortPanel = matchMedia('(max-height: 639px)');

function savedActionsChoice(): boolean | null {
  try {
    const saved = localStorage.getItem(ACTIONS_KEY);
    return saved === null ? null : saved === '1';
  } catch {
    return null;
  }
}

let actionsChoice = savedActionsChoice();

function setActionsCollapsed(collapsed: boolean): void {
  ui.actions.hidden = collapsed;
  ui.actionsToggle.setAttribute('aria-expanded', String(!collapsed));
}

setActionsCollapsed(actionsChoice ?? shortPanel.matches);
// The frame may report its real height only after the first layout.
shortPanel.addEventListener('change', () => {
  if (actionsChoice === null) setActionsCollapsed(shortPanel.matches);
});
ui.actionsToggle.addEventListener('click', () => {
  actionsChoice = !ui.actions.hidden;
  setActionsCollapsed(actionsChoice);
  try {
    localStorage.setItem(ACTIONS_KEY, actionsChoice ? '1' : '0');
  } catch {
    // Storage may be blocked for this frame; the choice then lasts until the panel reloads.
  }
});

function fitInput(): void {
  ui.input.style.height = 'auto';
  ui.input.style.height = `${Math.min(ui.input.scrollHeight + 2, 160)}px`;
}

ui.input.addEventListener('input', fitInput);

ui.composer.addEventListener('submit', (e) => {
  e.preventDefault();
  void ask('chat');
});

ui.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    ui.composer.requestSubmit();
  }
});

ui.stop.addEventListener('click', () => state.request?.abort());

ui.newChat.addEventListener('click', () => {
  const slug = state.slug;
  if (!slug || state.request) return;
  state.chat = null;
  void removeItem(keys.chat(slug));
  render();
});

ui.pause.addEventListener('click', () => {
  const { tabId, slug, attempt } = state;
  if (tabId === null || !slug || !attempt) return;
  const request: TabRequest = isStarted(attempt) ? { type: 'setPaused', slug, paused: !attempt.paused } : { type: 'startTimer', slug };
  void sendToTab<AckResponse>(tabId, request).catch(() => undefined);
});

ui.reset.addEventListener('click', () => {
  armOnce(ui.reset, null, () => {
    const { tabId, slug } = state;
    if (tabId === null || !slug || state.request) return;
    void (async () => {
      const ack = await sendToTab<AckResponse>(tabId, { type: 'resetAttempt', slug }).catch(
        (err: unknown): AckResponse => ({ ok: false, error: String(err) }),
      );
      if (!ack.ok) {
        flashNotice(t('resetFailed', { error: ack.error ?? t('noTabReply') }));
        renderControls();
        return;
      }
      await Promise.all([removeItem(keys.chat(slug)), removeItem(keys.hotCold(slug))]);
      if (state.slug === slug) state.chat = null;
      await hotCold.reset(slug);
      render();
    })();
  });
});

// ---------- hot-cold ----------

let statementCache: { slug: string; text: string | null } | null = null;

function statementOf(problem: Problem): string | null {
  if (statementCache?.slug !== problem.slug) {
    statementCache = { slug: problem.slug, text: htmlToText(problem.contentHtml) };
  }
  return statementCache.text;
}

const hotCold = new HotCold({
  current() {
    const { slug, problem, attempt, settings, tabId } = state;
    if (!slug || !problem || tabId === null || !aiReady(settings)) return null;
    return { slug, problem, statement: statementOf(problem), attempt, settings };
  },
  async readCode(slug) {
    const tabId = state.tabId;
    if (tabId === null) return null;
    const code = await sendToTab<CodeResponse>(tabId, { type: 'getCode', slug }).catch(() => null);
    return code?.ok ? { code: code.code, lang: code.lang } : null;
  },
  recordSpend,
  markUsed(slug) {
    const tabId = state.tabId;
    if (tabId !== null) void sendToTab<AckResponse>(tabId, { type: 'hotColdUsed', slug }).catch(() => undefined);
  },
  render: renderHotCold,
  holdChecks: () => state.request !== null && state.settings.provider === 'local',
  // A local server keeps only its latest prompt cached, so a check pushes out the coach's; load it again.
  checked() {
    if (state.settings.provider !== 'local') return;
    warmed?.controller.abort();
    warmed = null;
    warmUp();
  },
});

ui.hotcold.addEventListener('click', () => {
  if (openSetup()) return;
  void hotCold.toggle();
});

// ---------- history ----------

// One write at a time, so a chat answer and a hot-cold check finishing together do not lose an increment.
let spendChain: Promise<void> = Promise.resolve();

function recordSpend(slug: string, usd: number | null): void {
  spendChain = spendChain
    .then(async () => {
      const key = keys.spend(slug);
      await setItem(key, addSpend(await getItem<Spend>(key), usd));
    })
    .catch((err: unknown) => console.warn('[lc-coach] could not record spend', err));
}

function spendText(spend: Spend): string {
  const priced = spend.requests - spend.unpriced;
  const parts = priced > 0 ? [formatUsd(spend.usd)] : [];
  if (spend.unpriced > 0) parts.push(t('spendUnpriced', { n: spend.unpriced }));
  return parts.join(' ');
}

async function renderHistory(): Promise<void> {
  const [stored, spend] = await Promise.all([getHistory(), getAllSpend()]);
  const history = stored.slice().reverse();
  const total = Object.values(spend).reduce(
    (sum, s) => ({ usd: sum.usd + s.usd, requests: sum.requests + s.requests, unpriced: sum.unpriced + s.unpriced }),
    { ...NO_SPEND },
  );
  const withLimit = history.filter((h) => h.limitMs !== null);
  const within = withLimit.filter((h) => h.limitMs !== null && h.activeMs <= h.limitMs).length;
  const avgHints = history.length ? history.reduce((s, h) => s + hintTotal(h.hints), 0) / history.length : 0;
  const summary = history.length
    ? t('historySummary', { solved: history.length, within, limited: withLimit.length, avg: avgHints.toFixed(1) })
    : t('historyEmpty');
  ui.historySummary.textContent =
    total.requests > 0 ? `${summary}\n${t('historySpentTotal', { usd: spendText(total) })}` : summary;
  ui.historyList.replaceChildren(
    ...history.map((h) => {
      const item = document.createElement('div');
      item.className = 'list-row history-item';
      const link = document.createElement('a');
      link.href = `https://leetcode.com/problems/${encodeURIComponent(h.slug)}/`;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = h.title;
      const time = document.createElement('span');
      time.className = h.limitMs !== null && h.activeMs > h.limitMs ? 'over' : 'within';
      time.textContent = `${formatClock(h.activeMs)}${h.limitMs !== null ? ` / ${formatClock(h.limitMs)}` : ''}`;
      const details = document.createElement('span');
      details.className = 'details';
      const own = spend[h.slug];
      const spent = own && own.requests > 0 ? ` · ${t('historySpent', { usd: spendText(own) })}` : '';
      const peeked = `${h.hints.solution > 0 ? ` · ${t('historyPeeked')}` : ''}${h.hotCold ? ` · ${t('historyHotCold')}` : ''}${spent}`;
      details.append(
        `${new Date(h.solvedAt).toLocaleDateString(state.settings.uiLang)} · ${h.difficulty ?? '?'} · `,
        time,
        ` · ${t('historyCounts', { hints: hintTotal(h.hints), submits: h.submits })}${peeked}`,
      );
      item.append(link, details);
      return item;
    }),
  );
}

// ---------- settings ----------

function applySettings(next: Settings): void {
  state.settings = next;
  applyLang(next.uiLang);
  render();
  if (state.view === 'history') void renderHistory();
}

function fillSettings(s: Settings): void {
  ui.sUiLang.value = s.uiLang;
  ui.sAnswerLang.value = s.answerLang;
  ui.sProvider.value = s.provider;
  fillKeys(s);
  fillClaudeModels(s.models.anthropic);
  setPicker(pickers.openaiModel, s.models.openai);
  setPicker(pickers.openaiCheck, s.checkModels.openai);
  setPicker(pickers.openrouterModel, s.models.openrouter);
  setPicker(pickers.openrouterCheck, s.checkModels.openrouter);
  setPicker(pickers.localModel, s.models.local);
  ui.sLocalUrl.value = s.localUrl;
  // <wbr> breaks the line after "//" instead of at the hyphen, and copies as nothing.
  const [scheme, id] = extensionOrigin().split('//');
  ui.sLocalOrigin.replaceChildren(`${scheme}//`, document.createElement('wbr'), id ?? '');
  ui.sEffort.value = s.effort;
  ui.sPrompt.value = s.coachPrompt || defaultCoachPrompt(s.provider);
  ui.sEasy.value = String(s.limitsMin.Easy);
  ui.sMedium.value = String(s.limitsMin.Medium);
  ui.sHard.value = String(s.limitsMin.Hard);
  renderAiSection();
}

// A saved key is never put back into the page: the field only shows its last four characters.
function fillKeys(s: Settings): void {
  for (const p of KEY_PROVIDERS) {
    const input = ui.sKeys[p];
    input.value = '';
    input.placeholder = s.keys[p] ? t('keySaved', { last4: s.keys[p].slice(-4) }) : (input.dataset.empty ?? '');
  }
  for (const btn of ui.sKeyRemove) btn.hidden = !s.keys[btn.dataset.provider as KeyProvider];
}

for (const btn of ui.sKeyRemove) {
  btn.addEventListener('click', () => {
    armOnce(btn, t('confirmSolution'), () => {
      const provider = btn.dataset.provider as KeyProvider;
      const next = { ...state.settings, keys: { ...state.settings.keys, [provider]: '' } };
      void saveSettings(next).then(() => {
        applySettings(next);
        fillKeys(next);
        ui.settingsStatus.textContent = t('keyRemoved');
      });
    });
  });
}

ui.sProvider.addEventListener('change', () => {
  renderAiSection();
  // An untouched prompt follows the provider; one the user wrote stays.
  if (isDefaultCoachPrompt(ui.sPrompt.value.trim())) ui.sPrompt.value = defaultCoachPrompt(ui.sProvider.value as Provider);
  if (ui.sProvider.value === 'local') void loadLocalModels();
});
ui.sPromptToggle.addEventListener('click', () => {
  const open = ui.sPromptBox.hidden;
  ui.sPromptBox.hidden = !open;
  ui.sPromptToggle.setAttribute('aria-expanded', String(open));
});
ui.sPromptReset.addEventListener('click', () => {
  ui.sPrompt.value = defaultCoachPrompt(ui.sProvider.value as Provider);
  void saveForm(false);
});

function formSettings(): Settings {
  const prompt = ui.sPrompt.value.trim();
  return mergeSettings({
    uiLang: ui.sUiLang.value as Lang,
    answerLang: ui.sAnswerLang.value as Lang,
    provider: ui.sProvider.value as Provider,
    keys: {
      anthropic: ui.sKeys.anthropic.value.trim() || state.settings.keys.anthropic,
      openai: ui.sKeys.openai.value.trim() || state.settings.keys.openai,
      openrouter: ui.sKeys.openrouter.value.trim() || state.settings.keys.openrouter,
    },
    models: {
      anthropic: ui.sModelAnthropic.value,
      openai: pickerValue(pickers.openaiModel),
      openrouter: pickerValue(pickers.openrouterModel),
      local: pickerValue(pickers.localModel),
    },
    checkModels: { openai: pickerValue(pickers.openaiCheck), openrouter: pickerValue(pickers.openrouterCheck) },
    localUrl: normalizeLocalUrl(ui.sLocalUrl.value) ?? state.settings.localUrl,
    effort: ui.sEffort.value as Effort,
    coachPrompt: isDefaultCoachPrompt(prompt) ? '' : prompt,
    limitsMin: { Easy: Number(ui.sEasy.value), Medium: Number(ui.sMedium.value), Hard: Number(ui.sHard.value) },
  });
}

// Everything saves on its own: keys when the field is left (saving clears it), other fields as they change.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let savedNoteTimer: ReturnType<typeof setTimeout> | null = null;

async function saveForm(refillKeys: boolean): Promise<void> {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = null;
  const next = formSettings();
  const languageChanged = next.uiLang !== state.settings.uiLang;
  await saveSettings(next);
  applySettings(next);
  if (refillKeys || languageChanged) fillKeys(next);
  ui.settingsStatus.textContent = t('saved');
  if (savedNoteTimer !== null) clearTimeout(savedNoteTimer);
  savedNoteTimer = setTimeout(() => {
    if (ui.settingsStatus.textContent === t('saved')) ui.settingsStatus.textContent = t('sAutoSave');
  }, 2000);
}

function isKeyField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.id.startsWith('s-key-');
}

// Saved when the field is left, never half-typed: a broken address would point every request nowhere.
function isLocalUrlField(target: EventTarget | null): boolean {
  return target === ui.sLocalUrl;
}

function isModelField(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.classList.contains('model-input');
}

// The setup card sits inside the Settings form but belongs to its own: what is typed there is saved only by Connect.
function isSetupField(target: EventTarget | null): boolean {
  return (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) && target.form === ui.setupForm;
}

ui.settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  void saveForm(true);
});
ui.settingsForm.addEventListener('change', (e) => {
  if (isSetupField(e.target)) return;
  if (isLocalUrlField(e.target)) {
    void saveLocalUrl();
    return;
  }
  void saveForm(isKeyField(e.target));
});
ui.settingsForm.addEventListener('input', (e) => {
  // Model fields save when a model is chosen, never on a half-typed search.
  if (isSetupField(e.target) || isKeyField(e.target) || isModelField(e.target) || isLocalUrlField(e.target)) return;
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveForm(false), 500);
});

// ---------- model lists ----------

const OPENAI_SUGGESTED = plainOptions(['gpt-6-astra', 'gpt-6.1-sol', 'gpt-6-luna', 'gpt-6.1-terra']);
const OPENROUTER_SUGGESTED = plainOptions([
  'anthropic/claude-opus-5.5',
  'anthropic/claude-sonnet-5.5',
  'anthropic/claude-haiku-5.5',
  '~openai/gpt-sol-latest',
  'openai/gpt-6-luna',
]);

interface PickerEntry {
  id: string;
  // Null for the "use what I typed" entry.
  option: ModelOption | null;
}

interface Picker {
  input: HTMLInputElement;
  list: HTMLUListElement;
  options: ModelOption[];
  // The model in force: what a half-typed search falls back to.
  value: string;
  query: string;
  shown: PickerEntry[];
  active: number;
}

function picker(id: string, options: ModelOption[]): Picker {
  const p: Picker = {
    input: byId<HTMLInputElement>(id),
    list: byId<HTMLUListElement>(`${id}-list`),
    options,
    value: '',
    query: '',
    shown: [],
    active: -1,
  };
  p.input.addEventListener('focus', () => {
    p.input.select();
    openList(p, '');
  });
  // A click on the field (not into a search being typed) selects the old id, so typing replaces it.
  p.input.addEventListener('click', () => {
    if (p.query === '') p.input.select();
    if (p.list.hidden) openList(p, '');
  });
  p.input.addEventListener('input', () => {
    openList(p, p.input.value);
    showPrice(id, p.options.find((o) => o.id === p.input.value.trim()));
  });
  p.input.addEventListener('keydown', (e) => onPickerKey(p, e));
  // Runs before the form's own change listener, so the save sees the settled value.
  p.input.addEventListener('change', () => {
    p.value = pickerValue(p);
    p.input.value = p.value;
    showPrice(id, p.options.find((o) => o.id === p.value));
  });
  p.input.addEventListener('blur', () => closeList(p));
  // mousedown, not click: a click would blur the field and close the list first.
  p.list.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const item = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-index]') : null;
    if (item) choose(p, Number(item.dataset.index));
  });
  p.list.addEventListener('mousemove', (e) => {
    const item = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-index]') : null;
    if (item && Number(item.dataset.index) !== p.active) highlight(p, Number(item.dataset.index), false);
  });
  return p;
}

function openList(p: Picker, query: string): void {
  p.query = query;
  const typed = query.trim();
  const matches = filterModelOptions(p.options, typed);
  p.shown = matches.map((option) => ({ id: option.id, option }));
  if (typed && !/\s/.test(typed) && !matches.some((o) => o.id === typed)) p.shown.push({ id: typed, option: null });
  p.list.replaceChildren(...p.shown.map((entry, i) => pickerItem(p, entry, i)));
  p.list.hidden = p.shown.length === 0;
  p.input.setAttribute('aria-expanded', String(!p.list.hidden));
  const current = p.shown.findIndex((e) => e.id === (typed || p.value));
  highlight(p, current >= 0 ? current : typed && p.shown.length > 0 ? 0 : -1, true);
}

function pickerItem(p: Picker, entry: PickerEntry, index: number): HTMLLIElement {
  const li = document.createElement('li');
  li.id = `${p.input.id}-opt-${index}`;
  li.setAttribute('role', 'option');
  li.dataset.index = String(index);
  li.className = 'model-option';
  const { option } = entry;
  if (option === null) {
    li.classList.add('model-typed');
    li.textContent = t('sModelUseTyped', { id: entry.id });
    return li;
  }
  const name = document.createElement('span');
  name.className = 'model-name';
  name.textContent = option.name;
  li.append(name);
  if (option.input !== null && option.output !== null) {
    const price = document.createElement('span');
    price.className = 'model-price';
    price.textContent = `${formatPerMillion(option.input)} / ${formatPerMillion(option.output)}`;
    li.append(price);
  }
  if (option.name !== option.id) {
    const id = document.createElement('span');
    id.className = 'model-id';
    id.textContent = option.id;
    li.append(id);
  }
  return li;
}

function highlight(p: Picker, index: number, scroll: boolean): void {
  p.active = index;
  for (const li of p.list.children) {
    const on = li.id === `${p.input.id}-opt-${index}`;
    li.classList.toggle('active', on);
    li.setAttribute('aria-selected', String(on));
    if (on && scroll) li.scrollIntoView({ block: 'nearest' });
  }
  if (index >= 0) p.input.setAttribute('aria-activedescendant', `${p.input.id}-opt-${index}`);
  else p.input.removeAttribute('aria-activedescendant');
}

function closeList(p: Picker): void {
  p.query = '';
  p.list.hidden = true;
  p.input.setAttribute('aria-expanded', 'false');
  p.input.removeAttribute('aria-activedescendant');
  p.active = -1;
}

function choose(p: Picker, index: number): void {
  const entry = p.shown[index];
  if (!entry) return;
  p.value = entry.id;
  p.input.value = entry.id;
  closeList(p);
  p.input.dispatchEvent(new Event('change', { bubbles: true }));
}

function onPickerKey(p: Picker, e: KeyboardEvent): void {
  const open = !p.list.hidden;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!open) {
      openList(p, '');
      return;
    }
    const last = p.shown.length - 1;
    const step = e.key === 'ArrowDown' ? 1 : -1;
    highlight(p, p.active < 0 ? (step > 0 ? 0 : last) : Math.min(last, Math.max(0, p.active + step)), true);
  } else if (e.key === 'Enter' && open) {
    e.preventDefault();
    if (p.active >= 0) choose(p, p.active);
    else closeList(p);
  } else if (e.key === 'Escape' && open) {
    e.preventDefault();
    e.stopPropagation();
    p.input.value = p.value;
    closeList(p);
    showPrice(p.input.id, p.options.find((o) => o.id === p.value));
  }
}

const pickers = {
  openaiModel: picker('s-model-openai', OPENAI_SUGGESTED),
  openaiCheck: picker('s-check-openai', OPENAI_SUGGESTED),
  openrouterModel: picker('s-model-openrouter', OPENROUTER_SUGGESTED),
  openrouterCheck: picker('s-check-openrouter', OPENROUTER_SUGGESTED),
  localModel: picker('s-model-local', []),
};

function optionLabel(o: ModelOption): string {
  if (o.input === null || o.output === null) return o.name;
  return `${o.name} · ${formatPerMillion(o.input)} / ${formatPerMillion(o.output)}`;
}

// The list shows "$2 / $10"; this line under it spells out what the numbers mean for the chosen model.
function showPrice(selectId: string, option: ModelOption | undefined): void {
  const line = byId(`${selectId}-price`);
  const priced = option !== undefined && option.input !== null && option.output !== null;
  line.hidden = !priced;
  line.textContent = priced
    ? t('priceLine', { input: formatPerMillion(option.input ?? 0), output: formatPerMillion(option.output ?? 0) })
    : '';
}

function claudeOption(id: string): ModelOption {
  const name = CLAUDE_MODEL_NAMES.find((m) => m.id === id)?.name ?? id;
  const price = claudePrice(id);
  return { id, name, input: price?.input ?? null, output: price?.output ?? null };
}

// A listed id or an id that matches nothing is taken as typed; a half-typed search like "son" keeps the old model.
function pickerValue(p: Picker): string {
  const typed = p.input.value.trim();
  if (!typed || typed === p.value) return p.value;
  if (p.options.some((o) => o.id === typed)) return typed;
  return filterModelOptions(p.options, typed).length === 0 && !/\s/.test(typed) ? typed : p.value;
}

function setPicker(p: Picker, value: string, options?: ModelOption[]): void {
  if (options) p.options = options;
  // Never overwrite what the user is typing; just refresh the open list.
  if (document.activeElement === p.input) {
    if (!p.list.hidden) openList(p, p.query);
    return;
  }
  p.value = value;
  p.input.value = value;
  showPrice(p.input.id, p.options.find((o) => o.id === value));
}

function fillClaudeModels(value: string): void {
  ui.sModelAnthropic.replaceChildren(...CLAUDE_MODEL_NAMES.map(({ id }) => new Option(optionLabel(claudeOption(id)), id)));
  ui.sModelAnthropic.value = value;
  showPrice('s-model-anthropic', claudeOption(ui.sModelAnthropic.value));
}

ui.sModelAnthropic.addEventListener('change', () => showPrice('s-model-anthropic', claudeOption(ui.sModelAnthropic.value)));

// Labels carry translated price text, so they are rebuilt when the language changes.
let labelsLang: Lang | null = null;

function refreshModelLabels(lang: Lang): void {
  if (lang === labelsLang) return;
  labelsLang = lang;
  fillClaudeModels(ui.sModelAnthropic.value || state.settings.models.anthropic);
  for (const p of Object.values(pickers)) setPicker(p, pickerValue(p));
}

const loadedLists = new Set<'openai' | 'openrouter'>();

// A failed fetch keeps the built-in suggestions.
function loadModelLists(): void {
  const signal = AbortSignal.timeout(15_000);
  if (!loadedLists.has('openrouter')) {
    loadedLists.add('openrouter');
    openRouterCatalog().then(
      (options) => {
        if (options.length === 0) return;
        setPicker(pickers.openrouterModel, pickerValue(pickers.openrouterModel), options);
        setPicker(pickers.openrouterCheck, pickerValue(pickers.openrouterCheck), options);
      },
      () => loadedLists.delete('openrouter'),
    );
  }
  const key = state.settings.keys.openai;
  if (key && !loadedLists.has('openai')) {
    loadedLists.add('openai');
    fetchOpenAIModelIds(key, signal).then(
      (ids) => {
        if (ids.length === 0) return;
        const options = plainOptions(ids);
        setPicker(pickers.openaiModel, pickerValue(pickers.openaiModel), options);
        setPicker(pickers.openaiCheck, pickerValue(pickers.openaiCheck), options);
      },
      () => loadedLists.delete('openai'),
    );
  }
}

async function saveLocalUrl(): Promise<void> {
  const url = normalizeLocalUrl(ui.sLocalUrl.value);
  if (url === null) {
    ui.sLocalUrl.value = state.settings.localUrl;
    ui.settingsStatus.textContent = t('sLocalUrlInvalid');
    return;
  }
  ui.sLocalUrl.value = url;
  if (url === state.settings.localUrl) return;
  await saveForm(false);
  void loadLocalModels();
}

// The list is read every time: models come and go as they are downloaded or removed.
let localListJob = 0;

async function loadLocalModels(): Promise<void> {
  const job = ++localListJob;
  const url = state.settings.localUrl;
  ui.sLocalStatus.textContent = '';
  let ids: string[];
  try {
    ids = await fetchLocalModelIds(url, AbortSignal.timeout(10_000));
  } catch (err) {
    const message =
      err instanceof TypeError
        ? await describeUnreachable(t, url)
        : t('errProvider', { provider: new URL(url).host, message: err instanceof Error ? err.message : String(err) });
    if (job === localListJob) ui.sLocalStatus.textContent = message;
    return;
  }
  if (job !== localListJob) return;
  setPicker(pickers.localModel, pickerValue(pickers.localModel), plainOptions(ids));
  ui.sLocalStatus.textContent = ids.length > 0 ? t('sLocalModels', { n: ids.length }) : t('sLocalNoModels');
  // The first installed model is a working default; nothing else would let the coach answer.
  if (!state.settings.models.local && ids[0] && document.activeElement !== pickers.localModel.input) {
    setPicker(pickers.localModel, ids[0]);
    await saveForm(false);
  }
}

// ---------- first run: turning the AI on ----------

// One fetch of the public OpenRouter catalogue serves both the setup card and the Settings pickers.
let catalog: Promise<ModelOption[]> | null = null;

function openRouterCatalog(): Promise<ModelOption[]> {
  if (!catalog) {
    const job = fetchOpenRouterOptions(AbortSignal.timeout(15_000));
    catalog = job;
    job.then(
      (options) => {
        if (options.length === 0 && catalog === job) catalog = null;
      },
      () => {
        if (catalog === job) catalog = null;
      },
    );
  }
  return catalog;
}

const setup = {
  // Null until the catalogue arrives; the popular paid models when it cannot be loaded.
  options: null as ModelOption[] | null,
  failed: false,
  loading: false,
  // The user's pick in the OpenRouter list, kept when the list is rebuilt.
  chosen: '',
  // The Claude model picked on the card; empty means the one in Settings.
  claude: '',
  busy: false,
  // Which provider and language the card was last drawn for.
  drawnFor: '',
};

const PROVIDER_NAMES: Record<KeyProvider, string> = { anthropic: 'Anthropic', openai: 'OpenAI', openrouter: 'OpenRouter' };
const KEY_PLACEHOLDERS: Record<KeyProvider, string> = { anthropic: 'sk-ant-…', openai: 'sk-…', openrouter: 'sk-or-v1-…' };
// Where a key is made, as the error for a rejected key names it.
const KEY_PAGES: Record<KeyProvider, string> = {
  anthropic: 'console.anthropic.com/settings/keys',
  openai: 'platform.openai.com/api-keys',
  openrouter: 'openrouter.ai/keys',
};
const SETUP_STEPS: Record<KeyProvider, MessageKey[]> = {
  openrouter: ['setupOrStep1', 'setupOrStep2', 'setupStepPaste'],
  anthropic: ['setupAnStep1', 'setupAnStep2', 'setupStepPaste'],
  openai: ['setupOaStep1', 'setupOaStep2', 'setupOaStep3'],
};
const KEY_CHECKS: Record<KeyProvider, (key: string, signal: AbortSignal) => Promise<boolean>> = {
  anthropic: anthropicKeyAccepted,
  openai: openAIKeyAccepted,
  openrouter: openRouterKeyAccepted,
};

const RICH_LINKS: Record<string, { href: string; text: string }> = {
  openrouter: { href: 'https://openrouter.ai', text: 'openrouter.ai' },
  keys: { href: 'https://openrouter.ai/keys', text: 'openrouter.ai/keys ↗' },
  limits: { href: 'https://openrouter.ai/docs/api_reference/limits', text: 'openrouter.ai/docs ↗' },
  anthropicKeys: { href: 'https://console.anthropic.com/settings/keys', text: 'console.anthropic.com/settings/keys ↗' },
  openaiKeys: { href: 'https://platform.openai.com/api-keys', text: 'platform.openai.com/api-keys ↗' },
};

// A translated line with {name} placeholders that become links.
function fillRich(el: HTMLElement, text: string): void {
  el.replaceChildren(
    ...text.split(/\{(\w+)\}/).map((part, i) => {
      const link = i % 2 === 1 ? RICH_LINKS[part] : undefined;
      if (!link) return i % 2 === 1 ? `{${part}}` : part;
      const a = document.createElement('a');
      a.href = link.href;
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.textContent = link.text;
      return a;
    }),
  );
}

// Without a model the Problem tab sits under a Veil with one button to Settings, where the AI section leads.
function renderSetup(): void {
  const ready = aiReady(state.settings);
  ui.aiGate.hidden = ready;
  for (const el of ui.viewCoach.children) {
    if (el !== ui.aiGate) (el as HTMLElement).inert = !ready;
  }
  renderAiSection();
}

function setupProvider(): Provider {
  return ui.sProvider.value as Provider;
}

// One AI section: until the provider in the list can answer, a card connects it (a local server has its own fields);
// after that, the provider's fields and the rest of the AI settings.
function renderAiSection(): void {
  const provider = setupProvider();
  const ready = aiReady({ ...state.settings, provider });
  const card = !ready && provider !== 'local';
  ui.setupLead.hidden = ready;
  ui.setup.hidden = !card;
  for (const el of ui.providerFields) el.hidden = card || el.dataset.provider !== provider;
  ui.aiMore.hidden = !ready;
  if (!card) return;
  drawSetupCard(provider);
  if (provider === 'openrouter' && state.view === 'settings') loadSetupModels();
}

function drawSetupCard(provider: KeyProvider): void {
  const drawnFor = `${provider}:${state.settings.uiLang}`;
  if (setup.drawnFor === drawnFor) return;
  if (!setup.drawnFor.startsWith(`${provider}:`)) showSetupStatus('', true);
  setup.drawnFor = drawnFor;
  ui.setupSteps.replaceChildren(
    ...SETUP_STEPS[provider].map((key) => {
      const li = document.createElement('li');
      fillRich(li, t(key));
      return li;
    }),
  );
  ui.setupKey.placeholder = KEY_PLACEHOLDERS[provider];
  ui.setupKey.setAttribute('aria-label', t('sKey', { provider: PROVIDER_NAMES[provider] }));
  // OpenAI lists models only for a key, so its card has no model to pick and Connect stands by the key.
  const withModel = provider !== 'openai';
  ui.setupModelRow.hidden = !withModel;
  (withModel ? ui.setupModelRow : ui.setupKeyRow).append(ui.setupConnect);
  renderSetupModels();
}

function loadSetupModels(): void {
  if (setup.options !== null || setup.loading) return;
  setup.loading = true;
  openRouterCatalog()
    .then(
      (options) => {
        setup.failed = options.length === 0;
        setup.options = setup.failed ? OPENROUTER_SUGGESTED : options;
      },
      () => {
        setup.failed = true;
        setup.options = OPENROUTER_SUGGESTED;
      },
    )
    .finally(() => {
      setup.loading = false;
      renderSetupModels();
    });
}

// OpenRouter: the catalogue as it prices it, cheapest first, with nothing chosen, since the model is the user's call.
// Anthropic: the three Claude models with their prices.
function renderSetupModels(): void {
  const select = ui.setupModel;
  const provider = setupProvider();
  if (provider === 'anthropic') {
    select.disabled = false;
    select.replaceChildren(...CLAUDE_MODEL_NAMES.map(({ id }) => new Option(optionLabel(claudeOption(id)), id)));
    select.value = setup.claude || state.settings.models.anthropic;
    renderSetupNote();
    return;
  }
  if (provider !== 'openrouter') {
    renderSetupNote();
    return;
  }
  const options = setup.options;
  if (options === null) {
    select.replaceChildren(new Option(t('setupModelsLoading'), ''));
    select.disabled = true;
    renderSetupNote();
    return;
  }
  select.disabled = false;
  const placeholder = new Option(t('setupPickModel'), '');
  placeholder.disabled = true;
  select.replaceChildren(placeholder, ...options.map((o) => new Option(optionLabel(o), o.id)));
  if (!options.some((o) => o.id === setup.chosen)) setup.chosen = '';
  select.value = setup.chosen;
  renderSetupNote();
}

// Only facts: the price of the pick, the free OpenRouter models whose limits are OpenRouter's to state,
// or why the OpenAI card has no model list.
function renderSetupNote(): void {
  const provider = setupProvider();
  const parts: string[] = [];
  let hint = '';
  if (provider === 'openrouter') {
    const option = setup.options?.find((o) => o.id === setup.chosen);
    if (setup.failed) parts.push(t('setupModelsFailed'));
    if (option && !isFreeOption(option)) {
      parts.push(
        option.input !== null && option.output !== null
          ? t('setupPaidNote', { input: formatPerMillion(option.input), output: formatPerMillion(option.output) })
          : t('setupCreditsNote'),
      );
    }
    hint = t('setupFreeHint');
  } else if (provider === 'anthropic') {
    const option = claudeOption(ui.setupModel.value);
    if (option.input !== null && option.output !== null) {
      parts.push(t('priceLine', { input: formatPerMillion(option.input), output: formatPerMillion(option.output) }));
    }
  } else if (provider === 'openai') {
    hint = t('setupOaModelLater');
  }
  ui.setupNote.textContent = parts.join(' ');
  ui.setupNote.hidden = parts.length === 0;
  fillRich(ui.setupHint, hint);
  ui.setupHint.hidden = hint === '';
}

// A Notice under the form: plain while the key is checked, the error variant when something is missing or wrong.
function showSetupStatus(text: string, ok: boolean): void {
  ui.setupStatus.textContent = text;
  ui.setupStatus.hidden = text === '';
  ui.setupStatus.classList.toggle('error', !ok);
}

ui.setupModel.addEventListener('change', () => {
  if (setupProvider() === 'anthropic') setup.claude = ui.setupModel.value;
  else setup.chosen = ui.setupModel.value;
  renderSetupNote();
});

function connected(provider: KeyProvider, key: string, model: string): Settings {
  if (provider === 'anthropic') return connectAnthropic(state.settings, key, model as CoachModel);
  if (provider === 'openai') return connectOpenAI(state.settings, key);
  const option = setup.options?.find((o) => o.id === model);
  return connectOpenRouter(state.settings, key, model, option !== undefined && isFreeOption(option));
}

async function connect(): Promise<void> {
  const provider = setupProvider();
  if (setup.busy || provider === 'local') return;
  const key = ui.setupKey.value.trim();
  const model = provider === 'openai' ? '' : ui.setupModel.value;
  if (!key) {
    showSetupStatus(t('setupNeedKey', { provider: PROVIDER_NAMES[provider] }), false);
    ui.setupKey.focus();
    return;
  }
  if (provider !== 'openai' && !model) {
    showSetupStatus(t('setupNeedModel'), false);
    ui.setupModel.focus();
    return;
  }
  setup.busy = true;
  ui.setupConnect.disabled = true;
  showSetupStatus(t('setupChecking'), true);
  try {
    if (!(await KEY_CHECKS[provider](key, AbortSignal.timeout(10_000)))) {
      showSetupStatus(
        provider === 'openrouter' ? t('setupBadKey') : t('setupBadKeyAt', { provider: PROVIDER_NAMES[provider], url: KEY_PAGES[provider] }),
        false,
      );
      return;
    }
    const next = connected(provider, key, model);
    await saveSettings(next);
    ui.setupKey.value = '';
    showSetupStatus('', true);
    applySettings(next);
    // The Settings form saves whole; refilled, it will not put the old provider back on its next save.
    fillSettings(next);
    // A new OpenAI key can read the account's own model list.
    if (provider === 'openai') {
      loadedLists.delete('openai');
      loadModelLists();
    }
  } finally {
    setup.busy = false;
    ui.setupConnect.disabled = false;
  }
}

ui.setupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  void connect();
});

ui.aiGateBtn.addEventListener('click', () => openSetup());

// ---------- views & events ----------

function showView(view: ViewName): void {
  state.view = view;
  for (const btn of ui.tabButtons) btn.classList.toggle('active', btn.dataset.view === view);
  byId('view-coach').hidden = view !== 'coach';
  byId('view-patterns').hidden = view !== 'patterns';
  byId('view-history').hidden = view !== 'history';
  byId('view-settings').hidden = view !== 'settings';
  byId('view-help').hidden = view !== 'help';
  if (view === 'patterns') patternsView.show();
  else patternsView.hide();
  if (view === 'history') void renderHistory();
  if (view === 'coach') reviewPrompt.check();
  if (view === 'settings') {
    ui.settingsStatus.textContent = t('sAutoSave');
    renderAiSection();
    loadModelLists();
    if (state.settings.provider === 'local') void loadLocalModels();
  }
}

for (const btn of ui.tabButtons) {
  btn.addEventListener('click', () => showView(btn.dataset.view as ViewName));
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  const theme = changes[keys.theme];
  if (theme) applyTheme(theme.newValue);
  if (changes[keys.settings] || changes[keys.apiKeys]) {
    void getSettings().then(applySettings);
  }
  if (state.slug) {
    const attempt = changes[keys.attempt(state.slug)];
    if (attempt) {
      state.attempt = (attempt.newValue as Attempt | undefined) ?? null;
      renderAttempt();
      renderControls();
      hotCold.render();
      reviewPrompt.check();
    }
    const problem = changes[keys.problem(state.slug)];
    if (problem) {
      state.problem = (problem.newValue as Problem | undefined) ?? null;
      renderProblem();
      renderAttempt();
    }
  }
  if (changes[keys.history]) reviewPrompt.historyChanged();
  const spendChanged = Object.keys(changes).some((k) => k.startsWith('spend:'));
  if ((changes[keys.history] || spendChanged) && state.view === 'history') void renderHistory();
});

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (tabId === boundTabId && (info.url !== undefined || info.status === 'complete')) void refreshTarget();
});
chrome.runtime.onMessage.addListener((msg: RuntimeMessage, sender) => {
  if (msg?.type === 'slugChanged' && sender.tab?.id === boundTabId) void refreshTarget();
});

void (async () => {
  applyTheme((await getItem<string>(keys.theme)) ?? new URLSearchParams(location.search).get('theme'));
  await migrateKeys().catch(() => undefined);
  applySettings(await getSettings());
  fillSettings(state.settings);
  // Patterns work without a model, so a first run opens there instead of on a coach that cannot answer.
  if (!aiReady(state.settings)) showView('patterns');
  await refreshTarget();
})();
