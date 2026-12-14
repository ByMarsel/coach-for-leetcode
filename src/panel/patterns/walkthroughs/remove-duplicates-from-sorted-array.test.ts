import { test } from 'node:test';
import assert from 'node:assert/strict';
import removeDuplicates from './remove-duplicates-from-sorted-array.ts';

const frames = removeDuplicates.frames();
const vars = (i: number): Map<string, string> => new Map(frames[i]?.vars);

test('remove-duplicates: [1, 1, 2, 3, 3, 3, 5] returns 4 with [1, 2, 3, 5] at the start', () => {
  const last = frames.at(-1);
  assert.equal(last?.line, 6);
  assert.equal(vars(frames.length - 1).get('write'), '4');
  assert.deepEqual(last?.view.nums.slice(0, 4), [1, 2, 3, 5]);
});

test('remove-duplicates: every number read is compared with the last one written, and the arc says = or ≠', () => {
  const compares = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 3);
  // read visits indices 1..6: one comparison each.
  assert.equal(compares.length, 6);
  for (const { fr, i } of compares) {
    const v = vars(i);
    const write = Number(v.get('write'));
    const read = Number(v.get('read'));
    assert.deepEqual(fr.view.compare, [write - 1, read], `step ${i + 1}`);
    const same = v.get('nums[read]') === v.get('nums[write - 1]');
    const svg = removeDuplicates.render(fr.view, 'en');
    assert.match(svg, /class="ed-cur"/, `step ${i + 1}: no arc`);
    assert.ok(svg.includes(`${v.get('nums[read]')} ${same ? '=' : '≠'} ${v.get('nums[write - 1]')}`), `step ${i + 1}: arc label`);
    // A repeat goes straight back to the loop; a new number is written on the next step.
    const next = frames[i + 1]?.line;
    assert.equal(next, same ? 2 : 4, `step ${i + 1}: after ${same ? 'a repeat' : 'a new number'}`);
    assert.match(fr.cap.en, same ? /a repeat, skip it/ : /is new, write it/, `step ${i + 1}: caption`);
  }
  // Three repeats skipped (1, 3, 3), three new numbers written (2, 3, 5).
  assert.equal(compares.filter(({ i }) => frames[i + 1]?.line === 2).length, 3);
  for (const fr of frames) if (fr.line !== 3) assert.equal(fr.view.compare, null);
});

test('remove-duplicates: each write copies nums[read] into nums[write] and marks only that cell', () => {
  const writes = frames.map((fr, i) => ({ fr, i })).filter(({ fr }) => fr.line === 4);
  assert.equal(writes.length, 3);
  for (const { fr, i } of writes) {
    const before = frames[i - 1]?.view.nums ?? [];
    const pair = fr.view.copy;
    assert.ok(pair, `step ${i + 1}: no arrow`);
    const [read, write] = pair;
    // The write covers a cell already read, never one still to be read.
    assert.ok(write <= read, `step ${i + 1}: write ${write}, read ${read}`);
    assert.equal(fr.view.nums[write], before[read]);
    fr.view.nums.forEach((v, k) => {
      if (k !== write) assert.equal(v, before[k], `step ${i + 1}: cell ${k} changed`);
    });
    assert.deepEqual(
      fr.view.states.flatMap((s, k) => (s === 'alt' ? [k] : [])),
      [write],
    );
    assert.match(removeDuplicates.render(fr.view, 'en'), /class="ed-alt"[^>]*marker-end/);
  }
  for (const fr of frames) if (fr.line !== 4) assert.equal(fr.view.copy, null);
});
