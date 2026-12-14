import { LANG_ENGLISH_NAMES } from './i18n.ts';
import type { Lang } from './i18n.ts';
import { normalizeCode } from './logic.ts';
import type { Problem } from './types.ts';

export { normalizeCode };

// Bump when the rubric prompt or shape changes, so cached rubrics are regenerated.
export const RUBRIC_VERSION = 1;

export interface Milestone {
  id: string;
  text: string;
  weight: number;
}

export interface Approach {
  id: string;
  name: string;
  complexity: string;
  milestones: Milestone[];
}

export interface Rubric {
  version: number;
  createdAt: number;
  model: string;
  approaches: Approach[];
  deadEnds: string[];
}

export type Direction = 'unclear' | 'wrong' | 'other' | 'approach';

export interface Assessment {
  direction: Direction;
  approachId: string | null;
  met: string[];
  note: string;
}

export interface HotColdState {
  enabled: boolean;
  assessment: Assessment | null;
  checkedCode: string | null;
  checkedAt: number;
  error: string | null;
}

export const EMPTY_HOT_COLD: HotColdState = {
  enabled: false,
  assessment: null,
  checkedCode: null,
  checkedAt: 0,
  error: null,
};

// A check follows a short typing pause, still runs every so often during non-stop typing, and backs off after a failure.
export const CHECK_IDLE_MS = 5_000;
export const CHECK_MAX_WAIT_MS = 30_000;
export const CHECK_MIN_INTERVAL_MS = 8_000;
export const CHECK_ERROR_BACKOFF_MS = 60_000;

export interface CheckTiming {
  code: string;
  lastChangeAt: number;
  now: number;
  state: HotColdState;
}

export function shouldCheck({ code, lastChangeAt, now, state }: CheckTiming): boolean {
  if (!state.enabled) return false;
  if (normalizeCode(code) === state.checkedCode) return false;
  const sinceCheck = now - state.checkedAt;
  if (sinceCheck < (state.error ? CHECK_ERROR_BACKOFF_MS : CHECK_MIN_INTERVAL_MS)) return false;
  return now - lastChangeAt >= CHECK_IDLE_MS || sinceCheck >= CHECK_MAX_WAIT_MS;
}

function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

const ID = /^[a-z0-9_]{1,40}$/;

function parseMilestone(value: unknown): Milestone | null {
  const m = value as { id?: unknown; text?: unknown; weight?: unknown } | null;
  if (!m || typeof m.id !== 'string' || !ID.test(m.id) || typeof m.text !== 'string' || !m.text.trim()) return null;
  const weight = typeof m.weight === 'number' && Number.isInteger(m.weight) && m.weight >= 1 && m.weight <= 3 ? m.weight : 1;
  return { id: m.id, text: m.text.trim(), weight };
}

function parseApproach(value: unknown): Approach | null {
  const a = value as { id?: unknown; name?: unknown; complexity?: unknown; milestones?: unknown } | null;
  if (!a || typeof a.id !== 'string' || !ID.test(a.id) || typeof a.name !== 'string') return null;
  if (!Array.isArray(a.milestones)) return null;
  const milestones = a.milestones.map(parseMilestone);
  if (milestones.length < 2 || milestones.some((m) => m === null)) return null;
  const valid = milestones as Milestone[];
  if (new Set(valid.map((m) => m.id)).size !== valid.length) return null;
  return {
    id: a.id,
    name: a.name.trim(),
    complexity: typeof a.complexity === 'string' ? a.complexity.trim() : '',
    milestones: valid,
  };
}

export function parseRubric(text: string, model: string, now: number): Rubric | null {
  const data = extractJson(text) as { approaches?: unknown; dead_ends?: unknown } | null;
  if (!data || !Array.isArray(data.approaches)) return null;
  const approaches = data.approaches.map(parseApproach);
  if (approaches.length === 0 || approaches.some((a) => a === null)) return null;
  const valid = approaches as Approach[];
  if (new Set(valid.map((a) => a.id)).size !== valid.length) return null;
  const deadEnds = Array.isArray(data.dead_ends)
    ? data.dead_ends.filter((d): d is string => typeof d === 'string' && d.trim() !== '').map((d) => d.trim())
    : [];
  return { version: RUBRIC_VERSION, createdAt: now, model, approaches: valid, deadEnds };
}

export function parseAssessment(text: string, rubric: Rubric): Assessment | null {
  const data = extractJson(text) as { approach?: unknown; met?: unknown; note?: unknown } | null;
  if (!data || typeof data.approach !== 'string') return null;
  const note = typeof data.note === 'string' ? data.note.trim().slice(0, 160) : '';
  const approach = rubric.approaches.find((a) => a.id === data.approach);
  if (approach) {
    const ids = new Set(approach.milestones.map((m) => m.id));
    const met = Array.isArray(data.met) ? [...new Set(data.met.filter((id): id is string => typeof id === 'string' && ids.has(id)))] : [];
    return { direction: 'approach', approachId: approach.id, met, note };
  }
  if (data.approach === 'wrong' || data.approach === 'other' || data.approach === 'unclear') {
    return { direction: data.approach, approachId: null, met: [], note };
  }
  return null;
}

// A correct idea the rubric did not foresee still counts as half way: the verdict on Submit settles it.
const OTHER_PROGRESS = 0.5;

export function progressOf(rubric: Rubric | null, assessment: Assessment | null): number {
  if (!rubric || !assessment) return 0;
  if (assessment.direction === 'other') return OTHER_PROGRESS;
  if (assessment.direction !== 'approach') return 0;
  const approach = rubric.approaches.find((a) => a.id === assessment.approachId);
  if (!approach) return 0;
  const total = approach.milestones.reduce((sum, m) => sum + m.weight, 0);
  const met = approach.milestones.filter((m) => assessment.met.includes(m.id)).reduce((sum, m) => sum + m.weight, 0);
  return total === 0 ? 0 : met / total;
}

export const RUBRIC_SYSTEM = [
  'You prepare a hidden grading rubric for a LeetCode problem. A learner will never see it: it is used to measure, silently, how close their in-progress code is to a working solution.',
  '',
  'List every approach that passes the problem within its constraints (usually 1–3). Do not list approaches that would exceed the time limit; put those in dead_ends instead.',
  'For each approach give 3–7 milestones: concrete, checkable properties of the code, ordered the way a solution is usually written, independent of the programming language. Weight each milestone 1–3 by how much of the solution it represents.',
  'Reply with JSON only, no prose and no code fences, in this shape:',
  '{"approaches":[{"id":"snake_case_id","name":"short name","complexity":"O(n) time, O(n) space","milestones":[{"id":"snake_case_id","text":"what the code must do","weight":2}]}],"dead_ends":["a tempting idea and why it fails"]}',
].join('\n');

export function buildRubricRequest(problem: Problem, statement: string | null): string {
  return [
    `Problem: ${problem.frontendId}. ${problem.title} (${problem.difficulty})`,
    '<problem>',
    statement?.trim() || 'The statement is unavailable; rely on the title.',
    '</problem>',
  ].join('\n');
}

export function checkSystem(answerLang: Lang): string {
  return [
    "You silently assess a learner's in-progress LeetCode code against a hidden rubric. The learner sees only a progress bar and your one-line note.",
    '',
    'Decide which rubric approach the code is heading towards and which of its milestones the code already does. A milestone counts only if the code actually does it, not if a comment promises it. Unfinished code is expected; judge the direction.',
    'Use "approach": "wrong" when the code is heading towards something that will not work or is too slow (see dead_ends), "other" when it is a correct idea the rubric does not list, and "unclear" when there is too little code to tell (empty or untouched template).',
    'Stay consistent with the previous assessment: a milestone stays met while the code still does it.',
    `The note: at most 12 words in ${LANG_ENGLISH_NAMES[answerLang]}, encouraging, about how the code is going, never about what to write next. Never name a milestone, the next step, the algorithm, the data structure or the approach, and never quote the rubric. Good: "On track, keep going." "This direction will hit a wall." Bad: "Now check if the node is a leaf."`,
    'Reply with JSON only, no prose and no code fences: {"approach":"<approach id>|wrong|other|unclear","met":["<milestone id>"],"note":"..."}',
  ].join('\n');
}

export function buildCheckRequest(
  rubric: Rubric,
  problem: Problem,
  statement: string | null,
  code: { code: string; lang: string },
  previous: Assessment | null,
): string {
  const visible = {
    approaches: rubric.approaches.map((a) => ({
      id: a.id,
      name: a.name,
      milestones: a.milestones.map((m) => ({ id: m.id, text: m.text })),
    })),
    dead_ends: rubric.deadEnds,
  };
  return [
    buildRubricRequest(problem, statement),
    '<rubric>',
    JSON.stringify(visible),
    '</rubric>',
    '<previous_assessment>',
    previous ? JSON.stringify({ approach: previous.approachId ?? previous.direction, met: previous.met }) : 'none',
    '</previous_assessment>',
    `<code language="${code.lang}">`,
    code.code,
    '</code>',
  ].join('\n');
}
