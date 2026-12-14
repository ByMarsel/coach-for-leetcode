// 70. Climbing Stairs, on our own staircase of 6 steps: ways[i] counts the climbs to step i, split by the last move,
// 1 step or 2. The run shows why ways[0] = 1: standing on the ground before any move is the one climb that the 2-step
// jump to step 2 builds on.
import { T, cell, edge, show, svg, text, array } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const N = 6;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const waysEn = (n: number): string => `${n} ${n === 1 ? 'way' : 'ways'}`;
const waysRu = (n: number): string => `${n} ${ruPlural(n, 'способ', 'способа', 'способов')}`;

// Brute force: every sequence of 1s and 2s that adds up to N, listed one by one.
const climbs = (left: number): number[][] =>
  left === 0 ? [[]] : [1, 2].flatMap((s) => (s <= left ? climbs(left - s).map((rest) => [s, ...rest]) : []));
const ALL = climbs(N);

type Arrow = [number, EdgeKind];
type View = { ways: (number | null)[]; cur: number | null; read: number[]; arrows: Arrow[]; answer: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let ways: (number | null)[] | null = null;
  let i: number | null = null;
  let one: number | null = null;
  let two: number | null = null;
  const fmt = (a: readonly (number | null)[] | null): string => (a ? `[${a.map((v) => (v === null ? '–' : v)).join(', ')}]` : show(null));
  const push = (line: number, en: string, ru: string, look: Partial<Omit<View, 'ways'>> = {}): void => {
    f.push({
      line,
      vars: [['ways', fmt(ways)], ['i', show(i)], ['one', show(one)], ['two', show(two)]],
      cap: T(en, ru),
      view: { ways: ways ? [...ways] : Array.from({ length: N + 1 }, () => null), cur: null, read: [], arrows: [], answer: false, ...look },
    });
  };

  ways = Array.from({ length: N + 1 }, (): number | null => null);
  push(1, `An empty table: one cell for the ground (step 0) and one for each of the ${N} steps`, `Пустая таблица: клетка для земли (ступень 0) и по клетке на каждую из ${N} ступеней`);
  ways[0] = 1;
  push(
    2,
    'ways[0] = 1: to stand on the ground you make no moves at all, and that empty climb counts as one way',
    'ways[0] = 1: чтобы стоять на земле, не нужно ни одного шага, и этот пустой подъём считается одним способом',
    { cur: 0 },
  );
  ways[1] = 1;
  push(3, 'ways[1] = 1: step 1 is reached only by one move of 1 from the ground', 'ways[1] = 1: на ступень 1 можно попасть только одним шагом на 1 с земли', {
    cur: 1,
  });
  for (let k = 2; k <= N; k++) {
    i = k;
    push(4, `Step ${k}: the last move lands here either from step ${k - 1} or from step ${k - 2}`, `Ступень ${k}: последний шаг приходит сюда либо со ступени ${k - 1}, либо со ступени ${k - 2}`, {
      cur: k,
      read: [k - 1, k - 2],
    });
    one = ways[k - 1] ?? 0;
    push(
      5,
      `Climbs ending with a 1-step from step ${k - 1}: one = ways[${k - 1}] = ${one}`,
      `Подъёмы, где последний шаг на 1 со ступени ${k - 1}: one = ways[${k - 1}] = ${one}`,
      { cur: k, read: [k - 1], arrows: [[k - 1, 'alt']] },
    );
    two = ways[k - 2] ?? 0;
    push(
      6,
      k === 2
        ? `Climbs ending with a 2-step straight from the ground: two = ways[0] = ${two}. Without ways[0] = 1 this jump would not count`
        : `Climbs ending with a 2-step from step ${k - 2}: two = ways[${k - 2}] = ${two}`,
      k === 2
        ? `Подъёмы, где последний шаг на 2 прямо с земли: two = ways[0] = ${two}. Без ways[0] = 1 этот прыжок не посчитался бы`
        : `Подъёмы, где последний шаг на 2 со ступени ${k - 2}: two = ways[${k - 2}] = ${two}`,
      { cur: k, read: [k - 2], arrows: [[k - 2, 'alt']] },
    );
    ways[k] = one + two;
    push(
      7,
      `ways[${k}] = ${one} + ${two} = ${ways[k]}: the two groups never overlap, so they add up`,
      `ways[${k}] = ${one} + ${two} = ${ways[k]}: эти две группы не пересекаются, поэтому складываем`,
      { cur: k, read: [k - 1, k - 2], arrows: [[k - 1, 'alt'], [k - 2, 'alt']] },
    );
  }
  i = null;
  push(8, `Answer: ways[${N}] = ${ways[N]}, so ${waysEn(ways[N] ?? 0)} to climb ${N} steps`, `Ответ: ways[${N}] = ${ways[N]}, всего ${waysRu(ways[N] ?? 0)} подняться на ${N} ступеней`, {
    cur: N,
    answer: true,
  });
  return f;
}

// The drawing: a staircase on top, the ways table under it, and arrows under the table to the cells read.
const CW = 34;
const GAP = 6;
const X0 = 70;
const STAIR_BOTTOM = 76;
const WAYS_Y = 90;
const CH = 32;
const ARROW_Y = WAYS_Y + CH + 8;
const X = (k: number): number => X0 + k * (CW + GAP);

function render(view: View, lang: 'en' | 'ru'): string {
  let s = text(8, STAIR_BOTTOM - 18, lang === 'ru' ? 'ступени' : 'steps', 'th', 'start');
  s += text(8, WAYS_Y + CH / 2, 'ways', 'th', 'start');
  for (let k = 0; k <= N; k++) {
    const h = 14 + k * 8;
    const st: CellState = view.answer ? (k === N ? 'done' : 'new') : k === view.cur ? 'cur' : view.read.includes(k) ? 'alt' : 'new';
    s += cell(X(k), STAIR_BOTTOM - h, CW, h, st, k);
  }
  const row = array({
    values: view.ways.map((v) => (v === null ? '' : v)),
    states: view.ways.map((v, k): CellState =>
      view.answer && k === N ? 'done' : k === view.cur ? 'cur' : view.arrows.some(([a]) => a === k) ? 'alt' : v === null ? 'new' : 'fr',
    ),
    y: WAYS_Y,
    w: CW,
    gap: GAP,
    h: CH,
    x0: X0,
    index: false,
  });
  s += row.svg;
  const mid = (k: number): number => X(k) + CW / 2;
  const { cur } = view;
  if (cur !== null)
    for (const [k, kind] of view.arrows) {
      const near = k === cur - 1;
      s += edge(mid(k), ARROW_Y, mid(cur) + (near ? -5 : 5), ARROW_Y, kind, { arrow: true, curve: near ? 16 : 28 });
    }
  return svg(ARROW_Y + 34, s, `${N} steps`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'climbing-stairs',
  pattern: 'dp',
  titleRu: 'Подъём по лестнице',
  hook: T('Ways to a step are the ways to the two steps below it added up: one pass, O(n) time.', 'Число способов до ступени — сумма способов до двух ступеней под ней: один проход, O(n).'),
  retold: T(
    `A staircase has n steps. Each move takes you up 1 or 2 steps. In how many different orders of moves can you get from the ground to the top step? Our example: n = ${N} — there are ${ALL.length} ways.`,
    `На лестнице n ступеней. За один шаг можно подняться на 1 или на 2 ступени. Сколькими разными последовательностями шагов можно подняться с земли на верхнюю ступень? Наш пример: n = ${N} — способов ${ALL.length}.`,
  ),
  example: T(
    `n = ${N}. On top is the staircase, under it the table ways: how many climbs end on each step.`,
    `n = ${N}. Сверху лестница, под ней таблица ways: сколько подъёмов заканчиваются на каждой ступени.`,
  ),
  why: {
    en: [
      'Every climb to step i ends with exactly one last move: a 1-step from i − 1 or a 2-step from i − 2. So the climbs split into two groups with nothing in common, and ways[i] = ways[i − 1] + ways[i − 2].',
      'ways[0] = 1 is the empty climb before any move. A 2-step from the ground to step 2 extends it, so step 2 gets 1 + 1 = 2 ways, not 1.',
      'Each cell reads only the two cells before it, which are already filled, so one pass from left to right is enough. Brute force lists every climb one by one, and their number grows exponentially, as fast as the numbers in the cells.',
    ],
    ru: [
      'Каждый подъём на ступень i заканчивается ровно одним последним шагом: на 1 с i − 1 или на 2 с i − 2. Значит, подъёмы делятся на две группы без общих элементов, и ways[i] = ways[i − 1] + ways[i − 2].',
      'ways[0] = 1 — пустой подъём, до первого шага. Шаг на 2 с земли на ступень 2 продолжает его, поэтому у ступени 2 способов 1 + 1 = 2, а не 1.',
      'Каждая клетка читает только две клетки перед собой, а они уже заполнены, так что хватает одного прохода слева направо. Перебор выписывает каждый подъём по отдельности, а их число растёт экспоненциально — так же быстро, как числа в клетках.',
    ],
  },
  complexity: T(
    'Time O(n): each step is filled once with one addition. Memory O(n) for the table; two variables for the last two cells are enough, which gives O(1).',
    'Время O(n): каждая ступень заполняется один раз одним сложением. Память O(n) на таблицу; хватит и двух переменных для двух последних клеток, тогда O(1).',
  ),
  code: [
    'function climbStairs(n):',
    '    ways = new array of size n + 1',
    '    ways[0] = 1  // the ground: no moves, one way',
    '    ways[1] = 1',
    '    for i from 2 to n:',
    '        one = ways[i - 1]  // last move is 1 step',
    '        two = ways[i - 2]  // last move is 2 steps',
    '        ways[i] = one + two',
    '    return ways[n]',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('filled', 'заполнено')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'ways')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no ways in the last step' };
    const got = (JSON.parse(shown) as number[]).at(-1);
    const unique = new Set(ALL.map((c) => c.join())).size;
    if (got !== ALL.length || unique !== ALL.length) return { ok: false, msg: `ways ${got}, brute force ${ALL.length}` };
    return last.line === 8 && last.view.answer ? { ok: true } : { ok: false, msg: 'the run does not end on the answer' };
  },
};

export default walkthrough;
