// What the DFS walkthroughs of 100, 226 and 101 have to show on their runs, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import sameTree from './same-tree.ts';
import invertBinaryTree from './invert-binary-tree.ts';
import symmetricTree from './symmetric-tree.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('same-tree: every value compared is equal, and false starts at the pair (4, none) under 6', () => {
  const fs = sameTree.frames();
  // The value check never fails: every pair of nodes that reaches it holds equal values.
  assert.ok(!fs.some((fr) => fr.line === 6), 'a value comparison failed');
  const pairs = fs.filter((fr) => fr.line === 5).map((fr) => `${v(fr, 'p')}=${v(fr, 'q')}`);
  assert.deepEqual(pairs, ['5=5', '8=8', '6=6']);
  // The first false: p is 4, q is none.
  const first = fs.findIndex((fr) => fr.line === 4);
  assert.equal(v(fs[first], 'p'), '4');
  assert.equal(v(fs[first], 'q'), 'none');
  assert.match(fs[first - 1]?.cap.en ?? '', /Only q is none: in p, 6 has 4 on its left, in q the left of 6 is empty — there 4 hangs on the right/);
  // It goes straight up: 6 returns false without comparing its right subtrees, then the root passes it on.
  assert.deepEqual(
    fs.slice(first + 1).map((fr) => fr.line),
    [7, 8, 9],
  );
  assert.match(fs[first + 2]?.cap.en ?? '', /never compared/);
  // The right children of 6 never meet: no call ever gets q = 4.
  assert.ok(!fs.some((fr) => v(fr, 'q') === '4'), 'the right subtrees of 6 were compared');
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, 'false');
});

test('invert-binary-tree: children swap only after both subtrees are mirrored, and the root moves 2 with 4 and 1', () => {
  const fs = invertBinaryTree.frames();
  // Post-order: the swaps go 1, 4, 2, 8, 9 and the root 6 last.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'node')),
    ['1', '4', '2', '8', '9', '6'],
  );
  const rootSwap = fs.findLast((fr) => fr.line === 5);
  // Before the root swaps, 2 already has 4 on the left and 1 on the right.
  const before = fs[fs.indexOf(rootSwap as Frame<any>) - 1];
  assert.deepEqual(before?.view.kids[1], { left: 4, right: 3 });
  assert.match(rootSwap?.cap.en ?? '', /2 moves right and takes 4 and 1 along/);
  // The swap step shows the node's children already traded.
  assert.deepEqual(rootSwap?.view.kids[0], { left: 2, right: 1 });
  assert.match(fs.at(-1)?.cap.en ?? '', /read 1, 2, 4, 6, 9, 8 and now reads 8, 9, 6, 4, 2, 1/);
});

test('symmetric-tree: the outer pair crosses to the far sides and matches, the inner pair 7 and 9 does not', () => {
  const fs = symmetricTree.frames();
  // mirror compares 6 with 6, then the far left 5 with the far right 5, never 5 with the 9 in the same place under the other 6.
  const entered = fs.filter((fr) => fr.line === 4).map((fr) => `${v(fr, 'a')},${v(fr, 'b')}`);
  assert.deepEqual(entered.filter((x) => !x.includes('none')), ['6,6', '5,5', '7,9']);
  assert.ok(!entered.includes('5,9'), '5 was compared with the node in the same place on the other side');
  const outer = fs.find((fr) => fr.line === 8 && /far left/.test(fr.cap.en));
  assert.match(outer?.cap.en ?? '', /5 on the far left with 5 on the far right — not with the 9 right across/);
  // The outer pair returns true before the inner pair is looked at.
  const outerBack = fs.findIndex((fr) => fr.line === 8 && v(fr, 'a') === '6' && fr.calls?.back === 'true');
  const innerFail = fs.findIndex((fr) => fr.line === 7);
  assert.ok(outerBack > 0 && innerFail > outerBack);
  assert.equal(v(fs[innerFail], 'a'), '7');
  assert.equal(v(fs[innerFail], 'b'), '9');
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, 'false');
});
