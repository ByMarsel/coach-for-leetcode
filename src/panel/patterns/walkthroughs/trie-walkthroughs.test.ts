// What each trie walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';
import { layoutTrie, prefixes } from './trie-drawing.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test("trie walkthroughs are in the registry in the card's order of problems", () => {
  const slugs = WALKTHROUGHS.map((w) => w.slug);
  const at = slugs.indexOf('search-suggestions-system');
  assert.deepEqual(slugs.slice(at, at + 4), [
    'search-suggestions-system',
    'implement-trie-prefix-tree',
    'design-add-and-search-words-data-structure',
    'word-search-ii',
  ]);
});

test('the trie layout puts leaves evenly in letter order and each parent over its children', () => {
  const nodes = prefixes(['tea', 'ten', 'toe']);
  assert.deepEqual(nodes, ['', 't', 'te', 'to', 'tea', 'ten', 'toe']);
  const pos = layoutTrie(nodes, 100, 300, 20, 40);
  assert.deepEqual(['tea', 'ten', 'toe'].map((p) => pos.get(p)), [[100, 140], [200, 140], [300, 140]]);
  assert.deepEqual(pos.get('te'), [150, 100]);
  assert.deepEqual(pos.get('to'), [300, 100]);
  assert.deepEqual(pos.get(''), [225, 20]);
});

test('search-suggestions-system: "ox", last after sorting, stays out of the full list of "o"; typing falls off at "e"', () => {
  const fs = run('search-suggestions-system');
  assert.equal(v(fs[1], 'products'), '[of, on, or, ox]');
  const full = fs.find((fr) => fr.line === 9 && v(fr, 'word') === '"ox"');
  assert.equal(v(full, 'node.top'), '[of, on, or]');
  assert.match(full?.cap.en ?? '', /"ox" is not added/);
  assert.equal(fs[fs.indexOf(full as Frame<any>) + 1]?.line, 5, 'the append is skipped');
  const fell = fs.find((fr) => fr.line === 15 && v(fr, 'node') === 'none');
  assert.equal(v(fell, 'ch'), '"e"');
  assert.equal(fell?.view.ghost, 'oxe');
  // After the fall, the next letter does not look into the trie at all.
  const after = fs.filter((fr) => fr.line === 14 && v(fr, 'ch') === '"n"');
  assert.equal(after.length, 1);
  assert.equal(fs[fs.indexOf(after[0] as Frame<any>) + 1]?.line, 16);
  assert.equal(v(fs.at(-1), 'result'), '[[of, on, or], [ox], [], []]');
});

test('implement-trie-prefix-tree: search("to") is false while "to" is only inside "top", insert("to") adds no node, then true', () => {
  const fs = run('implement-trie-prefix-tree');
  const answers = fs.filter((fr) => fr.line === 12).map((fr) => fr.view.answers.at(-1));
  assert.deepEqual(answers, [false, true]);
  const first = fs.find((fr) => fr.line === 12);
  assert.match(first?.cap.en ?? '', /only the start of "top"/);
  const start = fs.findIndex((fr) => fr.line === 4 && v(fr, 'word') === '"to"');
  const end = fs.findIndex((fr, i) => i > start && fr.line === 9);
  assert.ok(start > 0 && end > start);
  assert.equal(fs[end]?.view.nodes.length, fs[start]?.view.nodes.length, 'insert("to") adds no node');
  assert.ok(!fs.slice(start, end + 1).some((fr) => fr.line === 7), 'no new node line runs');
  assert.match(fs[end]?.cap.en ?? '', /adds no node, it only marks "o"/);
  assert.deepEqual(fs.at(-1)?.view.answers, [false, true, true, false]);
  assert.equal(fs.at(-1)?.view.ghost, null);
  assert.equal(fs.find((fr) => fr.line === 19)?.view.ghost, 'tu');
});

test('design-add-and-search-words: the dot tries "i" first, which dies at "t", then "o", which spells "pot"', () => {
  const fs = run('design-add-and-search-words-data-structure');
  const tries = fs.filter((fr) => fr.line === 15).map((fr) => fr.view.going);
  assert.deepEqual(tries, ['pi', 'po']);
  const dead = fs.find((fr) => fr.line === 20);
  assert.deepEqual(dead?.calls?.stack.at(-1), { id: dead?.calls?.stack.at(-1)?.id, fn: 'match', args: '"i", 2', ret: 'false' });
  const back = fs.find((fr) => fr.line === 16 && fr.calls?.back === 'false');
  assert.match(back?.cap.en ?? '', /dead end, so the dot tries the next child/);
  assert.equal(fs.at(-1)?.view.answer, true);
  assert.deepEqual(fs.at(-1)?.view.matched, ['pot', 'po', 'p', '']);
  // Three calls from outside, one after another: two addWord and the search.
  const outer = [...new Map(fs.map((fr) => [fr.calls?.stack[0]?.id, fr.calls?.stack[0]?.fn])).values()];
  assert.deepEqual(outer, ['addWord', 'addWord', 'search']);
});

test('word-search-ii: one walk from "t" finds "ten" and then "tea", and drops "to" when the next cell is "n"', () => {
  const fs = run('word-search-ii');
  const adds = fs.filter((fr) => fr.line === 9);
  assert.deepEqual(adds.map((fr) => v(fr, 'found')), ['[ten]', '[ten, tea]']);
  for (const fr of adds) assert.equal(fr.calls?.stack[1]?.args, '0, 0, "t"', 'both come from the walk that starts at (0, 0)');
  // Line 5 also takes the step back from the walk (MAR-267); only the step going down starts one.
  const starts = fs.filter((fr) => fr.line === 5 && fr.view.going !== null);
  assert.equal(starts.length, 1, 'only "t" starts a walk');
  const cut = fs.find((fr) => fr.line === 14 && fr.calls?.stack.at(-1)?.args === '1, 0, "to"' && /holds "n"/.test(fr.cap.en));
  assert.match(cut?.cap.en ?? '', /after "to" only "e" goes on: skip it/);
  assert.match(fs.at(-1)?.cap.en ?? '', /return \[ten, tea\]\. "toe" is not on the board/);
});
