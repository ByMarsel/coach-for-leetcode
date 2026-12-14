import assert from 'node:assert/strict';
import { test } from 'node:test';
import type Anthropic from '@anthropic-ai/sdk';
import {
  DEFAULT_SETTINGS,
  EDIT_SETTLE_MS,
  MAX_TICK_MS,
  advance,
  aiReady,
  connectAnthropic,
  connectOpenAI,
  connectOpenRouter,
  isFirstEdit,
  isStarted,
  newEditTracker,
  fallbackBetas,
  formatClock,
  mergeSettings,
  newAttempt,
  normalizeLocalUrl,
  parseJudge,
  sanitizeAssistantContent,
  slugFromPath,
  timeStatus,
  startAttempt,
} from './logic.ts';
import { renderMarkdown, stablePartial } from './markdown.ts';
import { detectLang, LANGS, translator } from './i18n.ts';
import {
  buildContextBlock,
  buildSystemPrompt,
  buildUserTurn,
  DEFAULT_COACH_PROMPT,
  defaultCoachPrompt,
  isDefaultCoachPrompt,
  LOCAL_COACH_PROMPT,
  SOLUTION_OFFER_MARK,
  splitOffer,
} from './prompts.ts';

test('slugFromPath reads the problem slug from any problem sub-page', () => {
  assert.equal(slugFromPath('/problems/two-sum/'), 'two-sum');
  assert.equal(slugFromPath('/problems/two-sum/description/'), 'two-sum');
  assert.equal(slugFromPath('/problems/two-sum/submissions/123/'), 'two-sum');
  assert.equal(slugFromPath('/problems/two-sum'), 'two-sum');
  assert.equal(slugFromPath('/problemset/'), null);
  assert.equal(slugFromPath('/contest/weekly-contest-400/problems/two-sum/'), null);
});

test('formatClock pads minutes and seconds and adds hours when needed', () => {
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(65_400), '01:05');
  assert.equal(formatClock(3_725_000), '1:02:05');
  assert.equal(formatClock(-5_000), '00:00');
});

test('timeStatus reports remaining time and overtime', () => {
  assert.deepEqual(timeStatus(600_000, 900_000), {
    elapsedMs: 600_000,
    limitMs: 900_000,
    remainingMs: 300_000,
    overtimeMs: null,
    fraction: 600_000 / 900_000,
  });
  const over = timeStatus(1_000_000, 900_000);
  assert.equal(over.remainingMs, 0);
  assert.equal(over.overtimeMs, 100_000);
  assert.equal(timeStatus(5, null).limitMs, null);
});

test('advance counts only visible, running, unsolved time and caps each tick', () => {
  const a = { ...newAttempt('two-sum', 0), started: true };
  assert.equal(advance(a, 1000, true), true);
  assert.equal(advance(a, 60_000, true), true);
  assert.equal(a.activeMs, 1000 + MAX_TICK_MS);
  assert.equal(advance(a, 1000, false), false);
  a.paused = true;
  assert.equal(advance(a, 1000, true), false);
  a.paused = false;
  a.solvedAt = 1;
  assert.equal(advance(a, 1000, true), false);
  assert.equal(a.activeMs, 1000 + MAX_TICK_MS);
});

test('mergeSettings falls back to defaults for invalid values', () => {
  assert.deepEqual(mergeSettings(undefined), DEFAULT_SETTINGS);
  const s = mergeSettings({
    uiLang: 'xx' as never,
    provider: 'gemini' as never,
    keys: { openai: '  sk-oa  ' },
    models: { anthropic: 'gpt-4', openrouter: '   ' },
    effort: 'high',
    coachPrompt: '  Be terse.  ',
    limitsMin: { Easy: 10, Medium: -1, Hard: Number.NaN },
  });
  assert.deepEqual(s, {
    uiLang: 'en',
    answerLang: 'en',
    provider: 'openai',
    keys: { anthropic: '', openai: 'sk-oa', openrouter: '' },
    models: { anthropic: 'claude-sonnet-5-5', openai: 'gpt-6.1-sol', openrouter: 'anthropic/claude-sonnet-5.5', local: '' },
    checkModels: { openai: 'gpt-6-luna', openrouter: 'anthropic/claude-haiku-5.5' },
    localUrl: 'http://localhost:11434/v1',
    effort: 'high',
    coachPrompt: 'Be terse.',
    limitsMin: { Easy: 10, Medium: 30, Hard: 45 },
  });
});

test('mergeSettings starts a first run on OpenRouter and keeps a provider that was chosen', () => {
  assert.equal(mergeSettings(undefined).provider, 'openrouter');
  assert.equal(mergeSettings({ uiLang: 'ru' }).provider, 'openrouter');
  assert.equal(mergeSettings({ provider: 'anthropic' }).provider, 'anthropic', 'a chosen provider stays even without a key');
  assert.equal(mergeSettings({ keys: { openrouter: 'sk-or-1', openai: 'sk-1' } }).provider, 'openai', 'no provider saved: the first one with a key');
});

test('normalizeLocalUrl accepts only a server on this computer and adds /v1 to a bare address', () => {
  assert.equal(normalizeLocalUrl(' http://localhost:11434 '), 'http://localhost:11434/v1');
  assert.equal(normalizeLocalUrl('http://127.0.0.1:1234/v1/'), 'http://127.0.0.1:1234/v1');
  assert.equal(normalizeLocalUrl('http://[::1]:8080/api/v1'), 'http://[::1]:8080/api/v1');
  assert.equal(normalizeLocalUrl('https://localhost/v1'), 'https://localhost/v1');
  assert.equal(normalizeLocalUrl('http://192.168.1.5:11434/v1'), null);
  assert.equal(normalizeLocalUrl('http://localhost.evil.com/v1'), null);
  assert.equal(normalizeLocalUrl('ftp://localhost/v1'), null);
  assert.equal(normalizeLocalUrl('http://localhost:11434/v1?x=1'), null);
  assert.equal(normalizeLocalUrl('localhost:11434'), null);
  assert.equal(normalizeLocalUrl(''), null);
});

test('mergeSettings keeps a valid local server and model, and drops an address off this computer', () => {
  const s = mergeSettings({ provider: 'local', localUrl: 'http://localhost:1234', models: { local: ' qwen3.8:27b ' } });
  assert.equal(s.provider, 'local');
  assert.equal(s.localUrl, 'http://localhost:1234/v1');
  assert.equal(s.models.local, 'qwen3.8:27b');
  assert.equal(mergeSettings({ localUrl: 'https://example.com/v1' }).localUrl, 'http://localhost:11434/v1');
});

test('mergeSettings moves the single Anthropic key and model saved by earlier versions', () => {
  const s = mergeSettings({ apiKey: ' sk-ant-x ', model: 'claude-haiku-5-5', effort: 'low' }, 'ru');
  assert.deepEqual(s.keys, { anthropic: 'sk-ant-x', openai: '', openrouter: '' });
  assert.equal(s.models.anthropic, 'claude-haiku-5-5');
  assert.equal(s.provider, 'anthropic');
  assert.equal(s.uiLang, 'ru');
  assert.equal(s.answerLang, 'ru');
  assert.equal(mergeSettings({ uiLang: 'de', answerLang: 'fr' }, 'ru').uiLang, 'de');
  assert.equal(mergeSettings({ uiLang: 'de', answerLang: 'fr' }, 'ru').answerLang, 'fr');
});

test('detectLang maps a browser locale to a supported language', () => {
  assert.equal(detectLang('ru-RU'), 'ru');
  assert.equal(detectLang('es-419'), 'es');
  assert.equal(detectLang('pt-BR'), 'en');
  assert.equal(detectLang(undefined), 'en');
});

test('translator fills parameters and leaves unknown ones visible', () => {
  assert.equal(translator('de')('sKey', { provider: 'OpenAI' }), 'OpenAI-API-Schlüssel');
  assert.equal(translator('en')('limit'), 'limit {time}');
  for (const lang of LANGS) assert.ok(translator(lang)('actExplain').length > 0);
});

test('parseJudge ignores unfinished checks', () => {
  assert.equal(parseJudge('submit', { state: 'PENDING' }, null, 1), null);
  assert.equal(parseJudge('submit', { state: 'STARTED', status_code: 10 }, null, 1), null);
  assert.equal(parseJudge('submit', null, null, 1), null);
});

test('parseJudge reads an accepted submit', () => {
  const r = parseJudge(
    'submit',
    { state: 'SUCCESS', status_code: 10, status_msg: 'Accepted', total_correct: 63, total_testcases: 63, compare_result: '1'.repeat(63) },
    null,
    42,
  );
  assert.deepEqual(r, {
    kind: 'submit',
    accepted: true,
    statusMsg: 'Accepted',
    passed: 63,
    total: 63,
    input: null,
    expectedOutput: null,
    codeOutput: null,
    errorMsg: null,
    at: 42,
  });
});

test('parseJudge reads a wrong-answer submit with the failing test', () => {
  const r = parseJudge(
    'submit',
    {
      state: 'SUCCESS',
      status_code: 11,
      status_msg: 'Wrong Answer',
      total_correct: 45,
      total_testcases: 63,
      last_testcase: '[3,3]\n6',
      expected_output: '[0,1]',
      code_output: '[]',
    },
    null,
    1,
  );
  assert.equal(r?.accepted, false);
  assert.equal(r?.statusMsg, 'Wrong Answer');
  assert.equal(r?.passed, 45);
  assert.equal(r?.input, '[3,3]\n6');
  assert.equal(r?.expectedOutput, '[0,1]');
  assert.equal(r?.codeOutput, '[]');
});

test('parseJudge treats status 10 with a failed comparison as Wrong Answer, like LeetCode', () => {
  const r = parseJudge('submit', { state: 'SUCCESS', status_code: 10, compare_result: '1101' }, null, 1);
  assert.equal(r?.accepted, false);
  assert.equal(r?.statusMsg, 'Wrong Answer');
  assert.equal(r?.passed, 3);
  assert.equal(r?.total, 4);
});

test('parseJudge reads a run: correct_answer decides, the request input is kept', () => {
  const wrong = parseJudge(
    'run',
    { state: 'SUCCESS', status_code: 10, status_msg: 'Accepted', correct_answer: false, code_answer: ['[1,0]', ''], expected_code_answer: ['[0,1]', ''] },
    '[2,7,11,15]\n9',
    1,
  );
  assert.equal(wrong?.accepted, false);
  assert.equal(wrong?.statusMsg, 'Wrong Answer');
  assert.equal(wrong?.input, '[2,7,11,15]\n9');
  assert.equal(wrong?.codeOutput, '[1,0]\n');
  assert.equal(wrong?.expectedOutput, '[0,1]\n');

  const ok = parseJudge(
    'run',
    { state: 'SUCCESS', status_code: 10, code_answer: ['[0,1]'], expected_code_answer: ['[0,1]', ''] },
    'x',
    1,
  );
  assert.equal(ok?.accepted, true);
});

test('parseJudge surfaces compile errors', () => {
  const r = parseJudge(
    'run',
    { state: 'SUCCESS', status_code: 20, compile_error: 'Line 3: error', full_compile_error: 'Line 3: error: expected ;' },
    'x',
    1,
  );
  assert.equal(r?.accepted, false);
  assert.equal(r?.statusMsg, 'Compile Error');
  assert.equal(r?.errorMsg, 'Line 3: error: expected ;');
});

test('sanitizeAssistantContent keeps a normal answer unchanged', () => {
  const content = [
    { type: 'thinking', thinking: '', signature: 'sig' },
    { type: 'text', text: 'hi', citations: null },
  ] as unknown as Anthropic.Beta.BetaContentBlock[];
  assert.deepEqual(sanitizeAssistantContent(content), content);
});

test('sanitizeAssistantContent drops the declined model blocks before the last fallback block', () => {
  const content = [
    { type: 'thinking', thinking: '', signature: 'a' },
    { type: 'text', text: 'partial ', citations: null },
    { type: 'fallback', from: { model: 'claude-opus-5-5' }, to: { model: 'claude-opus-4-8' }, trigger: {} },
    { type: 'thinking', thinking: '', signature: 'b' },
    { type: 'text', text: 'rest', citations: null },
  ] as unknown as Anthropic.Beta.BetaContentBlock[];
  assert.deepEqual(
    sanitizeAssistantContent(content).map((b) => b.type),
    ['text', 'fallback', 'thinking', 'text'],
  );
});

test('fallbackBetas opts every model except Haiku into server-side fallback', () => {
  assert.deepEqual(fallbackBetas('claude-opus-5-5'), { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  assert.deepEqual(fallbackBetas('claude-sonnet-5-5'), { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  assert.deepEqual(fallbackBetas('claude-haiku-5-5'), { betas: [], fallbacks: undefined });
});

test('renderMarkdown escapes HTML and renders code', () => {
  assert.equal(renderMarkdown('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(renderMarkdown('use `map` **now**'), 'use <code>map</code> <strong>now</strong>');
  assert.equal(
    renderMarkdown('a\n\n```python\nif x < 1:\n    pass\n```\nb\n'),
    'a\n<pre><code>if x &lt; 1:\n    pass</code></pre>b\n',
  );
  assert.equal(renderMarkdown('```js\nlet a'), '<pre><code>let a</code></pre>');
});

test('buildContextBlock includes time, counters, last result and code', () => {
  const a = newAttempt('two-sum', 0);
  a.activeMs = 600_000;
  a.runs = 2;
  a.hints.nudge = 1;
  a.lastResult = parseJudge(
    'submit',
    { state: 'SUCCESS', status_code: 11, total_correct: 1, total_testcases: 3, last_testcase: '[3,3]\n6', expected_output: '[0,1]', code_output: '[]' },
    null,
    1,
  );
  const block = buildContextBlock({ attempt: a, limitMs: 900_000, code: { code: 'class Solution: ...', lang: 'python' }, codeError: null });
  assert.equal(
    block,
    [
      '<context>',
      'time: 10:00 of 15:00 elapsed, 05:00 left (do not mention the time)',
      'attempts: runs 2, submits 0; taken: guiding questions 1, hints 0, plans 0, solutions 0',
      'status: not solved',
      'last_result: Wrong Answer (Submit)',
      'passed: 1/3',
      'input:',
      '[3,3]',
      '6',
      'expected:',
      '[0,1]',
      'output:',
      '[]',
      'language: python',
      '<code>',
      'class Solution: ...',
      '</code>',
      '</context>',
    ].join('\n'),
  );

  const overtime = buildContextBlock({ attempt: { ...a, activeMs: 1_000_000 }, limitMs: 900_000, code: null, codeError: 'no editor' });
  assert.match(overtime, /time: over the limit, 16:40 elapsed with a limit of 15:00 \(do not mention the time; the user sees the timer\)/);
  const late = buildContextBlock({ attempt: { ...a, activeMs: 780_000 }, limitMs: 900_000, code: null, codeError: 'x' });
  assert.match(late, /time: 13:00 of 15:00 elapsed, 02:00 left \(under a fifth left; do not mention the time\)/);
  const early = buildContextBlock({ attempt: { ...a, activeMs: 120_000 }, limitMs: 900_000, code: null, codeError: 'x' });
  assert.match(early, /time: 02:00 of 15:00 elapsed, 13:00 left \(plenty of time; you may say so once in the chat to reassure\)/);
  assert.match(overtime, /code: unavailable \(no editor\)/);
});

test('buildUserTurn wraps the request after the context', () => {
  const empty = { attempt: null, limitMs: null, code: null, codeError: null };
  const turn = buildUserTurn('chat', empty, 'what if I sort it?');
  assert.match(turn, /<\/context>\n\n<request>\nUser message\. It is not a hint request: .*\nwhat if I sort it\?\n<\/request>$/);
  // Guards a custom coach prompt too, which never gets the default rule about guesses.
  assert.match(turn, /guesses the approach .* guess is wrong, ask one guiding question .* never name the approach that does fit/);
  assert.match(DEFAULT_COACH_PROMPT, /"is it DP\?".*do not give the verdict: ask one guiding question.*Never say what fits instead/);
  const hint = buildUserTurn('nudge', empty, '');
  assert.match(hint, /<request>\nGuiding question\. Ask one guiding question/);
  assert.doesNotMatch(hint, /User comment/);
  assert.match(buildUserTurn('hint', empty, ''), /never add the order of steps/);
  assert.match(buildUserTurn('tests', empty, ''), /then the expected output, and nothing else: .*do not say what the test targets, why the code fails or where/);
  const explain = buildUserTurn('explain', empty, 'focus on the constraints');
  assert.match(explain, /<request>\nExplain the problem\. .*faithful translation.*\nUser comment: focus on the constraints\n<\/request>$/s);
});

test('the chat sends a request for the solution to the button until the problem is solved', () => {
  const base = { limitMs: null, code: null, codeError: null };
  const attempt = newAttempt('two-sum', 0);
  for (const ctx of [{ ...base, attempt: null }, { ...base, attempt }]) {
    const turn = buildUserTurn('chat', ctx, 'just write the full solution');
    // Lives in the request, not the system prompt, so a custom coach prompt cannot drop it.
    assert.doesNotMatch(turn, /or the solution/);
    assert.match(turn, /asks for a hint or an explanation, and then give no more than that/);
    assert.match(turn, /full solution or ready code for the problem, do not give code, pseudocode or the steps/);
    assert.match(turn, /"Show solution" button .* end with a line containing only \[\[show-solution\]\]\./);
    assert.match(turn, /user's own code, such as why a line fails, is not such a request/);
    assert.ok(turn.includes(SOLUTION_OFFER_MARK));
  }
  assert.match(buildUserTurn('chat', { ...base, attempt, solutionButton: 'Показать решение' }, 'дай код'), /"Показать решение" button/);
  const solved = buildUserTurn('chat', { ...base, attempt: { ...attempt, solvedAt: 1 } }, 'show me a faster one');
  assert.match(solved, /asks for a hint, an explanation or the solution, and then give no more than that/);
  assert.match(solved, /already solved, so a request for a solution or a better one may be answered in full, with code/);
  assert.doesNotMatch(solved, /show-solution/);
});

test('splitOffer swaps the mark for the button and never lets it show', () => {
  const reply = 'The full solution is behind the button. Want a hint first?';
  assert.deepEqual(splitOffer(`${reply}\n\n[[show-solution]]`), { text: reply, offer: true });
  assert.deepEqual(splitOffer(`${reply}\n[[Show-Solution]]\n`), { text: reply, offer: true });
  assert.deepEqual(splitOffer(`${reply} [[show solution]]`), { text: reply, offer: true });
  assert.deepEqual(splitOffer(reply), { text: reply, offer: false });
  const code = 'Line 3: `grid[[0]]` is a list.\n';
  assert.deepEqual(splitOffer(code), { text: code, offer: false });
  // Mid-stream the mark arrives piece by piece: none of it may flash on screen.
  for (const cut of ['[', '[[', '[[show', '[[show-sol', '[[show-solution]']) {
    assert.deepEqual(splitOffer(`${reply}\n\n${cut}`, true), { text: reply, offer: false }, cut);
  }
  assert.deepEqual(splitOffer(`${reply}\n\n[[show-solution]]`, true), { text: reply, offer: true });
  assert.equal(splitOffer('Look at `grid[[0', true).text, 'Look at `grid[[0');
});

test('a local model gets its own stricter default prompt, and either default counts as untouched', () => {
  assert.equal(defaultCoachPrompt('anthropic'), DEFAULT_COACH_PROMPT);
  assert.equal(defaultCoachPrompt('openrouter'), DEFAULT_COACH_PROMPT);
  assert.equal(defaultCoachPrompt('local'), LOCAL_COACH_PROMPT);
  assert.match(LOCAL_COACH_PROMPT, /Help only with the next step up, never two/);
  assert.ok(isDefaultCoachPrompt(DEFAULT_COACH_PROMPT) && isDefaultCoachPrompt(LOCAL_COACH_PROMPT));
  assert.equal(isDefaultCoachPrompt('Be terse.'), false);
});

test('buildSystemPrompt puts the reply language after the coach prompt', () => {
  const problem = { slug: 'two-sum', frontendId: '1', title: 'Two Sum', difficulty: 'Easy' as const, contentHtml: null, isPaidOnly: false };
  const standard = buildSystemPrompt(problem, 'Given nums...', '', 'it');
  assert.ok(standard.startsWith(DEFAULT_COACH_PROMPT));
  assert.match(standard, /\n\nReply language: always write your replies in Italian, /);
  assert.ok(standard.endsWith('Problem: 1. Two Sum (Easy)\n<problem>\nGiven nums...\n</problem>'));
  const custom = buildSystemPrompt(problem, null, 'Ты строгий интервьюер.', 'ru');
  assert.ok(custom.startsWith('Ты строгий интервьюер.\n\nReply language: always write your replies in Russian, '));
  assert.match(custom, /<problem>\nThe statement is unavailable/);
  assert.match(standard, /Address the user informally, as a peer/);
  assert.match(standard, /- Tone: friendly and relaxed/);
  assert.match(standard, /Mention the time only to reassure: .* Never say that time is short, running out or up/);
});

test('stablePartial hides markers whose closing half has not streamed in yet', () => {
  assert.equal(stablePartial('Use a **hash'), 'Use a hash');
  assert.equal(stablePartial('Use a **hash** map and `dict'), 'Use a **hash** map and dict');
  assert.equal(stablePartial('Code:\n```pyt'), 'Code:');
  assert.equal(stablePartial('Code:\n```python\nx = 1'), 'Code:\n```python\nx = 1');
  assert.equal(stablePartial('Done.\n``'), 'Done.\n');
  assert.equal(stablePartial('a ** b inside ```\nx ** y\n``` and **c'), 'a ** b inside ```\nx ** y\n``` and c');
});

test('startAttempt starts the timer by hand once, even from a pause', () => {
  const a = { ...newAttempt('two-sum', 0), paused: true };
  assert.equal(startAttempt(a, 5000), true);
  assert.equal(isStarted(a), true);
  assert.equal(a.startedAt, 5000);
  assert.equal(a.paused, false);
  assert.equal(advance(a, 1000, true), true);
  assert.equal(startAttempt(a, 9000), false, 'a running timer is left alone');
  assert.equal(a.startedAt, 5000);
});

test('the timer waits for the first real edit after LeetCode has filled the editor', () => {
  const a = newAttempt('two-sum', 0);
  assert.equal(isStarted(a), false);
  assert.equal(advance(a, 1000, true), false);
  assert.equal(a.activeMs, 0);
  assert.equal(isStarted({ ...a, started: undefined }), true, 'attempts saved before this field count as started');

  const tracker = newEditTracker();
  assert.equal(isFirstEdit(tracker, 'class Solution:\n    pass', 'python3', 0), false, 'first read is the baseline');
  assert.equal(isFirstEdit(tracker, 'class Solution:\n    def twoSum(self): saved draft', 'python3', 4000), false, 'late draft restore');
  assert.equal(isFirstEdit(tracker, 'class Solution:\n    def twoSum(self): saved draft', 'python3', 12_000), false, 'unchanged');
  assert.equal(isFirstEdit(tracker, 'class Solution:\n    def twoSum(self):  saved   draft\n', 'python3', 13_000), false, 'whitespace only');
  assert.equal(isFirstEdit(tracker, 'class Solution:\n    def twoSum(self): saved draft x', 'python3', 14_000), true);

  const switched = newEditTracker();
  isFirstEdit(switched, 'class Solution:', 'python3', 0);
  assert.equal(isFirstEdit(switched, 'class Solution {', 'java', 20_000), false, 'a language switch resets the baseline');
  assert.equal(isFirstEdit(switched, 'class Solution { int x;', 'java', 25_000), false, 'still settling after the switch');
  assert.equal(isFirstEdit(switched, 'class Solution { int x; int y;', 'java', 31_000), true);
  assert.equal(EDIT_SETTLE_MS, 10_000);
});

test('aiReady needs a key for the chosen provider, or a model on the local server', () => {
  const s = mergeSettings(undefined);
  assert.equal(aiReady(s), false, 'a fresh profile has no AI');
  assert.equal(aiReady({ ...s, keys: { ...s.keys, anthropic: 'sk-ant-1' } }), false, 'a key for another provider does not count');
  assert.equal(aiReady({ ...s, keys: { ...s.keys, openrouter: 'sk-or-1' } }), true);
  assert.equal(aiReady({ ...s, provider: 'local' }), false);
  assert.equal(aiReady({ ...s, provider: 'local', models: { ...s.models, local: 'qwen3.8:27b' } }), true);
  assert.equal(aiReady(mergeSettings({ apiKey: 'sk-ant-old' })), true, 'a key saved by an old version counts');
});

test('connectAnthropic and connectOpenAI switch to the provider with the checked key and keep everything else', () => {
  const s = mergeSettings({ provider: 'openrouter', keys: { openrouter: 'sk-or-1' }, effort: 'low' });
  const claude = connectAnthropic(s, ' sk-ant-1 ', 'claude-opus-5-5');
  assert.equal(claude.provider, 'anthropic');
  assert.equal(claude.keys.anthropic, 'sk-ant-1');
  assert.equal(claude.keys.openrouter, 'sk-or-1');
  assert.equal(claude.models.anthropic, 'claude-opus-5-5');
  assert.equal(claude.effort, 'low');
  assert.equal(aiReady(claude), true);
  const openai = connectOpenAI(s, ' sk-oa-1 ');
  assert.equal(openai.provider, 'openai');
  assert.equal(openai.keys.openai, 'sk-oa-1');
  assert.equal(openai.models.openai, DEFAULT_SETTINGS.models.openai);
  assert.equal(aiReady(openai), true);
});

test('connectOpenRouter uses the picked model; a free one also runs hot-cold, a paid one keeps the check model', () => {
  const s = mergeSettings({ keys: { anthropic: 'sk-ant-1' }, effort: 'high' });
  const free = connectOpenRouter(s, '  sk-or-1 ', 'google/gemma-4-31b-it:free', true);
  assert.equal(free.provider, 'openrouter');
  assert.equal(free.keys.openrouter, 'sk-or-1');
  assert.equal(free.keys.anthropic, 'sk-ant-1', 'other keys stay');
  assert.equal(free.models.openrouter, 'google/gemma-4-31b-it:free');
  assert.equal(free.checkModels.openrouter, 'google/gemma-4-31b-it:free');
  assert.equal(free.effort, 'high');
  assert.equal(aiReady(free), true);
  const paid = connectOpenRouter(s, 'sk-or-1', 'anthropic/claude-sonnet-5.5', false);
  assert.equal(paid.models.openrouter, 'anthropic/claude-sonnet-5.5');
  assert.equal(paid.checkModels.openrouter, DEFAULT_SETTINGS.checkModels.openrouter);
});
