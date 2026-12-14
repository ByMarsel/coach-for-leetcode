// The backtracking card without recursion (MAR-289): checks shared by its eight solutions. What each run has to show is
// in backtracking-<numbers>.test.ts beside this file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WALKTHROUGHS } from '../index.ts';

const CARD = WALKTHROUGHS.filter((w) => w.pattern === 'backtracking' && w.alt);
// The batch of MAR-289: these eight. N-Queens and N-Queens II recurse too but are not in it; they get theirs later.
const BATCH = [
  'combination-sum',
  'combinations',
  'generate-parentheses',
  'letter-combinations-of-a-phone-number',
  'permutations',
  'subsets',
  'subsets-ii',
  'word-search',
];

test('the eight backtracking walkthroughs of MAR-289 have a solution without recursion, and with N-Queens of MAR-290 the whole card has one', () => {
  const card = WALKTHROUGHS.filter((w) => w.pattern === 'backtracking');
  // Every walkthrough of the card recurses: its pseudocode calls one of its own functions.
  for (const w of card) {
    const fns = w.code.map((ln) => /^function (\w+)\(/.exec(ln)?.[1]).filter((f): f is string => !!f);
    const recursive = w.code.some((ln) => !ln.startsWith('function') && fns.some((fn) => new RegExp(`\\b${fn}\\(`).test(ln)));
    assert.ok(recursive, `${w.slug} does not recurse`);
  }
  for (const slug of BATCH) assert.ok(card.find((w) => w.slug === slug)?.alt, `${slug} has no solution without recursion`);
  assert.deepEqual(card.filter((w) => !w.alt).map((w) => w.slug), []);
});

// The code panel clips a longer line on a page with a long title (MAR-285, MAR-289).
test('the pseudocode of each solution without recursion fits the code panel: 57 characters a line at most', async () => {
  for (const w of CARD) {
    const a = (await w.alt?.load())?.default;
    assert.ok(a, w.slug);
    for (const ln of a.code) assert.ok(ln.length <= 57, `${w.slug}: ${ln.length} characters: ${ln.trim()}`);
  }
});

// A list LeetCode takes in any order may come round by round in another order (anyOrder); stacks pop in the
// recursion's order and say so by leaving anyOrder off.
test('only the solutions built round by round in another order compare their answer as a set', async () => {
  const loose: string[] = [];
  for (const w of CARD) if ((await w.alt?.load())?.default.anyOrder) loose.push(w.slug);
  assert.deepEqual(loose.sort(), ['permutations', 'subsets', 'subsets-ii']);
});

// A state keeps its own copy of the path (path + [x]), so the cost counts the copies (MAR-289 review): 77 copies up to
// k numbers in each of up to k states per answer, and 39's stack keeps a path of up to t / m numbers in each state.
test('77 and 39 without recursion count the copied paths in their cost', async () => {
  const cost = async (slug: string) => (await WALKTHROUGHS.find((w) => w.slug === slug)?.alt?.load())?.default.complexity;
  const comb = await cost('combinations');
  const sum = await cost('combination-sum');
  for (const s of [comb?.en, comb?.ru]) assert.match(s ?? '', /O\(k² × C\(n, k\)\)/);
  for (const s of [sum?.en, sum?.ru]) {
    assert.match(s ?? '', /O\(n × \(t \/ m\)²\)/);
    // One candidate, [2] and target 2d, copies paths of length 1..d: Θ(d²), so the bound holds for n = 1 too. And every
    // state scans all n candidates, the ones too big as well: candidates 2n..3n − 1 and target 3n check n(n + 1) / 2
    // after the root, Θ(n²), so the bound counts the scans too.
    assert.match(s ?? '', /(Time|Время) O\(\(t \/ m\) × n\^\(t \/ m\) × \(n \+ t \/ m\)\)/);
  }
});
