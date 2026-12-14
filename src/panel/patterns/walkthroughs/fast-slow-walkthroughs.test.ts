// What each fast and slow pointers walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import { stepsRu } from './loop-drawing.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test("fast and slow pointers walkthroughs are in the registry in the card's order of problems", () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('linked-list-cycle');
  assert.deepEqual(slugs.slice(at, at + 7), [
    'linked-list-cycle',
    'middle-of-the-linked-list',
    'happy-number',
    'linked-list-cycle-ii',
    'find-the-duplicate-number',
    'remove-nth-node-from-end-of-list',
    'rotate-list',
  ]);
});

test('stepsRu agrees the word with the number', () => {
  assert.deepEqual([1, 2, 4, 5, 11, 12, 21, 22, 25].map(stepsRu), ['1 шаг', '2 шага', '4 шага', '5 шагов', '11 шагов', '12 шагов', '21 шаг', '22 шага', '25 шагов']);
});

test('linked-list-cycle: on the loop fast is 3, 2, then 1 step behind slow, and lands on it at 8', () => {
  const fs = run('linked-list-cycle');
  const gaps = fs.filter((fr) => fr.line === 6 && /behind slow/.test(fr.cap.en)).map((fr) => Number(/(\d) steps? behind/.exec(fr.cap.en)?.[1]));
  assert.deepEqual(gaps, [3, 2, 1]);
  const meet = fs.find((fr) => fr.line === 6 && fr.view.met);
  assert.equal(v(meet, 'slow'), '8');
  assert.equal(v(meet, 'fast'), '8');
  // slow lands on fast's node 1 before fast moves: that is said, and it is not a meeting.
  const early = fs.find((fr) => fr.line === 4 && v(fr, 'slow') === v(fr, 'fast'));
  assert.match(early?.cap.en ?? '', /compared only after fast moves/);
  assert.equal(early?.view.met, false);
  assert.equal(fs.at(-1)?.line, 7);
  assert.equal(fs.at(-1)?.view.answer, true);
});

test('middle-of-the-linked-list: eight nodes, fast steps off onto none, slow returns 9, the second middle', () => {
  const fs = run('middle-of-the-linked-list');
  const stop = fs.find((fr) => fr.line === 3 && v(fr, 'fast') === 'none');
  assert.ok(stop, 'fast never becomes none');
  assert.equal(fs.filter((fr) => fr.line === 4).length, 4, 'n / 2 rounds');
  const last = fs.at(-1);
  assert.equal(v(last, 'slow'), '9');
  assert.match(last?.cap.en ?? '', /the second.*would have left slow on 4/);
});

test('happy-number: 7 → 49 → 97 → 130 → 10 → 1, fast waits on 1 → 1 until slow comes, and the answer is true', () => {
  const fs = run('happy-number');
  assert.equal(v(fs[1], 'fast'), '49', 'fast starts one step ahead');
  const waits = fs.filter((fr) => fr.line === 5 && v(fr, 'fast') === '1' && fr.view.moved.every(([a, b]: number[]) => a === 5 && b === 5));
  assert.equal(waits.length, 3, 'fast walks 1 → 1 three times');
  assert.match(waits[0]?.cap.en ?? '', /a loop of length one/);
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4).map((fr) => v(fr, 'slow')),
    ['49', '97', '130', '10', '1'],
  );
  assert.match(fs.find((fr) => fr.line === 5 && v(fr, 'fast') === '130')?.cap.en ?? '', /4² \+ 9² = 97, then 9² \+ 7² = 130/);
  const last = fs.at(-1);
  assert.equal(last?.view.answer, true);
  assert.match(last?.cap.en ?? '', /4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4/);
});

test('linked-list-cycle-ii: they meet on 1, inside the loop; slow goes back to 2 and both reach 5, the start, after 3 steps', () => {
  const fs = run('linked-list-cycle-ii');
  const meet = fs.find((fr) => fr.line === 6 && fr.view.met);
  assert.equal(v(meet, 'slow'), '1');
  const back = fs.find((fr) => fr.line === 7);
  assert.equal(v(back, 'slow'), '2');
  assert.match(back?.cap.en ?? '', /The head is 3 steps from the loop's start, and 1, going round, is 3 steps from it too/);
  assert.equal(fs.filter((fr) => fr.line === 9).length, 3);
  // Before the start they never share a node in the second loop.
  const second = fs.slice(fs.indexOf(back as Frame<any>));
  assert.ok(second.filter((fr) => fr.line === 8 && !fr.view.met).every((fr) => v(fr, 'slow') !== v(fr, 'fast')));
  assert.equal(fs.at(-1)?.line, 11);
  assert.equal(fs.at(-1)?.view.answer, 3);
});

test('find-the-duplicate-number: index 0 is the head, they meet on 5, and the last step pairs the cells nums[6] and nums[4], both 1', () => {
  const fs = run('find-the-duplicate-number');
  assert.match(fs[0]?.cap.en ?? '', /No cell holds 0/);
  const meet = fs.find((fr) => fr.line === 3 && fr.view.met);
  assert.equal(v(meet, 'slow'), '5');
  const pair = fs.findIndex((fr) => fr.view.dup.length > 0);
  assert.equal(fs[pair]?.line, 9);
  assert.deepEqual(fs[pair]?.view.dup, [6, 4]);
  assert.match(fs[pair]?.cap.en ?? '', /nums\[6\] and nums\[4\], both hold 1/);
  assert.equal(fs[pair - 1]?.line, 8);
  assert.equal(v(fs[pair - 1], 'slow'), '1', 'slow came to 1 from the tail first');
  assert.equal(fs.at(-1)?.view.answer, 1);
});

test('remove-nth-node-from-end-of-list: n = 4 is the whole length, slow never leaves dummy and dummy.next skips the head', () => {
  const fs = run('remove-nth-node-from-end-of-list');
  assert.ok(fs.every((fr) => [undefined, '–', 'dummy'].includes(v(fr, 'slow'))), 'slow moves');
  assert.ok(!fs.some((fr) => fr.line === 7), 'the both-move loop runs');
  const cut = fs.find((fr) => fr.line === 9);
  assert.equal(cut?.view.removed, 1, 'the head is removed');
  assert.equal(cut?.view.next[0], 2, 'dummy.next is 3');
  assert.match(fs.find((fr) => fr.line === 6)?.cap.en ?? '', /is the head itself/);
  assert.match(fs.at(-1)?.cap.en ?? '', /not head: head is still the removed 7\. The list is 3 → 8 → 2$/);
});

test('rotate-list: 5 nodes counted, k = 7 becomes 2, the ring 4 → 3 is closed and cut after 1: 6 → 4 → 3 → 8 → 1', () => {
  const fs = run('rotate-list');
  const mod = fs.find((fr) => fr.line === 8);
  assert.equal(v(mod, 'k'), '2');
  assert.equal(v(mod, 'length'), '5');
  assert.match(mod?.cap.en ?? '', /7 mod 5 = 2/);
  const ring = fs.find((fr) => fr.line === 16);
  assert.ok(!ring?.view.next.includes(null), 'the list is a ring after fast.next = head');
  assert.equal(ring?.view.next[4], 0, '4 → 3');
  const head = fs.find((fr) => fr.line === 17);
  assert.deepEqual(head?.view.order, [3, 4, 0, 1, 2], 'the ring is drawn from the new head 6');
  const cut = fs.find((fr) => fr.line === 18);
  assert.equal(cut?.view.next[2], null, '1 → none');
  assert.equal(v(cut, 'slow'), '1');
  assert.match(fs.at(-1)?.cap.en ?? '', /6 → 4 → 3 → 8 → 1/);
});
