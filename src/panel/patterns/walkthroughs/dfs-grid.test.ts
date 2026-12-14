// What each depth-first search grid walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyWalkthrough, Frame } from '../core.ts';
import { callRow } from './grid-drawing.ts';
import numberOfIslands from './number-of-islands.ts';
import maxAreaOfIsland from './max-area-of-island.ts';
import pacificAtlanticWaterFlow from './pacific-atlantic-water-flow.ts';
import surroundedRegions from './surrounded-regions.ts';

const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];
// Every call's arguments in the order the calls start.
const started = (w: AnyWalkthrough, fn: string): string[] => {
  const seen = new Set<number>();
  const out: string[] = [];
  for (const fr of w.frames())
    for (const c of fr.calls?.stack ?? [])
      if (c.fn === fn && !seen.has(c.id)) {
        seen.add(c.id);
        out.push(c.args);
      }
  return out;
};

test('grid walkthroughs run on the card’s grid variant', () => {
  for (const w of [numberOfIslands, maxAreaOfIsland, pacificAtlanticWaterFlow, surroundedRegions]) {
    assert.equal(w.pattern, 'dfs', w.slug);
    assert.equal(w.label, undefined, `${w.slug} names the card's own run, Grid`);
  }
});

test('number-of-islands: explore goes up to (0, 2) before the scan gets there, and the scan then finds it seen', () => {
  const fs = numberOfIslands.frames();
  const up = fs.findIndex((fr) => fr.line === 12 && /Go up: explore\(0, 2\)/.test(fr.cap.en));
  assert.ok(up > 0, 'explore never goes up to (0, 2)');
  assert.equal(v(fs[up], 'row'), '0', 'the scan is still on row 0');
  assert.equal(v(fs[up], 'col'), '0', 'the scan is still on (0, 0)');
  const later = fs.findIndex((fr) => fr.line === 4 && v(fr, 'row') === '0' && v(fr, 'col') === '2');
  assert.ok(later > up);
  assert.match(fs[later]?.cap.en ?? '', /already in seen: explore came up to it from \(1, 2\)/);
  assert.equal(v(fs[later], 'islands'), '1', 'not counted again');
  // (3, 3) touches the U only by a corner: it is the second island, not part of the first.
  assert.ok(fs.some((fr) => /\(3, 3\) touches it only by a corner/.test(fr.cap.en)));
  assert.deepEqual(started(numberOfIslands, 'explore').filter((a) => a === '3, 3'), ['3, 3']);
  assert.deepEqual(fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'islands')), ['1', '2']);
  assert.equal(v(fs.at(-1), 'islands'), '2');
});

test('max-area-of-island: the plus’s centre returns 1 + 1 + 1 + 1, the top arm 5, and only that island raises best', () => {
  const fs = maxAreaOfIsland.frames();
  const ret = (args: string): string | undefined => {
    for (const fr of fs) for (const c of fr.calls?.stack ?? []) if (c.fn === 'area' && c.args === args && c.ret !== undefined) return c.ret;
    return undefined;
  };
  assert.equal(ret('2, 2'), '4');
  assert.equal(ret('1, 2'), '5');
  assert.match(fs.find((fr) => fr.line === 12 && v(fr, 'r') === '2' && v(fr, 'c') === '2')?.cap.en ?? '', /return size = 1 \+ 1 \+ 1 \+ 1 = 4/);
  // best after each island, in the order the scan finds them: 2, 1 (stays 2), 5, 1 (stays 5).
  assert.deepEqual(
    fs.filter((fr) => fr.line === 4 && fr.calls?.back !== undefined).map((fr) => v(fr, 'best')),
    ['2', '2', '5', '5'],
  );
  assert.equal(v(fs.at(-1), 'best'), '5');
});

test('pacific-atlantic-water-flow: each ocean climbs up from its coast; the Atlantic reaches (1, 0) on the Pacific’s edge', () => {
  const fs = pacificAtlanticWaterFlow.frames();
  const calls = started(pacificAtlanticWaterFlow, 'climb');
  // Each ocean enters a cell at most once.
  assert.equal(new Set(calls).size, calls.length);
  assert.ok(calls.includes('1, 1, pacific') && calls.includes('1, 1, atlantic'), 'the peak is reached from both coasts');
  const atl = calls.findIndex((a) => a.endsWith('atlantic'));
  assert.ok(calls.slice(0, atl).every((a) => a.endsWith('pacific')), 'the Pacific climbs first, then the Atlantic');
  // Climbs go up only: a lower neighbour is skipped.
  assert.ok(fs.some((fr) => fr.line === 12 && /2 < 5: water cannot run up/.test(fr.cap.en)));
  assert.match(fs.find((fr) => fr.line === 10 && v(fr, 'ocean') === 'atlantic' && v(fr, 'r') === '1' && v(fr, 'c') === '0')?.cap.en ?? '', /other ocean’s edge/);
  assert.match(fs.at(-1)?.cap.en ?? '', /\[\[0, 2\], \[1, 0\], \[1, 1\], \[2, 0\]\]/);
});

test('surrounded-regions: the walk starts from the border O cells only, and the O cells it never reached become X', () => {
  const fs = surroundedRegions.frames();
  assert.deepEqual(started(surroundedRegions, 'keep'), ['2, 4', '2, 3', '1, 3', '3, 2']);
  assert.ok(fs.some((fr) => /\(2, 1\) touches it only by a corner/.test(fr.cap.en)), '(2, 1) next to (3, 2) by a corner is not kept');
  assert.deepEqual(
    fs.filter((fr) => fr.line === 6).map((fr) => [v(fr, 'row'), v(fr, 'col')].join()),
    ['1,1', '2,1'],
  );
  assert.deepEqual(fs.at(-1)?.view.board, ['XXXXX', 'XXXOX', 'XXXOO', 'XXOXX']);
});

test('the call stack row keeps to the drawing: a deep stack shows its last calls after …', () => {
  const deep = callRow('en', ['0,0', '0,1', '0,2', '0,3', '1,3', '2,3', '2,2', '2,1'], 150);
  assert.match(deep, />…</);
  assert.doesNotMatch(deep, />0,0</, 'the oldest calls are left out');
  assert.match(deep, />2,1</, 'the top stays');
  for (const m of deep.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)) assert.ok(Number(m[1]) + Number(m[2]) <= 360, 'a box sticks out');
  const shallow = callRow('en', ['0,0', '0,1'], 150);
  assert.doesNotMatch(shallow, />…</);
});
