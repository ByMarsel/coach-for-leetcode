import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PATTERNS } from '../index.ts';
import type { AnyRun } from '../core.ts';
import { callTree } from './calls.ts';
import { callMove, stateHistory } from './history.ts';
import { codeLine, cursor, historyRow, traceOf, treeRow } from './html.ts';

const runs: [string, AnyRun][] = PATTERNS.flatMap((p) => [[p.id, p] as [string, AnyRun], ...(p.variants ?? []).map((v, i): [string, AnyRun] => [`${p.id}/${i + 1}`, v])]);
const run = (id: string): AnyRun => {
  const r = runs.find(([k]) => k === id)?.[1];
  assert.ok(r, id);
  return r;
};

test('the cards that call their own functions get levels; the others do not', () => {
  const rec = runs.filter(([, r]) => traceOf(r.frames()).recursive).map(([k]) => k);
  for (const id of ['dfs', 'tree-traversal', 'backtracking', 'divide-conquer']) assert.ok(rec.includes(id), id);
  for (const id of ['hash-map', 'two-pointers', 'bfs', 'dp']) assert.ok(!rec.includes(id), id);
  for (const [id, r] of runs) {
    const t = traceOf(r.frames());
    assert.equal(t.bars > 0, t.recursive, id);
  }
});

test('every step of a recursive card lights its line in the colour of its level, and the cursor carries it', () => {
  for (const [id, r] of runs) {
    const fs = r.frames();
    const t = traceOf(fs);
    if (!t.recursive) continue;
    fs.forEach((f, step) => {
      const level = t.depths[step]?.level ?? -1;
      const line = codeLine(r.code, fs, t, step, f.line, 'en');
      assert.match(line.cls, new RegExp(`\\bpt-hl pt-lv lv-${level % 4}$`), `${id} step ${step}`);
      const box = cursor(fs, t, step);
      assert.equal(box.cls, `pt-cursor lv-${level % 4}`, `${id} step ${step}`);
      // the outermost call's own cursor has no number
      assert.equal(box.html.includes('pt-depth'), level > 0, `${id} step ${step}`);
    });
  }
});

test('a return lands with ↩ on the caller line, which waited lit with «top» or its level', () => {
  const r = run('dfs');
  const fs = r.frames();
  const t = traceOf(fs);
  const step = fs.findIndex((_, k) => callMove(r.code, fs, k) === 'back');
  assert.ok(step > 0);
  const back = codeLine(r.code, fs, t, step, fs[step]!.line, 'ru');
  assert.match(back.html, /<span class="pt-no"><i aria-label="назад в">↩<\/i><\/span>/);
  // a step earlier the caller waited on that line while the call below it ran
  const waited = codeLine(r.code, fs, t, step - 1, fs[step]!.line, 'en');
  assert.match(waited.cls, /pt-wait/);
  assert.match(waited.html, /class="pt-depth( pt-top)?"/);
  const row = historyRow(r.code, fs, t, stateHistory(fs, step)[step]!, 'en');
  assert.match(row.html, /↩<\/i> back to<\/b><span>maxDepth\(/);
  assert.match(row.cls, /^pt-lv lv-\d$/);
});

test('a line with no level has no level classes, and a plain card has no cursor colour', () => {
  const r = run('hash-map');
  const fs = r.frames();
  const t = traceOf(fs);
  assert.deepEqual(codeLine(r.code, fs, t, 0, fs[0]!.line, 'en').cls, 'pt-ln pt-hl');
  assert.deepEqual(cursor(fs, t, 0), { cls: 'pt-cursor', html: '' });
  assert.equal(historyRow(r.code, fs, t, stateHistory(fs, 0)[0]!, 'en').cls, '');
});

test('a step that changed nothing says what its line did, escaped', () => {
  const r = run('binary-search');
  const fs = r.frames();
  const t = traceOf(fs);
  const rows = stateHistory(fs, fs.length - 1);
  const compare = rows.map((h) => historyRow(r.code, fs, t, h, 'ru').html).find((h) => h.includes('сравнение'));
  assert.ok(compare);
  assert.match(compare, /<b>сравнение<\/b><span>lo &lt;= hi<\/span><i>→ (true|false)<\/i>/);
  assert.doesNotMatch(compare, /lo <= hi/);
});

test('the call tree shows each call with what came of it, and the step to go to', () => {
  const r = run('backtracking');
  const fs = r.frames();
  const { rows } = callTree(fs, fs.length - 1);
  const html = rows.map((row) => treeRow(row, 'en'));
  assert.ok(html.some((h) => h.includes('class="pt-done"')));
  assert.ok(html.every((h) => /<span class="pt-at"><span class="pt-at-word">step <\/span>\d{2,}<\/span><\/button>$/.test(h)));
  assert.ok(html.some((h) => h.includes('<span class="pt-lvl" aria-hidden="true"></span>')));
  assert.ok(html.some((h) => h.includes('pt-saved') || h.includes('pt-ret')));
});

// The view keeps the current history row in view by its offsetTop; the list must be what that is measured from.
test('the history list is its rows’ offset parent', () => {
  const css = readFileSync(new URL('../../../../static/sidepanel.css', import.meta.url), 'utf8');
  const rule = /\n\.pt-history \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(rule, /position: relative;/);
});
