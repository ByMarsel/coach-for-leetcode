import puppeteer from 'puppeteer';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Drives the built extension against a real local model server (Ollama or LM Studio) on Two Sum.
// Usage: npm run build && EXPECT=ok HEADFUL=1 node e2e/local.mjs dist
//   EXPECT=blocked  the server runs without this extension in OLLAMA_ORIGINS: settings must explain it
//   EXPECT=offline  nothing listens at LOCAL_URL
//   EXPECT=ok       the server accepts the extension: the model list loads, a hint and hot-cold answer
const DIST = resolve(process.argv[2] ?? 'dist');
const EXPECT = process.env.EXPECT ?? 'ok';
const LOCAL_URL = process.env.LOCAL_URL ?? 'http://localhost:11434/v1';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

const profile = mkdtempSync(join(process.env.E2E_TMP ?? tmpdir(), 'lc-coach-local-'));
const browser = await puppeteer.launch({
  headless: process.env.HEADFUL ? false : true,
  userDataDir: profile,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [`--disable-extensions-except=${DIST}`, `--load-extension=${DIST}`, '--window-size=1500,950', '--lang=en-US'],
  defaultViewport: { width: 1500, height: 950 },
});
const consoleProblems = [];
const swTarget = await browser.waitForTarget((t) => t.type() === 'service_worker' && t.url().endsWith('/background.js'), { timeout: 15000 });
const extId = new URL(swTarget.url()).host;
const sw = await swTarget.worker();
await sw.evaluate(
  (url) => chrome.storage.local.set({ settings: { provider: 'local', localUrl: url, uiLang: 'en', answerLang: 'en' } }),
  LOCAL_URL,
);

const page = await browser.newPage();
page.on('console', (m) => {
  if ((m.type() === 'error' || m.type() === 'warn') && /chrome-extension/.test(m.location()?.url ?? '')) {
    consoleProblems.push(`${m.type()}: ${m.text()}`);
  }
});
await page.goto('https://leetcode.com/problems/two-sum/', { waitUntil: 'domcontentloaded', timeout: 60000 });
let panel = null;
for (let i = 0; i < 40 && !panel; i++) {
  panel = page.frames().find((f) => f.url().includes('sidepanel.html'));
  if (!panel) await sleep(500);
}
check('panel iframe present', Boolean(panel));
if (!panel) process.exit(1);
await panel.waitForFunction(() => document.getElementById('p-title')?.textContent?.includes('Two Sum'), { timeout: 30000 });

await panel.evaluate(() => document.querySelector('[data-view="settings"]').click());
await panel.waitForFunction(() => (document.getElementById('s-local-status')?.textContent ?? '') !== '', { timeout: 20000 }).catch(() => null);
const form = await panel.evaluate(() => ({
  shown: !document.querySelector('.provider-fields[data-provider="local"]').hidden,
  option: document.querySelector('#s-provider option[value="local"]').textContent,
  status: document.getElementById('s-local-status').textContent,
  origin: document.getElementById('s-local-origin').textContent,
  model: document.getElementById('s-model-local').value,
}));
check('local fields are shown for the local provider', form.shown && form.option === 'Local model (Ollama, LM Studio)', form.option);
check('settings show the exact origin to allow', form.origin === `chrome-extension://${extId}`, form.origin);

if (EXPECT === 'blocked') {
  check('a server that refuses the extension is explained', /refused this extension/.test(form.status) && form.status.includes(`chrome-extension://${extId}`), form.status);
} else if (EXPECT === 'offline') {
  check('a stopped server is explained', /^No local model server at /.test(form.status), form.status);
} else {
  const saved = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings?.models?.local);
  check('the model list loads', /^Models on the server: \d+\.$/.test(form.status), form.status);
  check('the first installed model is picked and saved', Boolean(form.model) && saved === form.model, `${form.model} / ${saved}`);

  await panel.evaluate(() => document.querySelector('[data-view="coach"]').click());
  // Like someone reading the problem first: the panel loads the model and caches the prompt meanwhile.
  await sleep(Number(process.env.READ_MS ?? 30000));
  await panel.evaluate(() => {
    window.pendingLabels = [];
    new MutationObserver(() => {
      const label = document.querySelector('#chat .msg.assistant .thinking')?.textContent;
      if (label && window.pendingLabels.at(-1) !== label) window.pendingLabels.push(label);
    }).observe(document.getElementById('chat'), { childList: true, subtree: true, characterData: true });
  });
  const started = Date.now();
  await panel.evaluate(() => document.querySelector('[data-action="nudge"]').click());
  await panel.waitForFunction(() => document.getElementById('btn-stop').hidden && document.querySelectorAll('#chat .msg.assistant').length > 0, {
    timeout: 300000,
    polling: 250,
  });
  const reply = await panel.evaluate(() => [...document.querySelectorAll('#chat .msg')].at(-1)?.textContent ?? '');
  check(
    'a guiding question arrives from the local model, without think markup',
    reply.length > 10 && !/No local model server|refused this extension|<\/?think>/.test(reply),
    `${seconds(Date.now() - started)}: ${reply.slice(0, 300)}`,
  );
  const labels = await panel.evaluate(() => window.pendingLabels);
  check(
    'the pending bubble says what the model is doing and counts the seconds',
    labels[0]?.startsWith('reading…') && labels.some((l) => /^thinking…( \d+ s)?$/.test(l)) && labels.some((l) => / \d+ s$/.test(l)),
    labels.join(' → '),
  );

  const hcStart = Date.now();
  await panel.evaluate(() => document.getElementById('btn-hotcold').click());
  const state = async () => sw.evaluate(async () => {
    const all = await chrome.storage.local.get(['rubric:two-sum', 'hotcold:two-sum']);
    return { rubric: Boolean(all['rubric:two-sum']), hc: all['hotcold:two-sum'] ?? null };
  });
  let rubricAt = null;
  let s = await state();
  while (Date.now() - hcStart < 600000 && !(s.hc?.assessment || s.hc?.error)) {
    if (s.rubric && rubricAt === null) rubricAt = Date.now();
    await sleep(500);
    s = await state();
  }
  if (s.rubric && rubricAt === null) rubricAt = Date.now();
  await panel.waitForFunction(() => /%$/.test(document.getElementById('hc-value').textContent), { timeout: 5000 }).catch(() => null);
  const shown = await panel.evaluate(() => document.getElementById('hc-value').textContent);
  // The untouched template reads as "unclear", which the bar shows as a dash.
  const expected = s.hc?.assessment?.direction === 'unclear' ? shown === '—' : /%$/.test(shown);
  check(
    'hot-cold gives a reading on the local model',
    Boolean(s.hc?.assessment) && expected,
    `rubric ${rubricAt ? seconds(rubricAt - hcStart) : 'none'}, first reading ${seconds(Date.now() - hcStart)} (${s.hc?.assessment?.direction}), shows ${shown}${s.hc?.error ? `, error: ${s.hc.error}` : ''}`,
  );
}

check('no extension errors or warnings', consoleProblems.length === 0, consoleProblems.slice(0, 3).join(' || '));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length ? 1 : 0);
