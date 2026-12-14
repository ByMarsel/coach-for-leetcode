// What each topological sort walkthrough has to show on its run, beyond the checks every walkthrough shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame } from '../core.ts';
import { WALKTHROUGHS } from './index.ts';

const run = (slug: string): Frame<any>[] => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, `${slug} is not in the registry`);
  return w.frames();
};
const v = (fr: Frame<any> | undefined, name: string): string | undefined => fr?.vars.find(([k]) => k === name)?.[1];

test('course-schedule: the queue runs dry after 2 of 6 courses, with 1, 2, 3 waiting on each other: false', () => {
  const fs = run('course-schedule');
  const taken = fs.filter((fr) => fr.line === 6).map((fr) => v(fr, 'course'));
  assert.deepEqual(taken, ['0', '4']);
  const dry = fs.find((fr) => fr.line === 4);
  assert.equal(v(dry, 'taken'), '2');
  assert.equal(v(dry, 'indegree'), '[0, 1, 1, 1, 0, 1]');
  // The loop is drawn: its courses in the loop colour, the course behind it still waiting.
  assert.deepEqual(dry?.view.states, ['done', 'alt', 'alt', 'alt', 'done', 'new']);
  assert.match(dry?.cap.en ?? '', /1 waits for 3, 2 waits for 1, 3 waits for 2: a loop/);
  assert.match(dry?.cap.en ?? '', /5 waits behind it/);
  const last = fs.at(-1);
  assert.equal(last?.line, 11);
  assert.equal(last?.view.result, false);
});

test('course-schedule-ii: the pair [0, 3] is the arrow 3 → 0, and 0 is free only after 5, the second of its two', () => {
  const fs = run('course-schedule-ii');
  const first = fs.find((fr) => fr.line === 4);
  assert.match(first?.cap.en ?? '', /^\[0, 3\]: 3 comes before 0, so the arrow goes 3 → 0/);
  assert.deepEqual(first?.view.arrows, [[3, 0]]);
  assert.equal(v(fs.find((fr) => fr.line === 6), 'queue'), '[3, 5]');
  const zero = fs.filter((fr) => fr.line === 13 && v(fr, 'next') === '0').map((fr) => [v(fr, 'course'), fr.cap.en]);
  assert.deepEqual(zero, [
    ['3', '0 still waits for 1 course: 5'],
    ['5', '0 waits for nothing now: both 3 and 5 are in the order. Ready'],
  ]);
  const last = fs.at(-1);
  assert.equal(last?.line, 17);
  assert.deepEqual(last?.view.result, [3, 5, 0, 2, 1, 4]);
});

test('find-eventual-safe-states: 6 keeps one exit despite its arrow to the dead end 5, and so does 0: [1, 2, 5]', () => {
  const fs = run('find-eventual-safe-states');
  assert.equal(v(fs.find((fr) => fr.line === 3), 'queue'), '[2, 5]');
  const kept = fs.filter((fr) => fr.line === 10 && /not yet/.test(fr.cap.en)).map((fr) => [v(fr, 'node'), v(fr, 'prev')]);
  assert.deepEqual(kept, [
    ['2', '1'],
    ['5', '6'],
    ['1', '0'],
  ]);
  const dry = fs.find((fr) => fr.line === 5);
  assert.equal(v(dry, 'outdegree'), '[1, 0, 0, 1, 1, 0, 1]');
  assert.deepEqual(dry?.view.states, ['out', 'done', 'done', 'out', 'out', 'done', 'out']);
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  // The safe nodes come out of the queue as 2, 5, 1; the answer is sorted.
  assert.equal(v(last, 'safe'), '[2, 5, 1]');
  assert.deepEqual(last?.view.result, [1, 2, 5]);
});

test('find-all-possible-recipes-from-given-supplies: pasta follows dough through the queue, crepe stays 1 short of milk', () => {
  const fs = run('find-all-possible-recipes-from-given-supplies');
  assert.equal(v(fs.find((fr) => fr.line === 3), 'queue'), '["flour", "water", "eggs", "sugar"]');
  const made = fs.filter((fr) => fr.line === 10).map((fr) => [v(fr, 'item'), v(fr, 'recipe')]);
  assert.deepEqual(made, [
    ['"water"', '"dough"'],
    ['"dough"', '"pasta"'],
  ]);
  const crepe = fs.filter((fr) => fr.line === 9 && v(fr, 'recipe') === '"crepe"').map((fr) => fr.cap.en);
  assert.deepEqual(crepe, ['crepe still waits for eggs and milk', 'crepe still waits for milk']);
  const dry = fs.find((fr) => fr.line === 5);
  assert.equal(v(dry, 'missing'), '{dough: 0, pasta: 0, crepe: 1, cake: 1}');
  for (const k of ['milk', 'crepe', 'cake']) assert.equal(dry?.view.states[k], 'out', k);
  const last = fs.at(-1);
  assert.equal(last?.line, 12);
  assert.deepEqual(last?.view.result, ['dough', 'pasta']);
});
