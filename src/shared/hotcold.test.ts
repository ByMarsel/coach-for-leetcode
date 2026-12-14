import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildCheckRequest,
  CHECK_ERROR_BACKOFF_MS,
  CHECK_IDLE_MS,
  CHECK_MAX_WAIT_MS,
  CHECK_MIN_INTERVAL_MS,
  checkSystem,
  EMPTY_HOT_COLD,
  normalizeCode,
  parseAssessment,
  parseRubric,
  progressOf,
  RUBRIC_VERSION,
  shouldCheck,
} from './hotcold.ts';
import type { Rubric } from './hotcold.ts';

const rubricJson = {
  approaches: [
    {
      id: 'hash_map',
      name: 'One-pass hash map',
      complexity: 'O(n) time, O(n) space',
      milestones: [
        { id: 'seen_map', text: 'Keeps a map from value to index', weight: 2 },
        { id: 'complement', text: 'Looks up target - x', weight: 2 },
        { id: 'check_first', text: 'Checks before inserting x', weight: 1 },
        { id: 'return_pair', text: 'Returns both indices', weight: 1 },
      ],
    },
    {
      id: 'two_pointers',
      name: 'Sort with indices and two pointers',
      complexity: 'O(n log n) time',
      milestones: [
        { id: 'sort_pairs', text: 'Sorts value-index pairs', weight: 2 },
        { id: 'pointers', text: 'Moves two pointers by the sum', weight: 2 },
      ],
    },
  ],
  dead_ends: ['Checking every pair is O(n^2)'],
};

const rubric = parseRubric(`Here you go:\n\`\`\`json\n${JSON.stringify(rubricJson)}\n\`\`\``, 'claude-opus-5-5', 7) as Rubric;

test('parseRubric reads fenced JSON and stamps version, time and model', () => {
  assert.ok(rubric);
  assert.equal(rubric.version, RUBRIC_VERSION);
  assert.equal(rubric.createdAt, 7);
  assert.equal(rubric.model, 'claude-opus-5-5');
  assert.deepEqual(
    rubric.approaches.map((a) => [a.id, a.milestones.length]),
    [
      ['hash_map', 4],
      ['two_pointers', 2],
    ],
  );
  assert.deepEqual(rubric.deadEnds, ['Checking every pair is O(n^2)']);
});

test('parseRubric rejects malformed rubrics instead of guessing', () => {
  assert.equal(parseRubric('no json here', 'm', 0), null);
  assert.equal(parseRubric('{"approaches":[]}', 'm', 0), null);
  const duplicate = { approaches: [{ id: 'a', name: 'A', milestones: [{ id: 'x', text: 't' }, { id: 'x', text: 'u' }] }] };
  assert.equal(parseRubric(JSON.stringify(duplicate), 'm', 0), null);
  const tooFew = { approaches: [{ id: 'a', name: 'A', milestones: [{ id: 'x', text: 't' }] }] };
  assert.equal(parseRubric(JSON.stringify(tooFew), 'm', 0), null);
});

test('parseRubric defaults an out-of-range weight to 1', () => {
  const r = parseRubric(
    JSON.stringify({ approaches: [{ id: 'a', name: 'A', milestones: [{ id: 'x', text: 't', weight: 9 }, { id: 'y', text: 'u', weight: 3 }] }] }),
    'm',
    0,
  );
  assert.deepEqual(
    r?.approaches[0]?.milestones.map((m) => m.weight),
    [1, 3],
  );
});

test('parseAssessment keeps only milestones of the chosen approach', () => {
  const a = parseAssessment('{"approach":"hash_map","met":["seen_map","pointers","complement","seen_map"],"note":"Good direction"}', rubric);
  assert.deepEqual(a, { direction: 'approach', approachId: 'hash_map', met: ['seen_map', 'complement'], note: 'Good direction' });
  assert.deepEqual(parseAssessment('{"approach":"wrong","met":["seen_map"],"note":"Too slow"}', rubric), {
    direction: 'wrong',
    approachId: null,
    met: [],
    note: 'Too slow',
  });
  assert.equal(parseAssessment('{"approach":"bfs","met":[]}', rubric), null);
  assert.equal(parseAssessment('garbage', rubric), null);
});

test('progressOf weighs met milestones within the chosen approach', () => {
  const assess = (text: string) => parseAssessment(text, rubric);
  assert.equal(progressOf(rubric, assess('{"approach":"hash_map","met":["seen_map","complement"]}')), 4 / 6);
  assert.equal(progressOf(rubric, assess('{"approach":"two_pointers","met":["sort_pairs","pointers"]}')), 1);
  assert.equal(progressOf(rubric, assess('{"approach":"other","met":[]}')), 0.5);
  assert.equal(progressOf(rubric, assess('{"approach":"wrong","met":[]}')), 0);
  assert.equal(progressOf(rubric, assess('{"approach":"unclear","met":[]}')), 0);
  assert.equal(progressOf(null, assess('{"approach":"hash_map","met":["seen_map"]}')), 0);
});

test('shouldCheck runs after a short pause, during long typing, and backs off after a failure', () => {
  const state = { ...EMPTY_HOT_COLD, enabled: true, checkedCode: normalizeCode('x = 1'), checkedAt: 0 };
  const now = 1_000_000;
  const paused = now - CHECK_IDLE_MS;
  const recent = { ...state, checkedAt: now - CHECK_MIN_INTERVAL_MS };
  assert.equal(shouldCheck({ code: 'x = 2', lastChangeAt: paused, now, state: recent }), true, 'typing paused');
  assert.equal(shouldCheck({ code: 'x  =   1\n', lastChangeAt: paused, now, state }), false, 'whitespace only');
  assert.equal(shouldCheck({ code: 'x = 2', lastChangeAt: now - 500, now, state: recent }), false, 'still typing, checked recently');
  assert.equal(
    shouldCheck({ code: 'x = 2', lastChangeAt: now - 500, now, state: { ...state, checkedAt: now - CHECK_MAX_WAIT_MS } }),
    true,
    'non-stop typing still gets a check',
  );
  assert.equal(
    shouldCheck({ code: 'x = 2', lastChangeAt: paused, now, state: { ...state, checkedAt: now - CHECK_MIN_INTERVAL_MS + 1 } }),
    false,
    'floor between checks',
  );
  const failed = { ...state, error: 'boom', checkedAt: now - CHECK_MAX_WAIT_MS };
  assert.equal(shouldCheck({ code: 'x = 2', lastChangeAt: paused, now, state: failed }), false, 'backs off after a failure');
  assert.equal(
    shouldCheck({ code: 'x = 2', lastChangeAt: paused, now, state: { ...failed, checkedAt: now - CHECK_ERROR_BACKOFF_MS } }),
    true,
  );
  assert.equal(shouldCheck({ code: 'x = 2', lastChangeAt: paused, now, state: { ...recent, enabled: false } }), false);
});

test('the check request carries the rubric without weights, the code, its language and the previous assessment', () => {
  const problem = { slug: 'two-sum', frontendId: '1', title: 'Two Sum', difficulty: 'Easy' as const, contentHtml: null, isPaidOnly: false };
  const previous = parseAssessment('{"approach":"hash_map","met":["seen_map"]}', rubric);
  const request = buildCheckRequest(rubric, problem, 'Given nums...', { code: 'class Solution: ...', lang: 'python3' }, previous);
  assert.match(request, /^Problem: 1\. Two Sum \(Easy\)\n<problem>\nGiven nums\.\.\.\n<\/problem>\n<rubric>\n/);
  assert.doesNotMatch(request, /weight/);
  assert.match(request, /<previous_assessment>\n\{"approach":"hash_map","met":\["seen_map"\]\}\n<\/previous_assessment>/);
  assert.match(request, /<code language="python3">\nclass Solution: \.\.\.\n<\/code>$/);
  assert.match(checkSystem('de'), /at most 12 words in German/);
});
