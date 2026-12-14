// What each backtracking walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('subsets: every call saves its path, and after 2 is done the root goes on from 5 without looking back', () => {
  const fs = run('subsets');
  const saves = fs.filter((fr) => fr.line === 7);
  assert.deepEqual(
    saves.map((fr) => v(fr, 'path')),
    ['[]', '[2]', '[2, 5]', '[2, 5, 8]', '[2, 8]', '[5]', '[5, 8]', '[8]'],
  );
  // Each path is built in increasing order of index, so no subset comes twice.
  for (const fr of saves) {
    const p: number[] = JSON.parse(v(fr, 'path') ?? '[]');
    assert.deepEqual(p, [...p].sort((a, b) => a - b));
  }
  const fromFive = fs.find((fr) => fr.line === 10 && v(fr, 'path') === '[5]');
  assert.match(fromFive?.cap.en ?? '', /\[5, 2\] would be \[2, 5\] again/);
  // Inside buildSubsets with start = 2 the numbers before start are out of reach.
  const inside = fs.find((fr) => fr.line === 7 && v(fr, 'path') === '[5]');
  assert.deepEqual(inside?.view.nums, ['out', 'out', 'new']);
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.equal(v(last, 'results'), '[[], [2], [2, 5], [2, 5, 8], [2, 8], [5], [5, 8], [8]]');
});

test('subsets-ii: sorted first; the second 3 is skipped at the root and under [1], but follows the first 3 into [3, 3]', () => {
  const fs = run('subsets-ii');
  assert.equal(v(fs[0], 'nums'), '[3, 1, 3]');
  assert.equal(fs[1]?.line, 1);
  assert.equal(v(fs[1], 'nums'), '[1, 3, 3]');
  // Two skips, both of index 2: under [1] (start 1) and at the root (start 0).
  const skips = fs.filter((fr) => fr.line === 10 && fr.view.numsSt[2] === 'alt');
  assert.deepEqual(
    skips.map((fr) => [v(fr, 'start'), v(fr, 'i'), v(fr, 'path')]),
    [
      ['1', '2', '[1]'],
      ['0', '2', '[]'],
    ],
  );
  // At i == start there is no check: the second 3 joins the first.
  const both = fs.find((fr) => fr.line === 11 && v(fr, 'path') === '[3, 3]');
  assert.deepEqual([v(both, 'start'), v(both, 'i')], ['2', '2']);
  assert.ok(!fs.some((fr) => fr.line === 10 && v(fr, 'i') === v(fr, 'start')), 'no check at i == start');
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(v(last, 'results'), '[[], [1], [1, 3], [1, 3, 3], [3], [3, 3]]');
});

test('permutations: the undo swap puts the list back to [4, 5, 6] at the root, and 4 ↔ 6 gives [6, 5, 4] before [6, 4, 5]', () => {
  const fs = run('permutations');
  // Every undo at the root leaves the list as it started.
  const rootUndos = fs.filter((fr) => fr.line === 12 && v(fr, 'start') === '0');
  assert.equal(rootUndos.length, 3);
  for (const fr of rootUndos) assert.equal(v(fr, 'nums'), '[4, 5, 6]');
  // The undo after the 5-branch says the list is back, and the next swap starts from it.
  const back = rootUndos[1];
  assert.equal(v(back, 'i'), '1');
  assert.match(back?.cap.en ?? '', /as at the start/);
  const next = fs[fs.indexOf(back!) + 1];
  assert.equal(next?.line, 10);
  assert.deepEqual([v(next, 'start'), v(next, 'i'), v(next, 'nums')], ['0', '2', '[6, 5, 4]']);
  // Inside the 5-branch the list is not [4, 5, 6]: the undo is what restores it.
  assert.equal(v(fs[fs.indexOf(back!) - 1], 'nums'), '[5, 4, 6]');
  const last = fs.at(-1);
  assert.equal(last?.line, 3);
  assert.equal(v(last, 'results'), '[[4, 5, 6], [4, 6, 5], [5, 4, 6], [5, 6, 4], [6, 5, 4], [6, 4, 5]]');
  assert.equal(fs.filter((fr) => fr.line === 7).length, 6, 'one save per order');
});

test('combination-sum: [3, 3] with 2 left breaks at once; 4 is taken twice; nothing follows 5 at the root', () => {
  const fs = run('combination-sum');
  assert.equal(v(fs[1], 'candidates'), '[3, 4, 5]');
  const breaks = fs.filter((fr) => fr.line === 12);
  assert.deepEqual(
    breaks.map((fr) => [v(fr, 'path'), v(fr, 'left'), v(fr, 'i')]),
    [
      ['[3, 3]', '2', '0'],
      ['[3, 4]', '1', '1'],
      ['[4]', '4', '2'],
      ['[5]', '3', '2'],
    ],
  );
  // The first break cuts 4 and 5 too: all three candidates are marked.
  assert.deepEqual(breaks[0]?.view.candsSt, ['alt', 'alt', 'alt']);
  // Reuse: the call below got i, so [4, 4] is built with start = 1.
  const twice = fs.find((fr) => fr.line === 13 && v(fr, 'path') === '[4, 4]');
  assert.equal(v(twice, 'start'), '1');
  // The start index: no path ever puts a smaller candidate after a bigger one.
  for (const fr of fs) {
    const p: number[] = JSON.parse(v(fr, 'path') === '–' ? '[]' : (v(fr, 'path') ?? '[]'));
    assert.ok(p.every((x, j) => j === 0 || (p[j - 1] ?? 0) <= x), `path ${v(fr, 'path')}`);
  }
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(v(last, 'results'), '[[3, 5], [4, 4]]');
});

test('word-search: (0, 0) holds the T word[2] needs but is marked #, (2, 0) is a dead end, TOTE is found', () => {
  const fs = run('word-search');
  // The key moment: the path asks its own start cell for the second T.
  const key = fs.findIndex((fr) => fr.line === 10 && v(fr, 'cell') === '(0, 0)' && v(fr, 'k') === '2');
  assert.ok(key > 0, 'no call asks (0, 0) for word[2]');
  assert.equal(fs[key]?.view.board[0][0], '#');
  assert.equal(fs[key]?.view.states[0][0], 'alt');
  assert.match(fs[key]?.cap.en ?? '', /Under the mark is T/);
  assert.equal(fs[key + 1]?.line, 11, 'then return false');
  assert.equal(fs[key + 2]?.calls?.back, 'false', 'false lands back in found(…, (1, 0), 1)');
  // A step off the board is a call that turns itself away the same way.
  const off = fs.find((fr) => fr.line === 10 && v(fr, 'cell') === '(-1, 0)');
  assert.match(off?.cap.en ?? '', /off the board/);
  // The dead end: (2, 0) is marked, all four steps turn it down, and its T is put back.
  const free = fs.find((fr) => fr.line === 19 && v(fr, 'cell') === '(2, 0)');
  assert.equal(v(free, 'ok'), 'false');
  assert.equal(free?.view.board[2][0], 'T');
  const after = fs.find((fr) => fr.line === 10 && v(fr, 'cell') === '(1, 1)');
  assert.equal(after?.view.states[2][0], 'out', '(2, 0) stays free for other paths');
  // Only one start is needed, and the board ends as it began.
  assert.equal(fs.filter((fr) => fr.line === 10 && v(fr, 'k') === '0').length, 1);
  const last = fs.at(-1);
  assert.equal(last?.line, 5);
  assert.equal(last?.view.answer, true);
  assert.deepEqual(last?.view.board, [['T', 'E'], ['O', 'T'], ['T', 'O']]);
  assert.deepEqual(
    (
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const
    ).map(([r, c]) => last?.view.states[r][c]),
    ['done', 'done', 'done', 'done'],
  );
});

test('letter combinations: after dv is saved, d is removed and e takes the first place', () => {
  const fs = run('letter-combinations-of-a-phone-number');
  assert.equal(fs[1]?.line, 5, '"38" is not empty');
  const drop = fs.find((fr) => fr.line === 18 && v(fr, 'i') === '0' && v(fr, 'letter') === 'd');
  assert.equal(v(drop, 'path'), '[]');
  assert.equal(v(drop, 'results'), '[dt, du, dv]');
  const next = fs[fs.indexOf(drop!) + 1];
  assert.equal(next?.line, 16);
  assert.deepEqual([v(next, 'letter'), v(next, 'path')], ['e', '[e]']);
  assert.match(next?.cap.en ?? '', /first place, where d stood/);
  // One level per digit: the path never holds more than two letters.
  assert.ok(fs.every((fr) => (v(fr, 'path') ?? '').split(',').length <= 2));
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'results'), '[dt, du, dv, et, eu, ev, ft, fu, fv]');
});

test('combinations: at the root need = 3, so x stops at 2 and the branches of 3 and 4 are never tried', () => {
  const fs = run('combinations');
  const rootNeed = fs.find((fr) => fr.line === 10);
  assert.deepEqual([v(rootNeed, 'start'), v(rootNeed, 'need')], ['1', '3']);
  assert.equal(rootNeed?.view.st['3'], 'alt');
  assert.equal(rootNeed?.view.st['4'], 'alt');
  assert.deepEqual(rootNeed?.view.numsSt, ['new', 'new', 'alt', 'alt']);
  // The root's loop takes only 1 and 2.
  const rootX = fs.filter((fr) => fr.line === 12 && fr.calls?.stack.length === 2).map((fr) => v(fr, 'x'));
  assert.deepEqual(rootX, ['1', '2']);
  // [1, 4] and [2, 4] are cut as well, so every call that is entered ends in a save: no dead ends.
  assert.ok(!fs.some((fr) => /^\[(1|2), 4\]$/.test(v(fr, 'path') ?? '')), '[1, 4] or [2, 4] entered');
  assert.equal(fs.filter((fr) => fr.line === 8).length, 4);
  const last = fs.at(-1);
  assert.equal(last?.line, 4);
  assert.equal(v(last, 'results'), '[[1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]]');
});

test('generate parentheses: a ")" is cut at the root, a third "(" at "((", and only two strings are saved', () => {
  const fs = run('generate-parentheses');
  // At "((" open = n, so "(((" is cut and drawn as cut.
  const third = fs.find((fr) => fr.line === 9 && v(fr, 's') === '"(("');
  assert.equal(v(third, 'open'), '2');
  assert.equal(third?.view.st['((('], 'alt');
  assert.equal(fs[fs.indexOf(third!) + 1]?.line, 11, 'the "(" block is skipped');
  // The root's ")" is ruled out last, after both strings are saved: nothing starts with ")".
  // After it come the step back in generateParenthesis and its return.
  const root = fs.at(-3);
  assert.deepEqual([root?.line, v(root, 's'), v(root, 'open'), v(root, 'close')], [11, '""', '0', '0']);
  assert.equal(root?.view.st[')'], 'alt');
  assert.match(root?.cap.en ?? '', /no string starts with "\)"/);
  // Five branches are cut, none of them is ever entered.
  const cut = Object.entries(fs.at(-1)?.view.st ?? {}).filter(([, st]) => st === 'alt').map(([id]) => id);
  assert.deepEqual(cut.sort(), [')', '(((', '(()(', '()((', '())'].sort());
  // build's args are n, s, open, close, results: s comes second.
  assert.ok(!fs.some((fr) => fr.calls?.stack.some((c) => cut.some((id) => c.args.startsWith(`2, "${id}",`)))));
  const last = fs.at(-1);
  assert.equal(last?.line, 3);
  assert.equal(v(last, 'results'), '["(())", "()()"]');
});

test('n-queens: [0, 2, 4, 1, 3] comes first, [0, 4, 1] is the first dead end, 10 boards in all', () => {
  const fs = run('n-queens');
  const saves = fs.filter((fr) => fr.line === 8);
  assert.equal(saves.length, 10);
  assert.equal(v(saves[0], 'queens'), '[0, 2, 4, 1, 3]');
  // Row 1 steps into safe: (1, 1) is on the diagonal of (0, 0), and safe says false on its return line.
  const diag = fs.findIndex((fr) => fr.line === 17 && v(fr, 'c') === '1' && v(fr, 'r') === '1');
  assert.match(fs[diag]?.cap.en ?? '', /\(1, 1\) is on its diagonal/);
  assert.equal(fs[diag + 1]?.line, 18);
  assert.equal(fs[diag + 1]?.calls?.stack.at(-1)?.ret, 'false');
  // The key moment: row 3 under [0, 4, 1] has every column attacked, so the loop places nothing.
  const dead = fs.filter((fr) => fr.line === 10 && fr.view.board.attacked.length === 5);
  assert.equal(dead.length, 4);
  assert.equal(v(dead[0], 'queens'), '[0, 4, 1]');
  assert.equal(dead[0]?.view.board.row, 3);
  assert.deepEqual(dead[0]?.view.board.attacked, [0, 1, 2, 3, 4]);
  assert.match(dead[0]?.cap.en ?? '', /\[0, 4, 1\] leads nowhere/);
  // It comes after two boards are saved and before the third.
  const at = fs.indexOf(dead[0]!);
  assert.equal(fs.slice(0, at).filter((fr) => fr.line === 8).length, 2);
  // One placement per call below the root, each on the call line.
  assert.equal(fs.filter((fr) => fr.line === 12).length, 53);
  const last = fs.at(-1);
  assert.equal(last?.line, 3);
  assert.equal(last?.view.results.length, 10);
  assert.ok(last?.calls?.stack[0]?.ret?.startsWith('[["Q....", "..Q..", "....Q", ".Q...", "...Q."], '), 'returns the 10 boards');
});

test('n-queens-ii: (1, 1) has r - c = 0, already in diag; the counts add up to 10', () => {
  const fs = run('n-queens-ii');
  // The key moment: row 1 right after the queen at (0, 0), column 1 checked on its own step.
  const row1 = fs.find((fr) => fr.line === 8 && v(fr, 'r') === '1' && v(fr, 'c') === '1');
  assert.equal(v(row1, 'diag'), '{0}');
  assert.equal(row1?.view.r, 1);
  assert.match(row1?.cap.en ?? '', /1: r - c = 0 is in diag/);
  assert.deepEqual(row1?.view.board.attacked, [0, 1]);
  const first = fs.find((fr) => fr.line === 9 && v(fr, 'r') === '1');
  assert.equal(v(first, 'c'), '2', 'columns 0 and 1 are taken, 2 is the first free one');
  // The two full boards under (0, 0) each return 1 on the base case line.
  const ones = fs.filter((fr) => fr.line === 5 && fr.calls?.stack.at(-1)?.ret === '1');
  assert.equal(ones.length, 2);
  // Row 0 adds up what each of its columns returned: 2 boards start in each column.
  const root = fs.filter((fr) => fr.line === 9 && v(fr, 'r') === '0' && fr.calls?.back !== undefined).map((fr) => v(fr, 'count'));
  assert.deepEqual(root, ['2', '4', '6', '8', '10']);
  // The dead end under (0, 0): row 3 under (0, 0), (1, 4), (2, 1) has no free column and returns 0.
  const dead = fs.filter((fr) => fr.line === 7 && fr.view.board.attacked.length === 5);
  assert.equal(dead.length, 1);
  assert.equal(v(dead[0], 'cols'), '{0, 4, 1}');
  assert.equal(fs[fs.indexOf(dead[0]!) + 1]?.calls?.stack.at(-1)?.ret, '0');
  // The subtrees under (0, 1) to (0, 4) take one step each, on the return line, and name their dead ends.
  const skipped = fs.filter((fr) => fr.line === 11 && /steps are skipped/.test(fr.cap.en));
  assert.equal(skipped.length, 4);
  assert.deepEqual(
    skipped.map((fr) => fr.calls?.stack.at(-1)?.ret),
    ['2', '2', '2', '2'],
  );
  assert.ok(fs.length <= 100, `${fs.length} steps`);
  // The sets are passed down: back in row 1 they hold only the queen at (0, 0) again.
  const back = fs.find((fr, i) => i > fs.indexOf(first!) && fr.line === 9 && v(fr, 'r') === '1' && fr.calls?.back === undefined);
  assert.equal(v(back, 'cols'), '{0}');
  assert.equal(v(back, 'c'), '3');
  const last = fs.at(-1);
  assert.equal(last?.line, 1);
  assert.equal(last?.calls?.back, '10');
  assert.equal(last?.calls?.stack[0]?.ret, '10');
});
