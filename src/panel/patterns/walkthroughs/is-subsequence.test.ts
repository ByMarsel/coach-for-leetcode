import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICE } from '../problems.ts';
import isSubsequence, { bruteForce, greedy, SWAPPED } from './is-subsequence.ts';

const frames = isSubsequence.frames();
const last = frames.at(-1);

test('is-subsequence: practised on the card’s two-arrays run', () => {
  assert.equal(PRACTICE.find((pr) => pr.slug === 'is-subsequence' && pr.pattern === 'two-pointers')?.variant, 'two-seq');
});

test('is-subsequence: "cat" in "chart" is true, "tac" in "chart" is false, by the greedy walk and by brute force', () => {
  assert.equal(last?.line, 7);
  assert.equal(last?.view.answer, true);
  assert.equal(greedy('cat', 'chart'), true);
  assert.equal(bruteForce('cat', 'chart'), true);
  assert.equal(SWAPPED, 'tac');
  assert.equal(greedy(SWAPPED, 'chart'), false);
  assert.equal(bruteForce(SWAPPED, 'chart'), false);
});

test('is-subsequence: greedy agrees with brute force on every short string over a small alphabet', () => {
  const words = (n: number): string[] => (n === 0 ? [''] : words(n - 1).flatMap((w) => ['a', 'b', 'c'].map((c) => w + c)));
  const all = [0, 1, 2, 3, 4].flatMap(words);
  for (const s of all.filter((w) => w.length <= 3)) for (const t of all) assert.equal(greedy(s, t), bruteForce(s, t), `${s} in ${t}`);
});

test('is-subsequence: the last line about "tac" holds — the only "t" in "chart" is its last letter', () => {
  assert.equal('chart'.indexOf('t'), 'chart'.length - 1);
  assert.equal('chart'.lastIndexOf('t'), 'chart'.length - 1);
  assert.match(last?.cap.en ?? '', /With "tac" it would be false/);
  assert.match(last?.cap.ru ?? '', /Для «tac» было бы false/);
});

test('is-subsequence: j moves every pass of the loop, i only right after a match', () => {
  let i = 0;
  let j = 0;
  frames.forEach((fr, k) => {
    const v = fr.view;
    if (fr.line === 5) {
      assert.equal(frames[k - 1]?.line, 4, `step ${k + 1}: i moves without a comparison`);
      assert.match(frames[k - 1]?.cap.en ?? '', /the same letter/);
      i++;
    }
    if (fr.line === 6) j++;
    assert.equal(v.i, i, `step ${k + 1}: i`);
    assert.equal(v.j, k === 0 ? null : j, `step ${k + 1}: j`);
  });
  // Five letters in t: j passes each one once.
  assert.equal(frames.filter((fr) => fr.line === 6).length, 5);
  assert.equal(frames.filter((fr) => fr.line === 5).length, 3);
});

test('is-subsequence: matched letters are marked in both strings and joined by a line', () => {
  assert.deepEqual(last?.view.pairs, [
    [0, 0],
    [1, 2],
    [2, 4],
  ]);
  assert.deepEqual(last?.view.s, ['done', 'done', 'done']);
  assert.deepEqual(last?.view.t, ['done', 'out', 'done', 'out', 'done']);
  for (const fr of frames) {
    const v = fr.view;
    // A marked letter has exactly one partner, and the pairs keep their order.
    assert.equal(v.s.filter((x) => x === 'done').length, v.pairs.length);
    assert.equal(v.t.filter((x) => x === 'done').length, v.pairs.length);
    v.pairs.forEach(([a, b], n) => {
      assert.equal('cat'[a], 'chart'[b]);
      const [pa, pb] = v.pairs[n - 1] ?? [-1, -1];
      assert.ok(a > pa && b > pb, `pair ${n} out of order`);
    });
    const out = isSubsequence.render(v, 'en');
    assert.equal(out.match(/class="ed-tree"/g)?.length ?? 0, v.pairs.length);
  }
});

test('is-subsequence: the pair being compared is under the pointers', () => {
  for (const fr of frames.filter((x) => x.line === 4)) {
    const { i, j, s, t } = fr.view;
    assert.equal(s[i ?? -1], 'cur');
    assert.equal(t[j ?? -1], 'cur');
  }
});
