import { test } from 'node:test';
import assert from 'node:assert/strict';
import walkthrough, { reverseWords } from './reverse-words-in-a-string.ts';

const frames = walkthrough.frames();
const words = (i: number): string => frames[i]?.vars.find(([k]) => k === 'words')?.[1] ?? '';

test('reverse-words: the brute force drops every extra space', () => {
  assert.equal(reverseWords(' red  fox '), 'fox red');
  assert.equal(reverseWords('one'), 'one');
  assert.equal(reverseWords('  a   b c  '), 'c b a');
});

test('reverse-words: "␣red␣␣fox␣" returns "fox red"', () => {
  const last = frames.at(-1);
  assert.equal(last?.view.answer, 'fox red');
  assert.equal(walkthrough.code[last?.line ?? -1]?.trim(), 'return join(words, " ")');
});

test('reverse-words: the answer grows in the state one word at a time, the last word first', () => {
  const seen = frames.map((_, i) => words(i)).filter((w, i, all) => w !== all[i - 1]);
  assert.deepEqual(seen, ['[]', '["fox"]', '["fox", "red"]']);
  // A word joins the list only on the line that adds it.
  frames.forEach((fr, i) => {
    if (i > 0 && words(i) !== words(i - 1)) assert.equal(fr.line, 10, `step ${i + 1}`);
  });
});

test('reverse-words: spaces are drawn and each one is skipped, letters end up taken', () => {
  const first = frames[0] ? walkthrough.render(frames[0].view, 'en') : '';
  assert.equal(first.match(/␣/g)?.length, 4);
  const states = frames.at(-1)?.view.states ?? [];
  assert.deepEqual(
    [...' red  fox '].map((c, k) => [c, states[k]]),
    [...' red  fox '].map((c) => [c, c === ' ' ? 'out' : 'done']),
  );
});

test('reverse-words: the word being read is highlighted from start to end', () => {
  for (const fr of frames.filter((f) => f.line === 9)) {
    const start = Number(fr.vars.find(([k]) => k === 'start')?.[1]);
    const end = Number(fr.vars.find(([k]) => k === 'end')?.[1]);
    const cur = fr.view.states.flatMap((s, k) => (s === 'cur' ? [k] : []));
    assert.deepEqual(cur, Array.from({ length: end - start + 1 }, (_, k) => start + k));
  }
});
