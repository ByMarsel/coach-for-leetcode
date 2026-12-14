// 39 Combination Sum and 79 Word Search without recursion (MAR-289): what each explicit stack has to show on its run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough } from '../../core.ts';
import { WALKTHROUGHS } from '../index.ts';
import { BOARD } from '../word-search.ts';

const load = async (slug: string): Promise<[AnyWalkthrough, AnyAltRun]> => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w?.alt, slug);
  return [w, (await w.alt.load()).default];
};
const varOf = (f: { vars: [string, string][] } | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];

test('39 iterative: states come off the stack in the order the recursion calls them, and none is pushed with a candidate bigger than left', async () => {
  const [w, a] = await load('combination-sum');
  const fs = a.frames();
  const popped = fs.filter((f) => f.line === 5).map((f) => varOf(f, 'path'));
  // Every recursive call starts on its check, line 8, with path holding the call's own path.
  const calls = w.frames().filter((f) => f.line === 8).map((f) => varOf(f, 'path'));
  assert.deepEqual(popped, calls);
  assert.deepEqual(popped, ['[]', '[3]', '[3, 3]', '[3, 4]', '[3, 5]', '[4]', '[4, 4]', '[5]']);
  for (const f of fs) for (const e of f.view.stack) assert.ok(e.left >= 0, `a state with left = ${e.left} on the stack`);
  // The too-big checks: 3 > 2 at [3, 3]; 5 and 4 > 1 at [3, 4]; 5 > 4 at [4]; 5 > 3 at [5].
  assert.deepEqual(
    fs.filter((f) => f.line === 11).map((f) => `${varOf(f, 'path')} ${varOf(f, 'i')}`),
    ['[3, 3] 2', '[3, 3] 1', '[3, 3] 0', '[3, 4] 2', '[3, 4] 1', '[4] 2', '[5] 2'],
  );
  assert.ok(Math.max(...fs.map((f) => f.view.stack.length)) <= 5);
  assert.equal(a.answer?.(fs), '[[3, 5], [4, 4]]');
  // The drawing shows the candidates as given until sort(candidates) runs, the same as the variable panel.
  for (const f of fs) assert.equal(`[${f.view.cands.join(', ')}]`, varOf(f, 'candidates'), `line ${f.line + 1}`);
  assert.deepEqual(fs[0]?.view.cands, [4, 5, 3]);
  assert.deepEqual(fs[1]?.view.cands, [3, 4, 5]);
  // The candidates row is drawn from the step's own snapshot.
  assert.match(a.render({ ...fs[0]?.view, cands: [97, 98, 99] }, 'en'), />97<\/text>[\s\S]*>98<\/text>[\s\S]*>99<\/text>/);
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
  for (const f of fs) for (const m of a.render(f.view, 'ru').matchAll(/\b(?:x|x1|x2)="(-?[\d.]+)"/g)) assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= 360, m[0]);
});

test('79 iterative: the path reads T, O, T, E on the cells the recursion finds, never holds a cell twice, and a dead end gets its letter back', async () => {
  const [w, a] = await load('word-search');
  const fs = a.frames();
  const last = fs.at(-1);
  assert.equal(last?.view.answer, true);
  assert.deepEqual(last?.view.path.map((e: { letter: string }) => e.letter).join(''), 'TOTE');
  const route = (cap: string | undefined): string | undefined => cap?.split('runs along ')[1];
  assert.equal(route(last?.cap.en), route(w.frames().at(-1)?.cap.en));
  assert.equal(route(last?.cap.en), '(0, 0) → (1, 0) → (1, 1) → (0, 1)');
  for (const [i, f] of fs.entries()) {
    const cells = f.view.path.map((e: { cell: [number, number] }) => e.cell.join());
    assert.equal(new Set(cells).size, cells.length, `step ${i + 1}: a cell twice on the path`);
    // Every cell on the path is marked #, every other cell holds its own letter from BOARD: but for a cell marked a step
    // before it joins the path (lines 5 and 20), and the entry taken off on lines 12 and 13, before it goes back or gets
    // its letter.
    if ([5, 12, 13, 20].includes(f.line) || f.view.answer) continue;
    f.view.board.forEach((row: string[], r: number) =>
      row.forEach((ch, c) => assert.equal(ch, cells.includes(`${r},${c}`) ? '#' : BOARD[r]?.[c], `step ${i + 1}: (${r}, ${c}) holds ${ch}`)),
    );
  }
  // The one dead end: T at (2, 0) after all four steps, put back on line 14.
  const freed = fs.filter((f) => f.line === 14);
  assert.equal(freed.length, 1);
  assert.equal(freed[0]?.view.board[2]?.[0], 'T');
  assert.equal(varOf(freed[0], 'cur'), '(2, 0)');
  // Before true, the path's cells get their letters back one by one: the board ends as it started, as after the recursion.
  const restore = fs.filter((f) => f.line === 10);
  assert.equal(restore.length, 4);
  assert.equal(restore[0]?.view.board.flat().filter((ch: string) => ch === '#').length, 3);
  assert.deepEqual(last?.view.board, BOARD.map((row) => [...row]));
  assert.equal(last?.line, 11);
  assert.equal(a.answer?.(fs), 'true');
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
  for (const f of fs) for (const m of a.render(f.view, 'ru').matchAll(/\b(?:x|x1|x2)="(-?[\d.]+)"/g)) assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= 360, m[0]);
});
