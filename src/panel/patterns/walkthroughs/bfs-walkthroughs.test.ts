// What each breadth-first search walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import { buildTree, levelsOf, nodeX } from './level-tree-drawing.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test("breadth-first search walkthroughs are in the registry in the card's order of problems", () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('average-of-levels-in-binary-tree');
  assert.deepEqual(slugs.slice(at, at + 11), [
    'average-of-levels-in-binary-tree',
    'binary-tree-level-order-traversal',
    'binary-tree-right-side-view',
    'rotting-oranges',
    'shortest-path-in-binary-matrix',
    'keys-and-rooms',
    'populating-next-right-pointers-in-each-node-ii',
    'binary-tree-zigzag-level-order-traversal',
    'snakes-and-ladders',
    'minimum-genetic-mutation',
    'word-ladder',
  ]);
});

test('buildTree reads level order with none for a missing child and leaves a gap where it is', () => {
  // 5 has children 3 and 8; 3 has only a right child, 6; the children of a missing node are not listed.
  const t = buildTree([5, 3, 8, null, 6, null, null, 1]);
  assert.deepEqual(levelsOf(t), [[5], [3, 8], [6], [1]]);
  assert.equal(t.depth, 4);
  const [root, three, eight, six] = t.nodes;
  assert.equal(root?.left, 1);
  assert.equal(three?.left, null);
  assert.equal(three?.right, 3);
  assert.equal(eight?.left, null);
  assert.equal(six?.slot, 1, '6 is the right child of the leftmost node');
  assert.ok(three && six && nodeX(six) > nodeX(three), 'a right child is drawn right of its parent');
  assert.deepEqual(buildTree([]).nodes, []);
});

test('average-of-levels-in-binary-tree: the queue outgrows level 1, whose sum is still divided by size = 2: [5, 5.5, 6]', () => {
  const fs = run('average-of-levels-in-binary-tree');
  const over = fs.findIndex((fr) => fr.line === 12 && /but size = 2/.test(fr.cap.en));
  assert.ok(over > 0, 'no step where the queue holds more than the level');
  assert.equal(v(fs[over], 'queue'), '[8, 2, 6]');
  assert.equal(v(fs[over], 'size'), '2');
  // The drawing still reads level 1, so 8 shows as this level and 2, 6 as the next.
  assert.equal(fs[over]?.view.level, 1);
  const avg = fs.find((fr) => fr.line === 13 && /11 \/ 2 = 5\.5/.test(fr.cap.en));
  assert.ok(avg, 'no step averaging level 1');
  assert.equal(v(avg, 'queue'), '[2, 6, 10]', 'three nodes are queued when level 1 is divided by 2');
  assert.match(avg?.cap.en ?? '', /Divide by size, not by the 3 nodes/);
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.equal(v(last, 'result'), '[5, 5.5, 6]');
});

test('binary-tree-level-order-traversal: two levels share the queue, size ends level 1 after 9; levels mix parents', () => {
  const fs = run('binary-tree-level-order-traversal');
  assert.equal(fs[0]?.line, 1, 'starts by checking root against none');
  assert.equal(fs[1]?.line, 3, 'the root is not none: return [] is skipped');
  const mixed = fs.find((fr) => fr.line === 12 && /two levels/.test(fr.cap.en));
  assert.equal(v(mixed, 'queue'), '[9, 1]');
  assert.equal(v(mixed, 'size'), '2');
  assert.equal(v(mixed, 'i'), '1');
  assert.match(mixed?.cap.en ?? '', /ends the loop after 9/);
  // Two queued levels are drawn apart: 9 as this level, 1 as the next.
  assert.equal(mixed?.view.level, 1);
  const cousins = fs.filter((fr) => fr.line === 6 && /different parents/.test(fr.cap.en)).map((fr) => v(fr, 'queue'));
  assert.deepEqual(cousins, ['[1, 6, 12]', '[3, 8]']);
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.equal(v(last, 'result'), '[[7], [4, 9], [1, 6, 12], [3, 8]]');
});

test('binary-tree-right-side-view: 8 from the left subtree is seen once the right edge 6 → 9 → 11 ends: [6, 9, 11, 8]', () => {
  const fs = run('binary-tree-right-side-view');
  const added = fs.filter((fr) => fr.line === 10).map((fr) => v(fr, 'node'));
  assert.deepEqual(added, ['6', '9', '11', '8']);
  const deep = fs.find((fr) => fr.line === 10 && v(fr, 'node') === '8');
  assert.match(deep?.cap.en ?? '', /left subtree\. The right edge 6 → 9 → 11 ended/);
  // Every node taken before the last one of its level is hidden: i < size there.
  const hidden = fs.filter((fr) => fr.line === 9 && /not last/.test(fr.cap.en)).map((fr) => v(fr, 'node'));
  assert.deepEqual(hidden, ['2', '5', '4']);
  const last = fs.at(-1);
  assert.equal(last?.line, 15);
  assert.equal(v(last, 'result'), '[6, 9, 11, 8]');
});

test('populating-next-right-pointers-in-each-node-ii: 4.next jumps the gap to 8, a child of another parent; 9 ignores 1 at the front', () => {
  const fs = run('populating-next-right-pointers-in-each-node-ii');
  const sets = fs.filter((fr) => fr.line === 9).map((fr) => `${v(fr, 'node')}→${v(fr, 'node.next')}`);
  assert.deepEqual(sets, ['2→9', '1→4', '4→8']);
  const gap = fs.find((fr) => fr.line === 9 && v(fr, 'node') === '4');
  assert.match(gap?.cap.en ?? '', /8 is a child of 9, not of 2/);
  assert.equal(v(gap, 'queue'), '[8]', 'the front of the queue is the cousin');
  // The last node of level 1 sees the next level at the front and leaves next as none.
  const end = fs.find((fr) => fr.line === 8 && v(fr, 'node') === '9');
  assert.equal(v(end, 'i'), v(end, 'size'));
  assert.equal(v(end, 'queue'), '[1, 4]');
  assert.equal(v(end, 'node.next'), 'none');
  assert.equal(fs[fs.indexOf(end as Frame<any>) + 1]?.line, 10, 'no next is set for 9');
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.match(last?.cap.en ?? '', /6 → none; 2 → 9 → none; 1 → 4 → 8 → none/);
});

test('binary-tree-zigzag-level-order-traversal: on level 1 addFront puts 9 before 4 while the queue still goes left to right', () => {
  const fs = run('binary-tree-zigzag-level-order-traversal');
  const front = fs.filter((fr) => fr.line === 14);
  assert.deepEqual(front.map((fr) => v(fr, 'level')), ['[4]', '[9, 4]'], 'addFront runs on level 1 only');
  const turn = front[1];
  assert.equal(v(turn, 'leftToRight'), 'false');
  assert.match(turn?.cap.en ?? '', /9 goes in front of 4/);
  // Children are still queued left first: 5 (from 4), then 1 and 11 (from 9).
  const queued = fs.filter((fr) => fr.line === 16).map((fr) => v(fr, 'queue')?.replace(/^\[|\]$/g, '').split(', ').at(-1));
  assert.deepEqual(queued, ['4', '9', '5', '1', '11']);
  assert.ok(fs.filter((fr) => fr.line === 12).every((fr) => v(fr, 'leftToRight') === 'true'), 'addBack only on left-to-right levels');
  assert.equal(v(fs.at(-1), 'result'), '[[7], [9, 4], [5, 1, 11]]');
  assert.equal(fs.at(-1)?.line, 19);
});

test('rotting-oranges: both rotten oranges start in the queue at minute 0, the waves meet, 3 minutes with no extra one', () => {
  const fs = run('rotting-oranges');
  assert.equal(v(fs[0], 'queue'), '[(0, 0), (2, 3)]');
  assert.match(fs[0]?.cap.en ?? '', /both start at minute 0/);
  // Each round takes exactly the cells rotted the minute before: 2, then 3, then 3.
  assert.deepEqual(
    fs.filter((fr) => fr.line === 5).map((fr) => /Take exactly (\d+)/.exec(fr.cap.en)?.[1]),
    ['2', '3', '3'],
  );
  const met = fs.filter((fr) => fr.line === 7 && /already spoiled by the wave/.test(fr.cap.en));
  assert.deepEqual(met.map((fr) => [v(fr, 'r'), v(fr, 'c')]), [['0', '2'], ['1', '2']], 'the two waves meet at (0, 2) and (1, 2)');
  const stop = fs.findLast((fr) => fr.line === 4);
  assert.equal(v(stop, 'fresh'), '0');
  assert.equal(v(stop, 'queue'), '[(2, 1)]', 'the last orange is still queued when the loop stops');
  assert.match(stop?.cap.en ?? '', /no extra minute/);
  const last = fs.at(-1);
  assert.equal(last?.line, 14);
  assert.equal(v(last, 'minutes'), '3');
  assert.deepEqual(last?.view.minute, [[0, 1, 2, null], [1, null, 2, 1], [2, 3, null, 0]]);
});

test('shortest-path-in-binary-matrix: the start counts as 1, the path squeezes diagonally from (1, 1) to (2, 2), 4 cells', () => {
  const fs = run('shortest-path-in-binary-matrix');
  const start = fs.find((fr) => fr.line === 4);
  assert.match(v(start, 'dist') ?? '', /^\[\[1, /);
  const squeeze = fs.find((fr) => fr.line === 10 && v(fr, 'r') === '1' && v(fr, 'c') === '1');
  assert.equal(v(squeeze, 'nr'), '2');
  assert.equal(v(squeeze, 'nc'), '2');
  assert.match(squeeze?.cap.en ?? '', /between the walls \(1, 2\) and \(2, 1\): no straight step/);
  assert.deepEqual(squeeze?.view.move, [1, 1, 2, 2]);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.deepEqual(last?.view.path, [[0, 0], [1, 1], [2, 2], [3, 3]]);
  assert.match(last?.cap.en ?? '', /^Return 4: \(0, 0\) → \(1, 1\) → \(2, 2\) → \(3, 3\), 4 cells/);
});

test('keys-and-rooms: a key to a room already marked is skipped, and rooms 2 and 4 stay locked: false', () => {
  const fs = run('keys-and-rooms');
  const skips = fs.filter((fr) => fr.line === 6 && /Skip$/.test(fr.cap.en));
  assert.deepEqual(skips.map((fr) => [v(fr, 'room'), v(fr, 'key')]), [['1', '3'], ['1', '0']]);
  assert.match(skips[0]?.cap.en ?? '', /its key was found earlier/);
  // Room 3 was queued but not searched yet when room 1's key to it turns up.
  assert.equal(v(skips[0], 'queue'), '[3]');
  assert.deepEqual(fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'room')), ['0', '1', '3']);
  const last = fs.at(-1);
  assert.equal(last?.line, 9);
  assert.equal(v(last, 'visited'), '{0, 1, 3}');
  assert.match(last?.cap.en ?? '', /return false\. Rooms 2 and 4 hold each other's keys/);
  assert.deepEqual(last?.view.states, ['done', 'done', 'out', 'done', 'out']);
});

test('snakes-and-ladders: rolling 1 onto 2 queues 11, never 2; the snake to 4 is skipped; 16 is 2 moves away', () => {
  const fs = run('snakes-and-ladders');
  const lift = fs.findIndex((fr) => fr.line === 5 && /ladder lifts you to 11/.test(fr.cap.en));
  assert.ok(lift > 0, 'no step for the ladder');
  assert.equal(v(fs[lift], 'square'), '1');
  assert.equal(v(fs[lift], 'next'), '11');
  assert.equal(fs[lift + 1]?.line, 9);
  assert.match(v(fs[lift + 1], 'dist') ?? '', /\b11: 1\b/);
  for (const fr of fs) {
    assert.doesNotMatch(v(fr, 'dist') ?? '', /[{ ]2: /, 'square 2 never gets a distance');
    assert.doesNotMatch(v(fr, 'queue') ?? '', /\b2\b/, 'square 2 is never queued');
  }
  const snake = fs.findIndex((fr) => fr.line === 5 && /snake takes you down to 4/.test(fr.cap.en));
  assert.equal(v(fs[snake], 'square'), '11');
  assert.equal(fs[snake + 1]?.line, 8);
  assert.match(fs[snake + 1]?.cap.en ?? '', /4 was already reached in 1 move: skip/);
  const last = fs.at(-1);
  assert.equal(last?.line, 7);
  assert.equal(last?.view.answer, 2);
  assert.equal(v(last, 'next'), '16');
});

test('minimum-genetic-mutation: the end gene is in the bank but 2 letters from the start, so it takes 2 mutations', () => {
  const fs = run('minimum-genetic-mutation');
  const first = fs.findIndex((fr) => fr.line === 8 && v(fr, 'gene') === 'AAGCTTCA');
  assert.equal(v(fs[first], 'cur'), 'AAGGTTCC', 'the end gene is first checked against the start');
  assert.match(fs[first]?.cap.en ?? '', /is in the bank but 2 letters from AAGGTTCC \(positions 4 and 8\): not one mutation/);
  assert.notEqual(fs[first + 1]?.line, 9, 'it is not given a distance');
  const reached = fs.findIndex((fr) => fr.line === 9 && v(fr, 'gene') === 'AAGCTTCA');
  assert.equal(v(fs[reached], 'cur'), 'AAGGTTCA', 'reached from the middle gene');
  assert.match(v(fs[reached], 'dist') ?? '', /AAGCTTCA: 2/);
  const last = fs.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(last?.view.answer, 2);
  assert.match(last?.cap.en ?? '', /AAGGTTCC → AAGGTTCA → AAGCTTCA/);
});

test('word-ladder: pat is queued once, by pit; sat on the same level finds it gone; the answer counts 4 words', () => {
  const fs = run('word-ladder');
  const queued = fs.filter((fr) => fr.line === 14 && v(fr, 'next') === 'pat');
  assert.equal(queued.length, 1, 'pat is queued once');
  assert.equal(v(queued[0], 'word'), 'pit');
  const skip = fs.find((fr) => fr.line === 12 && v(fr, 'word') === 'sat' && v(fr, 'next') === 'pat');
  assert.ok(skip, 'sat never looks at pat');
  assert.equal(v(skip, 'steps'), '2', 'sat and pit are on one level');
  assert.doesNotMatch(v(skip, 'wordSet') ?? '', /\bpat\b/);
  assert.match(skip?.cap.en ?? '', /pit, on this same level, already queued it and took it out/);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(v(last, 'steps'), '3');
  assert.equal(last?.view.answer, 4);
  assert.match(last?.cap.en ?? '', /sit → pit → pat → pan, which is 3 moves/);
});
