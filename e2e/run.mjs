import puppeteer from 'puppeteer';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Drives the built extension on the live leetcode.com in Chrome for Testing. Sends nothing to any model.
// Usage: npm run build && npm run e2e   (HEADFUL=1 shows the window; LeetCode's bot check often blocks headless runs)
// Exit codes: 0 all checks passed, 1 a check failed or the run crashed, 2 LeetCode's bot check blocked the run.
// E2E_REPORT=file.json writes the outcome as JSON; E2E_ARTIFACTS=dir saves a page screenshot for each failed check.
const DIST = resolve(process.argv[2] ?? 'dist');
const HEADLESS = process.env.HEADFUL ? false : true;
const ARTIFACTS = process.env.E2E_ARTIFACTS ? resolve(process.env.E2E_ARTIFACTS) : null;
if (ARTIFACTS) mkdirSync(ARTIFACTS, { recursive: true });
const results = [];
const shots = [];
let shotPage = null;
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
  if (!ok && ARTIFACTS && shotPage) {
    const file = `fail-${String(results.length).padStart(2, '0')}.png`;
    results.at(-1).screenshot = file;
    shots.push(shotPage.screenshot({ path: join(ARTIFACTS, file) }).catch(() => {}));
  }
};
const finish = (status, extra = {}) => {
  const failed = results.filter((r) => !r.ok);
  if (process.env.E2E_REPORT) {
    const report = { status, passed: results.length - failed.length, total: results.length, results, at: new Date().toISOString(), ...extra };
    writeFileSync(process.env.E2E_REPORT, JSON.stringify(report, null, 2));
  }
  process.exit(status === 'pass' ? 0 : status === 'blocked' ? 2 : 1);
};
process.on('uncaughtException', (e) => {
  console.error(e);
  finish('crashed', { error: String(e?.stack ?? e).slice(0, 2000) });
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = mkdtempSync(join(process.env.E2E_TMP ?? tmpdir(), 'lc-coach-profile-'));
const browser = await puppeteer.launch({
  headless: HEADLESS,
  userDataDir: profile,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [
    `--disable-extensions-except=${DIST}`,
    `--load-extension=${DIST}`,
    '--window-size=1500,950',
    '--lang=en-US',
    // The setup card checks a key against its provider; unreachable here, the fake key goes through as if offline.
    '--host-resolver-rules=MAP api.anthropic.com 0.0.0.0, MAP api.openai.com 0.0.0.0',
    // The nightly run happens with the display asleep; keep Chrome from throttling a window nobody sees.
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
  defaultViewport: { width: 1500, height: 950 },
});

const consoleProblems = [];
const requests = [];

// Extension id from the service worker.
const swTarget = await browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().endsWith('/background.js'), { timeout: 15000 });
const extId = new URL(swTarget.url()).host;
check('service worker started', Boolean(extId), extId);
const sw = await swTarget.worker();
sw.on('console', (m) => (m.type() === 'error' || m.type() === 'warn') && consoleProblems.push(`sw ${m.type()}: ${m.text()}`));

const page = await browser.newPage();
shotPage = page;
page.on('console', (m) => {
  const text = m.text();
  // The probe below is expected to be refused by Chrome; that refusal is the point of the check.
  if (/Denying load of chrome-extension:.*sidepanel\.html\?tab=1\./.test(text)) return;
  if ((m.type() === 'error' || m.type() === 'warn') && /lc-coach|chrome-extension|Coach/i.test(text + (m.location()?.url ?? ''))) {
    consoleProblems.push(`page ${m.type()}: ${text} @ ${m.location()?.url ?? ''}`);
  }
});
page.on('pageerror', (e) => /chrome-extension/.test(e.stack ?? '') && consoleProblems.push(`pageerror: ${e.message}`));
page.on('request', (r) => requests.push(r.url()));

await page.goto('https://leetcode.com/problems/two-sum/', { waitUntil: 'domcontentloaded', timeout: 60000 });
// Cloudflare's bot check ("Just a moment...") sometimes clears by itself; give it a while, then report a block, not a breakage.
const BOT_CHECK = /just a moment|attention required|un instant|einen moment/i;
for (let i = 0; i < 20 && BOT_CHECK.test(await page.title().catch(() => '')); i++) await sleep(1000);
if (BOT_CHECK.test(await page.title().catch(() => ''))) {
  console.log('BLOCKED  LeetCode answered with its bot check; nothing was tested');
  if (ARTIFACTS) await page.screenshot({ path: join(ARTIFACTS, 'blocked.png') }).catch(() => {});
  await browser.close();
  finish('blocked');
}
const title = await page.title();
check('LeetCode problem page loads', /Two Sum/i.test(title), title);

// Drawer host and narrowed page.
await page.waitForSelector('lc-coach-drawer', { timeout: 20000 }).catch(() => null);
const drawerInfo = await page.evaluate(() => ({
  host: Boolean(document.querySelector('lc-coach-drawer')),
  width: document.documentElement.style.getPropertyValue('width'),
  priority: document.documentElement.style.getPropertyPriority('width'),
  pageSeesChromeStorage: typeof window.chrome?.storage,
}));
check('drawer host injected', drawerInfo.host);
check('page narrowed with !important width', /calc\(100% - \d+px\)/.test(drawerInfo.width) && drawerInfo.priority === 'important', drawerInfo.width);
check('page (main world) has no chrome.storage', drawerInfo.pageSeesChromeStorage === 'undefined', drawerInfo.pageSeesChromeStorage);

// The panel iframe: dynamic URL and loaded content.
let panel = null;
for (let i = 0; i < 40 && !panel; i++) {
  panel = page.frames().find((f) => f.url().includes('sidepanel.html'));
  if (!panel) await sleep(500);
}
check('panel iframe present', Boolean(panel), panel?.url() ?? '');
if (panel) {
  const host = new URL(panel.url()).host;
  check('panel iframe loads from the extension', host === extId, host);
  await panel.waitForFunction(() => document.getElementById('p-title')?.textContent?.includes('Two Sum'), { timeout: 30000 }).catch(() => null);
  const ui = await panel.evaluate(() => ({
    title: document.getElementById('p-title')?.textContent,
    timer: document.getElementById('timer')?.textContent,
    stats: document.getElementById('stats')?.textContent,
    lang: document.documentElement.lang,
    chips: [...document.querySelectorAll('[data-action]')].filter((b) => !b.hidden).map((b) => `${b.textContent}|${b.title.slice(0, 20)}`),
    pauseDisabled: document.getElementById('btn-pause')?.disabled,
    pauseTitle: document.getElementById('btn-pause')?.title,
  }));
  check('panel shows the problem', ui.title?.includes('Two Sum'), ui.title);
  check('timer waits for the first edit', ui.timer === '00:00' && /starts with your first edit/.test(ui.stats ?? ''), `${ui.timer} | ${ui.stats}`);
  check('start button is offered before the first edit', ui.pauseDisabled === false && ui.pauseTitle === 'Start the timer now', ui.pauseTitle);
  check('chips have labels and tooltips', ui.chips.length >= 7 && ui.chips.every((c) => /\|.{5,}/.test(c)), ui.chips.join(' ; '));
  check('interface language follows the browser', ui.lang === 'en', ui.lang);
  const folded = await panel.evaluate(async () => {
    const toggle = document.getElementById('btn-actions');
    const actions = document.getElementById('actions');
    const before = actions.hidden;
    toggle.click();
    const after = actions.hidden;
    toggle.click();
    return { before, after, restored: actions.hidden, expanded: toggle.getAttribute('aria-expanded') };
  });
  check('action buttons fold and unfold', folded.before === false && folded.after === true && folded.restored === false && folded.expanded === 'true', JSON.stringify(folded));
}

// Content script world: storage must be closed, the proxy must refuse keys.
const cdp = await page.createCDPSession();
const contexts = [];
cdp.on('Runtime.executionContextCreated', (e) => contexts.push(e.context));
await cdp.send('Runtime.enable');
await sleep(500);
const isolated = contexts.find((c) => c.origin === `chrome-extension://${extId}` || c.name === 'AI Coach for LeetCode');
check('found the content script world', Boolean(isolated), isolated ? `${isolated.name} ${isolated.origin}` : contexts.map((c) => c.name).join(','));

async function inContentWorld(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, contextId: isolated.id, awaitPromise: true, returnByValue: true });
  return r.exceptionDetails ? { thrown: r.exceptionDetails.exception?.description ?? r.exceptionDetails.text } : r.result.value;
}

// Connect a fake key through the setup card in Settings.
if (panel) {
  await panel.evaluate(() => document.querySelector('[data-view="settings"]').click());
  await panel.waitForSelector('#s-provider');
  const firstRun = await panel.evaluate(() => ({
    provider: document.getElementById('s-provider').value,
    card: !document.getElementById('ai-setup').hidden,
    fields: [...document.querySelectorAll('.provider-fields')].filter((el) => !el.hidden).length,
  }));
  check('a first run opens the AI section on the OpenRouter setup card, with no second set of fields', firstRun.provider === 'openrouter' && firstRun.card && firstRun.fields === 0, JSON.stringify(firstRun));
  await panel.select('#s-provider', 'anthropic');
  await sleep(500);
  await panel.type('#setup-key', 'sk-ant-e2e-fake-key-0000WXYZ');
  await panel.click('#setup-connect');
  await panel.waitForFunction(() => document.getElementById('ai-setup').hidden, { timeout: 15000 }).catch(() => null);
  await sleep(500);
  const connected = await panel.evaluate(() => ({
    card: !document.getElementById('ai-setup').hidden,
    fields: !document.querySelector('.provider-fields[data-provider="anthropic"]').hidden,
    more: !document.getElementById('ai-more').hidden,
  }));
  check('Connect swaps the setup card for the provider fields and the rest of the AI settings', !connected.card && connected.fields && connected.more, JSON.stringify(connected));
  const form = await panel.evaluate(() => ({
    value: document.getElementById('s-key-anthropic').value,
    placeholder: document.getElementById('s-key-anthropic').placeholder,
    removeVisible: !document.querySelector('.key-remove[data-provider="anthropic"]').hidden,
    status: document.getElementById('settings-status').textContent,
  }));
  check('saved key is not put back into the field', form.value === '' && /WXYZ/.test(form.placeholder) && !/e2e-fake/.test(form.placeholder), form.placeholder);
  check('remove button appears for a saved key', form.removeVisible);
}
const stored = await sw.evaluate(async () => chrome.storage.local.get(null));
check('key stored apart from settings', stored.apiKeys?.anthropic === 'sk-ant-e2e-fake-key-0000WXYZ' && !JSON.stringify(stored.settings ?? {}).includes('sk-ant'), JSON.stringify(Object.keys(stored)));

if (isolated) {
  const direct = await inContentWorld(`chrome.storage.local.get('apiKeys').then(v => ({ value: JSON.stringify(v) }), e => ({ error: String(e) }))`);
  check('content script cannot open chrome.storage', !(direct?.value ?? '').includes('sk-ant'), JSON.stringify(direct).slice(0, 160));
  const viaProxy = await inContentWorld(`chrome.runtime.sendMessage({ type: 'store', op: 'get', key: 'apiKeys' })`);
  check('worker refuses the keys to the page', viaProxy?.ok === false && /not readable/.test(viaProxy.error ?? ''), JSON.stringify(viaProxy));
  const pubSettings = await inContentWorld(`chrome.runtime.sendMessage({ type: 'store', op: 'settings' }).then(r => JSON.stringify(r))`);
  check('settings given to the page carry no keys', typeof pubSettings === 'string' && !pubSettings.includes('sk-ant') && pubSettings.includes('"ok":true'), pubSettings.slice(0, 120));
  const writeSettings = await inContentWorld(`chrome.runtime.sendMessage({ type: 'store', op: 'set', key: 'apiKeys', value: {} })`);
  check('page cannot overwrite the keys', writeSettings?.ok === false, JSON.stringify(writeSettings));
}

// Timer starts after the settle window once the code really changes.
if (panel) {
  await panel.evaluate(() => document.querySelector('[data-view="coach"]').click());
  await sleep(11000);
  // LeetCode shows a fresh profile a cookie consent dialog (Google Funding Choices) over the editor; it would eat the click.
  const consent = await page.waitForSelector('.fc-consent-root .fc-cta-do-not-consent', { visible: true, timeout: 5000 }).catch(() => null);
  if (consent) {
    await consent.click();
    await page.waitForSelector('.fc-consent-root', { hidden: true, timeout: 5000 }).catch(() => null);
  }
  // The solution editor, found the way the extension finds it (src/page/main-world.ts readCode), not a testcase input:
  // the test clicks that editor's own node and reads that editor's model.
  const marked = await page.evaluate(() => {
    const solutionEditor = (window.monaco?.editor?.getEditors?.() ?? []).find((e) => e.getModel() && e.getModel().getLanguageId() !== 'plaintext');
    solutionEditor?.getDomNode()?.setAttribute('data-e2e-solution', '');
    return Boolean(solutionEditor);
  });
  const editor = marked ? await page.$('[data-e2e-solution] .view-lines') : null;
  if (editor) {
    const solution = () =>
      page.evaluate(() => {
        const model = (window.monaco?.editor?.getEditors?.() ?? []).find((e) => e.getDomNode()?.hasAttribute('data-e2e-solution'))?.getModel();
        return model ? { uri: String(model.uri), code: model.getValue() } : null;
      });
    const marker = `e2e-${Date.now().toString(36)}`;
    const before = await solution();
    await editor.click();
    await page.keyboard.press('End');
    await page.keyboard.type(`  # ${marker}`);
    const edited = await solution();
    const typed = Boolean(before && edited && edited.uri === before.uri && edited.code !== before.code && edited.code.includes(marker));
    check('the test edit reaches the solution editor', typed, `${consent ? 'consent dialog dismissed' : 'no consent dialog'}; ${before?.uri} ${before?.code.length} -> ${edited?.uri} ${edited?.code.length}`);
    await sleep(3500);
    const after = await panel.evaluate(() => ({ timer: document.getElementById('timer')?.textContent, stats: document.getElementById('stats')?.textContent, pauseDisabled: document.getElementById('btn-pause')?.disabled }));
    check('timer starts after the first real edit', after.timer !== '00:00' && !/starts with/.test(after.stats ?? ''), `${after.timer} | ${after.stats}`);
    check('pause enabled once started', after.pauseDisabled === false);
    await panel.evaluate(() => document.getElementById('btn-pause').click());
    await sleep(2500);
    const p1 = await panel.evaluate(() => document.getElementById('timer')?.textContent);
    await sleep(2500);
    const p2 = await panel.evaluate(() => document.getElementById('timer')?.textContent);
    check('pause stops the timer', p1 === p2, `${p1} -> ${p2}`);
    await panel.evaluate(() => document.getElementById('btn-pause').click());
    await panel.evaluate(() => document.getElementById('btn-reset').click());
    await panel.evaluate(() => document.getElementById('btn-reset').click());
    await sleep(1500);
    const reset = await panel.evaluate(() => ({ timer: document.getElementById('timer')?.textContent, stats: document.getElementById('stats')?.textContent }));
    check('reset (double click) returns the timer to waiting', reset.timer === '00:00' && /starts with/.test(reset.stats ?? ''), `${reset.timer} | ${reset.stats}`);
    await panel.evaluate(() => document.getElementById('btn-pause').click());
    await sleep(2500);
    const manual = await panel.evaluate(() => ({ timer: document.getElementById('timer')?.textContent, stats: document.getElementById('stats')?.textContent, title: document.getElementById('btn-pause')?.title }));
    check('the start button runs the timer without any edit', manual.timer !== '00:00' && !/starts with/.test(manual.stats ?? '') && manual.title === 'Pause', `${manual.timer} | ${manual.stats} | ${manual.title}`);
  } else {
    check('monaco editor found', false);
  }
}

// Interface language switch.
if (panel) {
  await panel.evaluate(() => document.querySelector('[data-view="settings"]').click());
  await panel.select('#s-ui-lang', 'ru');
  await sleep(800);
  const ru = await panel.evaluate(() => ({ tab: document.querySelector('[data-view="coach"]').textContent.trim(), status: document.getElementById('settings-status').textContent }));
  check('interface switches to Russian', ru.tab === 'Задача' && ru.status === 'Сохранено.', JSON.stringify(ru));
  const claudePrice = await panel.evaluate(() => ({
    label: document.querySelector('#s-model-anthropic option[value="claude-sonnet-5-5"]')?.textContent,
    line: document.getElementById('s-model-anthropic-price')?.textContent,
  }));
  check(
    'Claude price is spelled out per 1M tokens, in the interface language',
    claudePrice.label === 'Claude Sonnet 5.5 · $2 / $10' && claudePrice.line === 'Цена: $2 за 1M входных токенов и $10 за 1M выходных.',
    JSON.stringify(claudePrice),
  );

  const savedModel = async () => sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings?.models?.openrouter);
  // OpenRouter shows its model fields once it has a key.
  await sw.evaluate(async () => {
    const { apiKeys } = await chrome.storage.local.get('apiKeys');
    await chrome.storage.local.set({ apiKeys: { ...apiKeys, openrouter: 'sk-or-e2e-fake-key-0000OR00' } });
  });
  await sleep(500);
  const field = '#s-model-openrouter';
  await panel.select('#s-provider', 'local');
  await sleep(300);
  const localPrompt = await panel.evaluate(() => document.getElementById('s-prompt').value);
  await panel.select('#s-provider', 'openrouter');
  await sleep(500);
  const cloudPrompt = await panel.evaluate(() => document.getElementById('s-prompt').value);
  const storedPrompt = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings?.coachPrompt);
  check(
    'an untouched coach prompt follows the provider and is not saved as custom',
    localPrompt.startsWith('You are a LeetCode coach in learning mode. The user must find') && cloudPrompt.startsWith('You are a LeetCode algorithms coach') && storedPrompt === '',
    `${localPrompt.slice(0, 40)} | ${cloudPrompt.slice(0, 40)} | ${JSON.stringify(storedPrompt)}`,
  );
  const before = await savedModel();
  await panel.click(field);
  await panel.waitForFunction(() => document.querySelectorAll('#s-model-openrouter-list li').length > 10, { timeout: 15000 }).catch(() => null);
  const opened = await panel.evaluate(() => {
    const input = document.getElementById('s-model-openrouter');
    return {
      items: document.querySelectorAll('#s-model-openrouter-list li').length,
      selected: input.selectionStart === 0 && input.selectionEnd === input.value.length && input.value.length > 0,
      listVisible: !document.getElementById('s-model-openrouter-list').hidden,
    };
  });
  check('clicking the model field opens the whole catalogue with the old id selected', opened.items > 10 && opened.selected && opened.listVisible, JSON.stringify(opened));

  await page.keyboard.type('sonnet 5.5');
  await sleep(200);
  const found = await panel.evaluate(() => ({
    ids: [...document.querySelectorAll('#s-model-openrouter-list .model-id')].map((el) => el.textContent),
    active: document.querySelector('#s-model-openrouter-list .active .model-id')?.textContent,
  }));
  check('typing filters the list and highlights the first match', found.ids.length > 0 && found.ids.every((id) => /sonnet/i.test(id) && id.includes('5.5')) && found.active === found.ids[0], JSON.stringify(found));
  await page.keyboard.press('Enter');
  await sleep(800);
  check('Enter picks the highlighted model and saves it', (await savedModel()) === found.active, `${found.active} -> ${await savedModel()}`);

  await panel.click(field);
  await page.keyboard.type('son');
  await panel.evaluate(() => document.getElementById('s-model-openrouter').blur());
  await sleep(800);
  const afterHalf = await panel.evaluate(() => document.getElementById('s-model-openrouter').value);
  check('a half-typed search does not replace the model', (await savedModel()) === found.active && afterHalf === found.active, `${afterHalf} / ${await savedModel()}`);

  await panel.click(field);
  await page.keyboard.type('someone/custom-model');
  await sleep(200);
  const typedOnly = await panel.evaluate(() => [...document.querySelectorAll('#s-model-openrouter-list li')].map((li) => li.textContent));
  await page.keyboard.press('Enter');
  await sleep(800);
  check('an unknown id is offered as typed and saved on Enter', typedOnly.length === 1 && typedOnly[0].includes('someone/custom-model') && (await savedModel()) === 'someone/custom-model', `${JSON.stringify(typedOnly)} -> ${await savedModel()}`);

  await panel.click(field);
  await page.keyboard.type('haiku');
  await page.keyboard.press('Escape');
  const escaped = await panel.evaluate(() => ({ value: document.getElementById('s-model-openrouter').value, open: !document.getElementById('s-model-openrouter-list').hidden }));
  check('Escape closes the list and puts the model back', escaped.value === 'someone/custom-model' && !escaped.open, JSON.stringify(escaped));
  await panel.evaluate(() => document.getElementById('s-model-openrouter').blur());

  await panel.evaluate((id) => {
    const input = document.getElementById('s-model-openrouter');
    input.value = id;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, before);
  await sleep(800);
  await panel.select('#s-provider', 'anthropic');
  await sleep(500);
  const about = await panel.evaluate(() => ({
    version: document.getElementById('about-version')?.textContent,
    links: [...document.querySelectorAll('.about a')].map((a) => `${a.textContent}=${a.getAttribute('href')}`),
  }));
  check(
    'footer shows version, Patterns Hero in the interface language, GitHub, terms and privacy',
    /AI Coach for LeetCode \d+\.\d+\.\d+/.test(about.version ?? '') &&
      about.links.length === 5 &&
      about.links[0] === 'Patterns Hero ↗=https://www.patternshero.com/ru/?utm_source=ai-coach&utm_medium=extension&utm_content=settings' &&
      about.links.slice(1, 4).every((l) => l.includes('github.com/ByMarsel/coach-for-leetcode')) &&
      about.links[4]?.endsWith('=mailto:privacy@patternshero.com'),
    JSON.stringify(about),
  );
  const raSupport = await panel.evaluate(() => document.querySelector('#review-ask [data-ra="support"]')?.getAttribute('href'));
  check(
    'rating prompt writes to the same contact address',
    raSupport === 'mailto:privacy@patternshero.com?subject=AI%20Coach%20for%20LeetCode%20feedback',
    String(raSupport),
  );

  await panel.evaluate(() => document.querySelector('.key-remove[data-provider="anthropic"]').click());
  await panel.evaluate(() => document.querySelector('.key-remove[data-provider="anthropic"]').click());
  await sleep(800);
  const afterRemove = await sw.evaluate(async () => (await chrome.storage.local.get('apiKeys')).apiKeys);
  check('remove key (double click) deletes it from storage', afterRemove?.anthropic === '', JSON.stringify(afterRemove));
  await panel.evaluate(() => document.querySelector('[data-view="coach"]').click());
  await sleep(300);
  const gate = await panel.evaluate(() => ({
    gate: !document.getElementById('ai-gate').hidden,
    blurred: getComputedStyle(document.getElementById('ai-gate')).backdropFilter.includes('blur'),
    inert: document.getElementById('problem-box').inert,
    hintDisabled: document.querySelector('[data-action="hint"]').disabled,
  }));
  check(
    'without a key the Problem tab is blurred under one "Turn on AI" button',
    gate.gate && gate.blurred && gate.inert && gate.hintDisabled,
    JSON.stringify(gate),
  );
  await panel.evaluate(() => document.getElementById('ai-gate-btn').click());
  await sleep(300);
  const card = await panel.evaluate(() => ({
    settingsShown: !document.getElementById('view-settings').hidden,
    card: !document.getElementById('ai-setup').hidden,
    focused: document.activeElement?.id,
  }));
  check('"Turn on AI" opens Settings with the setup card on top', card.settingsShown && card.card && card.focused === 'setup-key', JSON.stringify(card));
  await panel.evaluate(() => document.querySelector('[data-view="patterns"]').click());
  const patternsTop = await panel.evaluate(() => ({
    banner: Boolean(document.getElementById('ai-banner')),
    site: document.querySelector('#view-patterns .pt-site a')?.getAttribute('href'),
  }));
  check('Patterns has no "AI is off" line and links to the walkthroughs on patternshero.com', !patternsTop.banner && patternsTop.site === 'https://www.patternshero.com/ru/?utm_source=ai-coach&utm_medium=extension&utm_content=patterns-tab', JSON.stringify(patternsTop));
  await panel.evaluate(() => document.querySelector('[data-view="help"]').click());
  const faq = await panel.evaluate(() => {
    const items = [...document.querySelectorAll('#view-help .faq-item')];
    items[0].querySelector('summary').click();
    return {
      shown: !document.getElementById('view-help').hidden,
      tabLabel: document.querySelector('[data-view="help"]').getAttribute('aria-label'),
      count: items.length,
      empty: items.filter((d) => !d.querySelector('summary').textContent || !d.querySelector('p').textContent).length,
      first: items[0].querySelector('summary').textContent,
      open: items[0].open,
    };
  });
  check('help tab shows the questions and answers, translated', faq.shown && faq.tabLabel === 'Вопросы и ответы' && faq.count === 9 && faq.empty === 0 && faq.open && /коуч/.test(faq.first), JSON.stringify(faq));
  await panel.evaluate(() => document.querySelector('[data-view="patterns"]').click());
  const patternList = await panel.evaluate(() => ({
    shown: !document.getElementById('view-patterns').hidden,
    tab: document.querySelector('[data-view="patterns"]').textContent.trim(),
    rows: document.querySelectorAll('#view-patterns .pt-row').length,
    first: document.querySelector('#view-patterns .pt-name')?.textContent,
  }));
  check('patterns tab lists twenty-six patterns, in Russian', patternList.shown && patternList.tab === 'Паттерны' && patternList.rows === 26 && patternList.first === 'Хеш-таблица', JSON.stringify(patternList));
  const patternCard = await panel.evaluate(async () => {
    document.querySelector('#view-patterns [data-open="sliding-window"]').click();
    document.querySelector('#view-patterns [data-act="play"]').click();
    const read = () => ({
      count: document.querySelector('#view-patterns [data-count]')?.textContent,
      line: document.querySelector('#view-patterns .pt-hl')?.dataset.ln,
      cap: document.querySelector('#view-patterns [data-cap]')?.textContent,
    });
    const start = read();
    document.querySelector('#view-patterns [data-act="next"]').click();
    const next = read();
    document.querySelector('[data-view="patterns"]').click();
    return { title: start.cap, start, next, backToList: Boolean(document.querySelector('#view-patterns .pt-list')) };
  });
  check(
    'a pattern card steps through the pseudocode, and the tab goes back to the list',
    patternCard.start.count === '1 / 48' && patternCard.next.count === '2 / 48' && patternCard.start.line === '1' && patternCard.next.line === '2' && patternCard.backToList,
    JSON.stringify(patternCard),
  );
  const patternVariant = await panel.evaluate(() => {
    document.querySelector('#view-patterns [data-open="dfs"]').click();
    const read = () => ({
      on: document.querySelector('#view-patterns .pt-variants .on')?.textContent,
      code: document.querySelector('#view-patterns .pt-ln')?.textContent,
      count: document.querySelector('#view-patterns [data-count]')?.textContent,
      none: document.querySelectorAll('#view-patterns .pt-stage .nil').length,
    });
    const tree = read();
    // Pick the variant by its label: new variants shift the indexes (DFS: tree nodes, top-down, graph, grid).
    [...document.querySelectorAll('#view-patterns .pt-variants button')].find((b) => b.textContent === 'Сетка')?.click();
    const grid = read();
    document.querySelector('#view-patterns [data-open="bfs"]').click();
    document.querySelector('#view-patterns [data-open="dfs"]').click();
    const kept = read();
    document.querySelector('[data-view="patterns"]').click();
    return { tree, grid, kept };
  });
  check(
    'the DFS card opens on tree nodes, switches to the grid and keeps the choice',
    patternVariant.tree.on === 'Узлы дерева' && /maxDepth/.test(patternVariant.tree.code) && patternVariant.tree.count === '1 / 42' && patternVariant.tree.none === 6 &&
      patternVariant.grid.on === 'Сетка' && /countIslands/.test(patternVariant.grid.code) && patternVariant.grid.count === '1 / 56' && patternVariant.grid.none === 0 &&
      patternVariant.kept.on === 'Сетка',
    JSON.stringify(patternVariant),
  );
  await panel.evaluate(() => document.querySelector('[data-view="history"]').click());
  await panel.waitForFunction(() => (document.getElementById('history-summary')?.textContent ?? '') !== '', { timeout: 5000 }).catch(() => null);
  const history = await panel.evaluate(() => document.getElementById('history-summary')?.textContent);
  check('history view renders', /Пока пусто/.test(history ?? ''), history ?? '');
  await sw.evaluate(async () => chrome.storage.local.set({ 'spend:two-sum': { usd: 0.0123, requests: 4, unpriced: 1 } }));
  await sleep(800);
  const spent = await panel.evaluate(() => document.getElementById('history-summary')?.textContent);
  check('history shows what was spent', /Всего потрачено: \$0\.01 \+1 без цены\./.test(spent ?? ''), (spent ?? '').replace(/\n/g, ' / '));
  await panel.evaluate(() => document.querySelector('[data-view="coach"]').click());
}

// The site itself must not be able to load the panel page into a frame of its own.
await page.evaluate((id) => {
  const f = document.createElement('iframe');
  f.id = 'probe';
  f.src = `chrome-extension://${id}/sidepanel.html?tab=1`;
  document.body.append(f);
}, extId);
await sleep(2500);
const probe = page.frames().filter((f) => f.url().includes('sidepanel.html'));
const probeFrame = (await page.$('#probe')) ? await (await page.$('#probe')).contentFrame() : null;
const probeUrl = probeFrame?.url() ?? '';
let probeLoaded = false;
if (probeFrame && probeUrl.startsWith('chrome-extension://')) {
  probeLoaded = await probeFrame.evaluate(() => Boolean(document.getElementById('settings-form'))).catch(() => false);
}
check('a page script cannot frame the panel itself', !probeLoaded, `${probeUrl || 'no frame'} (${probe.length} panel frames total)`);
await page.evaluate(() => document.getElementById('probe')?.remove());

// LeetCode moves between pages without reloads: a contest URL must switch the coach off.
await page.evaluate(() => history.pushState({}, '', '/contest/weekly-contest-400/problems/two-sum/'));
await sleep(3500);
const inContest = await page.evaluate(() => document.documentElement.style.getPropertyValue('width'));
const contestNotice = panel ? await panel.evaluate(() => document.getElementById('notice')?.textContent) : '';
check('contest URL removes the panel from the page', inContest === '', `width="${inContest}"`);
check('panel explains it is off during contests', /контест/i.test(contestNotice ?? ''), contestNotice ?? '');
await page.evaluate(() => history.pushState({}, '', '/problems/two-sum/'));
await sleep(3500);
const back = await page.evaluate(() => document.documentElement.style.getPropertyValue('width'));
check('back on a problem the panel returns', /calc/.test(back), back);

// Theme follows LeetCode.
await page.evaluate(() => localStorage.setItem('lc-theme', 'dark'));
await page.reload({ waitUntil: 'domcontentloaded' });
await sleep(6000);
const panel2 = page.frames().find((f) => f.url().includes('sidepanel.html'));
const htmlClass = await page.evaluate(() => document.documentElement.className);
const panelTheme = panel2 ? await panel2.evaluate(() => document.documentElement.dataset.theme) : null;
check('panel theme follows LeetCode dark', /dark/.test(htmlClass) && panelTheme === 'dark', `${htmlClass} / ${panelTheme}`);

// Network: what left the browser from extension contexts. The setup card's key check reads only the model list.
const providerCalls = requests.filter((u) => /api\.anthropic\.com\/v1\/messages|api\.openai\.com\/v1\/(chat|responses)|openrouter\.ai\/api\/v1\/(chat|responses)/.test(u));
check('no model requests were sent', providerCalls.length === 0, providerCalls.join(', '));

check('no extension errors or warnings in consoles', consoleProblems.length === 0, consoleProblems.slice(0, 5).join(' || '));

await Promise.all(shots);
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
finish(failed.length ? 'fail' : 'pass');
