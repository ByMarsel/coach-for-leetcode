import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineRunTests } from '../run-checks.ts';
import w, { bruteGroups } from './group-anagrams.ts';
import type { View } from './group-anagrams.ts';

const WORDS = ['arc', 'stop', 'car', 'pots', 'rat', 'tops'];
const WANT = [['arc', 'car'], ['stop', 'pots', 'tops'], ['rat']];
const groupsOf = (v: View): string[][] => v.groups.map((g) => g.words.map(([x]) => x));

defineRunTests('group-anagrams walkthrough', w, { allLinesRun: false });

test('group-anagrams: the brute force agrees with the groups in the problem statement', () => {
  assert.deepEqual(bruteGroups(WORDS), WANT);
});

test('group-anagrams: three groups at the end, in order of first appearance', () => {
  const last = w.frames().at(-1);
  assert.ok(last);
  assert.equal(last.line, 7);
  assert.deepEqual(groupsOf(last.view), WANT);
  assert.deepEqual(
    last.view.groups.map((g) => g.key),
    ['acr', 'opst', 'art'],
  );
});

test('group-anagrams: each word joins its group on its own step, one word per step', () => {
  const fs = w.frames();
  const size = (v: View): number => groupsOf(v).flat().length;
  for (const [i, word] of WORDS.entries()) {
    const at = fs.findIndex((fr) => groupsOf(fr.view).flat().includes(word));
    assert.ok(at > 0, `${word} never joins a group`);
    const fr = fs[at];
    assert.ok(fr);
    assert.equal(fr.line, 6, `${word} joins on line ${fr.line}`);
    assert.equal(fr.view.word, i);
    assert.equal(size(fr.view), size(fs[at - 1]?.view as View) + 1, `${word}: one word per step`);
    // Once in, it stays in the same group to the end.
    const g = groupsOf(fr.view).findIndex((x) => x.includes(word));
    for (const later of fs.slice(at)) assert.ok(groupsOf(later.view)[g]?.includes(word), `${word} left its group`);
  }
});

test('group-anagrams: a new key opens a group, a known key does not', () => {
  const fs = w.frames();
  const opened = fs.filter((fr) => fr.line === 5).map((fr) => fr.vars.find(([k]) => k === 'key')?.[1]);
  assert.deepEqual(opened, ['acr', 'opst', 'art']);
});
