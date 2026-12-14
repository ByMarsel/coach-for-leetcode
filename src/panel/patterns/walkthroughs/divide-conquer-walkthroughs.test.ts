// What each divide and conquer walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { W } from '../core.ts';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import treeTraversal from './by-pattern/tree-traversal.ts';
import { rowsEnd } from './orders-drawing.ts';

const SLUGS = [
  'convert-sorted-array-to-binary-search-tree',
  'construct-binary-tree-from-preorder-and-inorder-traversal',
  'construct-binary-tree-from-inorder-and-postorder-traversal',
  'sort-list',
  'construct-quad-tree',
  'powx-n',
];

const walkthrough = (slug: string) => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w;
};
const run = (slug: string): Frame<any>[] => walkthrough(slug).frames();
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];
// The x coordinates a drawing uses, to see that it stays inside the width.
const xs = (svg: string): number[] => [...svg.matchAll(/\b(?:x|cx|x1|x2)="(-?[\d.]+)"/g)].map((m) => Number(m[1]));

test('divide and conquer walkthroughs are in the registry in the card\'s order of problems; 105 is listed here only', () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf(SLUGS[0] ?? '');
  assert.deepEqual(slugs.slice(at, at + SLUGS.length), SLUGS);
  assert.ok(!treeTraversal.some((w) => w.slug === 'construct-binary-tree-from-preorder-and-inorder-traversal'));
  for (const w of WALKTHROUGHS.filter((x) => SLUGS.includes(x.slug))) assert.equal(w.pattern, 'divide-conquer', w.slug);
});

test('every divide and conquer drawing stays inside the width on every step', () => {
  for (const slug of SLUGS) {
    const w = walkthrough(slug);
    w.frames().forEach((fr, i) => {
      for (const lang of ['en', 'ru'] as const)
        for (const x of xs(w.render(fr.view, lang))) assert.ok(x >= 0 && x <= W, `${slug} step ${i + 1} (${lang}): x = ${x}`);
    });
  }
  assert.ok(rowsEnd(6) <= W, 'six cells of a traversal fit');
});

test('108: six values have two middles, the run takes the left one, 0, and the halves of 2 and 3 values still give a balanced tree', () => {
  const fs = run('convert-sorted-array-to-binary-search-tree');
  const first = fs.find((fr) => fr.line === 6);
  assert.equal(v(first, 'mid'), '2');
  assert.match(first?.cap.en ?? '', /two middles, 0 and 3; rounding down takes the left one/);
  assert.match(fs.find((fr) => fr.line === 7)?.cap.en ?? '', /2 values go left, 3 larger go right/);
  assert.match(fs.at(-1)?.cap.en ?? '', /\[0, -7, 8, none, -2, 3, 11\]/);
  // Every value becomes a node once, and every node has two calls below it: 6 nodes and 7 empty ranges.
  assert.equal(fs.filter((fr) => fr.line === 7).length, 6);
  assert.equal(fs.filter((fr) => fr.line === 5).length, 7);
});

test('105: next reads preorder once, left to right, and lands on 5 for the right side only after 7, 3, 4 are used', () => {
  const fs = run('construct-binary-tree-from-preorder-and-inorder-traversal');
  assert.deepEqual(fs.filter((fr) => fr.line === 8).map((fr) => v(fr, 'val')), ['1', '7', '3', '4', '5', '6']);
  const nexts = fs.map((fr) => Number(v(fr, 'next'))).filter((n) => !Number.isNaN(n));
  assert.ok(nexts.every((n, i) => i === 0 || n >= (nexts[i - 1] ?? 0)), 'next never moves back');
  const five = fs.find((fr) => fr.line === 8 && v(fr, 'val') === '5');
  assert.match(five?.cap.en ?? '', /1's left side \[7, 3, 4\] came first in preorder and is used up, so 5 is the root of the right side/);
  // 5 is first in its range [5, 6], so its left subtree is empty.
  assert.match(fs.find((fr) => fr.line === 10 && v(fr, 'val') === '5')?.cap.en ?? '', /= lo: nothing in the range is left of 5/);
});

test('106: postorder is read from the end, and the right subtree of 4 is built before the left one', () => {
  const fs = run('construct-binary-tree-from-inorder-and-postorder-traversal');
  assert.deepEqual(fs.filter((fr) => fr.line === 8).map((fr) => v(fr, 'val')), ['4', '2', '5', '7', '9', '8']);
  const firstChild = fs.find((fr) => (fr.calls?.stack.length ?? 0) === 3);
  assert.equal(firstChild?.calls?.stack.at(-1)?.args, '3, 5', 'the first call under the root builds the right range');
  const two = fs.find((fr) => fr.line === 8 && v(fr, 'val') === '2');
  assert.match(two?.cap.en ?? '', /Built left first, the range \[9, 8\] would have taken 2, which is not even in it/);
  assert.match(fs.find((fr) => fr.line === 8 && v(fr, 'val') === '9')?.cap.en ?? '', /4's right side \[2, 5, 7\] came off the end first/);
});

test('148: slow stops at 3 and the cut drops the link 3 → 5; in the last merge 8 joins without a comparison', () => {
  const fs = run('sort-list');
  const cut = fs.find((fr) => fr.line === 9);
  assert.equal(v(cut, 'slow'), '3');
  assert.match(cut?.cap.en ?? '', /the link 3 → 5 is gone, and the list falls apart into \[8, 3\] and \[5, 1\]/);
  assert.equal(cut?.view.segs['0-4']?.cut, 1);
  const last = fs.findLastIndex((fr) => fr.line === 15);
  const moves = fs.slice(last).filter((fr) => fr.line === 17).map((fr) => fr.cap.en.split(':')[0]);
  assert.deepEqual(moves, ['1 < 3', '3 ≤ 5', '5 < 8'], 'three comparisons for four nodes');
  assert.match(fs.slice(last).find((fr) => fr.line === 18)?.cap.en ?? '', /8 is larger than everything before it and joins whole, without a comparison/);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, '[1, 3, 5, 8]');
});

test('427: four leaves 1 join into one leaf, the top-right quarter with its 0 stays a node, 9 tree nodes in the end', () => {
  const fs = run('construct-quad-tree');
  const joins = fs.filter((fr) => fr.line === 12);
  assert.equal(joins.length, 3, 'top-left, bottom-left and bottom-right join');
  assert.equal(joins[0]?.view.dropping.length, 4);
  assert.match(joins[0]?.cap.en ?? '', /four equal leaves join into one, and the whole 2×2 square is a single leaf 1/);
  assert.match(fs.find((fr) => fr.line === 11 && /differ/.test(fr.cap.en))?.cap.en ?? '', /0, 1, 1, 1/);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, 'node');
  assert.match(fs.at(-1)?.cap.en ?? '', /9 tree nodes instead of 16 cells/);
  // After the join the four small leaves are gone from the tree.
  const after = fs[fs.indexOf(joins[0] as Frame<any>) + 1];
  assert.equal(after?.view.dropping.length, 0);
  const topLeft = after?.view.nodes.find((n: { r: number; c: number; size: number }) => n.r === 0 && n.c === 0 && n.size === 2);
  assert.equal(topLeft?.kind, 'leaf');
  assert.deepEqual(topLeft?.kids, []);
});

test('50: one call of power per halving, 13 → 6 → 3 → 1 → 0, and x^3 is worked out once and squared', () => {
  const fs = run('powx-n');
  const ns = new Map<number, string>();
  for (const fr of fs) for (const c of fr.calls?.stack ?? []) if (c.fn === 'power') ns.set(c.id, c.args);
  assert.deepEqual([...ns.values()], ['13', '6', '3', '1', '0']);
  const six = fs.find((fr) => fr.line === 10);
  assert.equal(v(six, 'half'), '8');
  assert.match(six?.cap.en ?? '', /2\^3 was worked out once and used twice/);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, String(2 ** -13));
});
