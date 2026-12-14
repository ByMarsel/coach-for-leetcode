import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyWalkthrough, Frame } from '../core.ts';
import insertInterval from './insert-interval.ts';
import intervalListIntersections from './interval-list-intersections.ts';
import mergeIntervals from './merge-intervals.ts';
import minimumArrows from './minimum-number-of-arrows-to-burst-balloons.ts';
import nonOverlappingIntervals from './non-overlapping-intervals.ts';
import summaryRanges from './summary-ranges.ts';

const ALL = [summaryRanges, mergeIntervals, insertInterval, nonOverlappingIntervals, intervalListIntersections, minimumArrows];
const v = (fr: Frame<unknown> | undefined, k: string): string | undefined => fr?.vars.find(([n]) => n === k)?.[1];

test('intervals walkthroughs: each retelling ends on the answer the run returns', () => {
  const answers: [AnyWalkthrough, string, string][] = [
    [summaryRanges, 'ranges', '[[2, 4], [6, 6], [8, 9], [11, 11]]'],
    [mergeIntervals, 'result', '[[1, 7], [9, 12]]'],
    [insertInterval, 'result', '[[0, 2], [3, 8], [9, 12]]'],
    [nonOverlappingIntervals, 'removed', '3'],
    [intervalListIntersections, 'result', '[[1, 2], [5, 6], [8, 9], [11, 12]]'],
    [minimumArrows, 'arrows', '3'],
  ];
  for (const [w, name, want] of answers) {
    assert.equal(v(w.frames().at(-1), name), want, w.slug);
    // The retelling states the same answer: the list without its outer brackets, or the number.
    const said = want.startsWith('[[') ? want.slice(1, -1) : want;
    if (w !== summaryRanges) for (const lang of ['en', 'ru'] as const) assert.ok(w.retold[lang].endsWith(`${said}.`), `${w.slug} ${lang}`);
  }
  for (const lang of ['en', 'ru'] as const) assert.ok(summaryRanges.retold[lang].endsWith('["2->4", "6", "8->9", "11"].'), lang);
});

// Every `if` or `while` whose operands are numbers on that step: the run goes into its block exactly when it holds.
test('intervals walkthroughs: every numeric condition agrees with where the run goes next', () => {
  let checked = 0;
  for (const w of ALL) {
    const fs = w.frames();
    fs.forEach((fr, step) => {
      const src = w.code[fr.line] ?? '';
      const m = /^(\s*)(?:if|while) (.*):$/.exec(src);
      const next = fs[step + 1]?.line;
      if (!m || next === undefined) return;
      const vars = new Map(fr.vars);
      let known = true;
      const expr = (m[2] ?? '').replace(/[A-Za-z_][\w.[\]]*/g, (id) => {
        const val = vars.get(id);
        if (val === undefined || !/^-?\d+$/.test(val)) known = false;
        return val ?? id;
      });
      if (!known) return;
      const holds = Boolean(new Function(`return ${expr}`)());
      let end = fr.line;
      const indent = (s: string) => s.length - s.trimStart().length;
      while (end + 1 < w.code.length && indent(w.code[end + 1] ?? '') > (m[1] ?? '').length) end++;
      assert.equal(next > fr.line && next <= end, holds, `${w.slug} step ${step + 1}: ${expr}`);
      checked++;
    });
  }
  assert.ok(checked >= 15, `only ${checked} conditions checked`);
});

test('summary-ranges: 6 cannot continue [2, 4] because 5 is missing, and the drawing marks the empty slot 5', () => {
  const fs = summaryRanges.frames();
  const gap = fs.find((fr) => fr.line === 4 && v(fr, 'x') === '6');
  assert.ok(gap);
  assert.match(gap.cap.en, /^6 ≠ 4 \+ 1: 5 is missing/);
  assert.equal(gap.view.slot, 5);
  assert.match(summaryRanges.render(gap.view, 'en'), /class="st-out"/);
  assert.equal(fs[fs.indexOf(gap) + 1]?.line, 7, 'a new range starts');
  // Consecutive numbers continue the range instead.
  const joins = fs.filter((fr) => fr.line === 5).map((fr) => v(fr, 'x'));
  assert.deepEqual(joins, ['3', '4', '9']);
});

test('merge-intervals: intervals that only touch are merged, and an interval inside another leaves its end alone', () => {
  const fs = mergeIntervals.frames();
  const touch = fs.filter((fr) => fr.line === 4 && fr.cap.en.includes('Touching counts as overlapping'));
  assert.deepEqual(
    touch.map((fr) => [v(fr, 'start'), v(fr, 'end')]),
    [
      ['4', '5'],
      ['5', '7'],
    ],
  );
  for (const fr of touch) assert.equal(fs[fs.indexOf(fr) + 1]?.line, 7, 'a touching interval joins');
  const inside = fs.find((fr) => fr.line === 7 && v(fr, 'start') === '10');
  assert.match(inside?.cap.en ?? '', /end stays 12/);
});

test('insert-interval: the new interval grows both ways, to [3, 8], and [9, 12] is copied after it', () => {
  const fs = insertInterval.frames();
  const at = (line: number) => fs.filter((fr) => fr.line === line).map((fr) => [v(fr, 'lo'), v(fr, 'hi')].join('-'));
  assert.deepEqual(at(7), ['3-7', '3-7'], 'lo moves left to 3 on [3, 5]');
  assert.deepEqual(at(8), ['3-7', '3-8'], 'hi moves right to 8 on [7, 8], which only touches');
  assert.ok(fs.some((fr) => fr.line === 6 && fr.cap.en.includes('Touching counts')));
  assert.deepEqual(fs.filter((fr) => fr.line === 5 || fr.line === 12).map((fr) => v(fr, 'result')), ['[[0, 2]]', '[[0, 2], [3, 8], [9, 12]]']);
});

test('non-overlapping-intervals: [0, 9] starts first but is removed; touching intervals are kept', () => {
  const fs = nonOverlappingIntervals.frames();
  const removed = fs.filter((fr) => fr.line === 8).map((fr) => `[${v(fr, 'start')}, ${v(fr, 'end')}]`);
  assert.deepEqual(removed, ['[4, 7]', '[0, 9]', '[10, 12]']);
  const long = fs.find((fr) => fr.line === 8 && v(fr, 'start') === '0');
  assert.match(long?.cap.en ?? '', /starts first of all.*\[1, 3\], \[3, 5\], \[6, 8\]$/);
  const touching = fs.filter((fr) => fr.line === 5 && fr.cap.en.includes('Touching is not overlapping')).map((fr) => v(fr, 'start'));
  assert.deepEqual(touching, ['3', '8']);
  assert.deepEqual(
    fs.at(-1)?.view.kept.map(([a, b]) => `${a}-${b}`),
    ['1-3', '3-5', '6-8', '8-11'],
  );
});

test('interval-list-intersections: [1, 3] and [4, 6] share nothing, and B’s [8, 12] gives two pieces', () => {
  const fs = intervalListIntersections.frames();
  const empty = fs.flatMap((fr, k) => (fr.line === 6 && Number(v(fr, 'lo')) > Number(v(fr, 'hi')) ? [k] : []));
  assert.equal(empty.length, 1);
  assert.equal(fs[(empty[0] ?? 0) + 1]?.line, 8, 'nothing is added');
  // Both pieces of [8, 12] are added while j stays on it.
  const adds = fs.filter((fr) => fr.line === 7).map((fr) => [v(fr, 'i'), v(fr, 'j'), v(fr, 'lo'), v(fr, 'hi')].join(' '));
  assert.deepEqual(adds, ['0 0 1 2', '1 1 5 6', '1 2 8 9', '2 2 11 12']);
  // lo and hi are drawn while the run works them out.
  const lines = fs.find((fr) => fr.line === 5);
  assert.ok(lines);
  assert.equal((intervalListIntersections.render(lines.view, 'en').match(/class="ed-alt"/g) ?? []).length, 2);
});

test('minimum-number-of-arrows: [4, 8] and [9, 11] start exactly at an arrow and burst without a new one', () => {
  const fs = minimumArrows.frames();
  const touch = fs.filter((fr) => fr.line === 5 && fr.cap.en.includes('starts exactly at the arrow'));
  assert.deepEqual(
    touch.map((fr) => [v(fr, 'start'), v(fr, 'arrowAt')].join(' ')),
    ['4 4', '9 9'],
  );
  for (const fr of touch) assert.notEqual(fs[fs.indexOf(fr) + 1]?.line, 6, 'no new arrow');
  assert.deepEqual(fs.at(-1)?.view.arrows.map(([x]: [number, string]) => x), [4, 9, 12]);
  assert.ok(fs.at(-1)?.view.lanes.every(([, , st]: [number, number, string]) => st === 'done'), 'every balloon burst');
});
