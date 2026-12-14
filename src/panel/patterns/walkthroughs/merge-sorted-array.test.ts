import { test } from 'node:test';
import assert from 'node:assert/strict';
import mergeSortedArray from './merge-sorted-array.ts';

const frames = mergeSortedArray.frames();

test('merge-sorted-array: [2, 5, 8, _, _, _] and [1, 6, 9] end as [1, 2, 5, 6, 8, 9]', () => {
  assert.deepEqual(frames.at(-1)?.view.nums1, [1, 2, 5, 6, 8, 9]);
});

test('merge-sorted-array: every write shows which number came from where', () => {
  const writes = frames.map((fr, k) => ({ fr, k })).filter(({ fr }) => fr.line === 6 || fr.line === 9);
  // Six cells to fill, one number each: 9, 8, 6, 5, 2, 1.
  assert.equal(writes.length, 6);
  assert.deepEqual(
    writes.map(({ fr }) => fr.view.move?.from),
    ['nums2', 'nums1', 'nums2', 'nums1', 'nums1', 'nums2'],
  );
  for (const { fr, k } of writes) {
    const move = fr.view.move;
    assert.ok(move, `step ${k + 1}: no move`);
    const before = frames[k - 1]?.view.nums1 ?? [];
    const source = move.from === 'nums1' ? before[move.at] : [1, 6, 9][move.at];
    // The number lands at write, and only that cell changes.
    assert.equal(move.to, fr.view.write);
    assert.equal(fr.view.nums1[move.to], source);
    fr.view.nums1.forEach((v, c) => {
      if (c !== move.to) assert.equal(v, before[c], `step ${k + 1}: cell ${c} changed`);
    });
    // write never lands on a number of nums1 that is still to be placed.
    assert.ok(move.to > fr.view.i, `step ${k + 1}: write ${move.to}, i ${fr.view.i}`);
    // The written cell and the source are marked, and the arrow is drawn.
    assert.equal(fr.view.s1[move.to], 'alt');
    assert.equal((move.from === 'nums1' ? fr.view.s1 : fr.view.s2)[move.at], 'cur');
    assert.match(mergeSortedArray.render(fr.view, 'en'), /class="ed-alt"/);
  }
  for (const fr of frames) if (fr.line !== 6 && fr.line !== 9) assert.equal(fr.view.move, null);
});

test('merge-sorted-array: the run takes both branches and the one where nums1 is used up', () => {
  const caps = frames.filter((fr) => fr.line === 5).map((fr) => fr.cap.en);
  assert.ok(caps.some((c) => c.startsWith('8 > 6')));
  assert.ok(caps.some((c) => c.startsWith('8 is not greater than 9')));
  assert.ok(caps.some((c) => c.startsWith('i = -1')));
});
