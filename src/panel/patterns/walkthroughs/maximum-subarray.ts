// 53. Maximum Subarray, on our own example: Kadane's run, one pass with the best sum of a run that ends here.
// The run behind is dropped the moment its sum turns negative: at 2 the run [3, -4] sums to -1 and only pulls 2 down.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [3, -4, 2, -1, 5, -7, 4] as const;
const N = NUMS.length;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
// A negative number in a sum goes in brackets: 2 + (-1).
const term = (x: number): string => (x < 0 ? `(${x})` : String(x));
const ROW = { w: 34, gap: 6, h: 32, x0: 66 };
const NUMS_Y = 26;
const HERE_Y = 70;
const BEST_Y = 114;

type View = {
  here: (number | null)[];
  best: (number | null)[];
  nums: CellState[];
  hereSt: CellState[];
  bestSt: CellState[];
};
// row: which table gets its cell at cur written in this step; read: the cells the step reads.
type Look = { cur?: number | null; row?: 'here' | 'best'; read?: { here?: number; best?: number }; answer?: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const hereAt: (number | null)[] = NUMS.map(() => null);
  const bestAt: (number | null)[] = NUMS.map(() => null);
  let i: number | null = null;
  let here: number | null = null;
  let best: number | null = null;
  // The run that here sums: nums[start..end]. The best run seen so far: nums[from..to].
  let start = 0;
  let end = -1;
  let from = 0;
  let to = 0;
  const scene = ({ cur = null, row, read = {}, answer = false }: Look): View => ({
    here: [...hereAt],
    best: [...bestAt],
    nums: NUMS.map((_, k): CellState => {
      if (answer) return k >= from && k <= to ? 'done' : 'new';
      if (k === cur) return 'cur';
      if (k >= start && k <= end) return 'fr';
      return k < start ? 'out' : 'new';
    }),
    hereSt: NUMS.map((_, k): CellState => (k === read.here ? 'alt' : row === 'here' && k === cur ? 'cur' : 'new')),
    bestSt: NUMS.map((_, k): CellState => (answer && k === N - 1 ? 'done' : k === read.best ? 'alt' : row === 'best' && k === cur ? 'cur' : 'new')),
  });
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({ line, vars: [['i', show(i)], ['here', show(here)], ['best', show(best)]], cap: T(en, ru), view: scene(look) });
  };

  here = NUMS[0];
  hereAt[0] = here;
  end = 0;
  push(1, `A run that ends at index 0 can only be [${here}]: here = ${here}`, `Отрезок, который кончается в индексе 0, может быть только [${here}]: here = ${here}`, {
    cur: 0,
    row: 'here',
  });
  best = here;
  bestAt[0] = best;
  push(2, `The best sum so far is that run: best = ${best}`, `Лучшая сумма пока — этот отрезок: best = ${best}`, { cur: 0, row: 'best' });
  for (let k = 1; k < N; k++) {
    i = k;
    const x = NUMS[k] ?? 0;
    push(3, `i = ${k}: the best run that ends at nums[${k}] = ${x}`, `i = ${k}: лучший отрезок, который кончается на nums[${k}] = ${x}`, { cur: k });
    const behind = list(NUMS.slice(start, k));
    const before: number = here ?? 0;
    if (before < 0) {
      push(
        4,
        `here = ${before} < 0: the run ${behind} behind sums to ${before} and would only pull ${x} down`,
        `here = ${before} < 0: отрезок ${behind} за спиной даёт ${before} и только потянет ${x} вниз`,
        { cur: k, read: { here: k - 1 } },
      );
      here = x;
      start = k;
      end = k;
      hereAt[k] = here;
      push(5, `Drop it and start fresh at index ${k}: here = ${x}`, `Бросаем его и начинаем заново с индекса ${k}: here = ${x}`, { cur: k, row: 'here' });
    } else {
      push(
        4,
        `here = ${before} ≥ 0: the run ${behind} behind does not lower the sum, keep it`,
        `here = ${before} ≥ 0: отрезок ${behind} за спиной сумму не уменьшает, оставляем его`,
        { cur: k, read: { here: k - 1 } },
      );
      here = before + x;
      end = k;
      hereAt[k] = here;
      const sum = `${before} + ${term(x)} = ${here}`;
      push(7, `Extend it with ${x}: here = ${sum}`, `Продлеваем его на ${x}: here = ${sum}`, { cur: k, row: 'here' });
    }
    const now: number = here;
    const was: number = best ?? 0;
    best = Math.max(was, now);
    bestAt[k] = best;
    const run = list(NUMS.slice(start, k + 1));
    if (now > was) {
      from = start;
      to = k;
    }
    push(
      8,
      now > was ? `best = max(${was}, ${now}) = ${best}: a new record, the run ${run}` : `best = max(${was}, ${now}) = ${best}: no new record`,
      now > was ? `best = max(${was}, ${now}) = ${best}: новый рекорд, отрезок ${run}` : `best = max(${was}, ${now}) = ${best}: рекорд не побит`,
      { cur: k, row: 'best', read: { here: k, best: k - 1 } },
    );
  }
  i = null;
  push(
    9,
    `Return best = ${best}: the run ${list(NUMS.slice(from, to + 1))} at indices ${from}–${to}`,
    `Возвращаем best = ${best}: отрезок ${list(NUMS.slice(from, to + 1))} в индексах ${from}–${to}`,
    { answer: true },
  );
  return f;
}

function render(view: View): string {
  const blank = (a: (number | null)[]): (number | string)[] => a.map((v) => (v === null ? '' : v));
  const nums = array({ ...ROW, y: NUMS_Y, values: NUMS, states: view.nums });
  const here = array({ ...ROW, y: HERE_Y, values: blank(view.here), states: view.hereSt, index: false });
  const best = array({ ...ROW, y: BEST_Y, values: blank(view.best), states: view.bestSt, index: false });
  let s = text(8, NUMS_Y + ROW.h / 2, 'nums', 'th', 'start');
  s += text(8, HERE_Y + ROW.h / 2, 'here', 'th', 'start');
  s += text(8, BEST_Y + ROW.h / 2, 'best', 'th', 'start');
  return svg(BEST_Y + ROW.h + 6, s + nums.svg + here.svg + best.svg, list(NUMS));
}

const walkthrough: Walkthrough<View> = {
  slug: 'maximum-subarray',
  pattern: 'dp',
  titleRu: 'Подмассив с максимальной суммой',
  hook: T('Kadane: keep the best sum ending here and start over when it goes negative, O(n).', 'Алгоритм Кадане: ведём лучшую сумму, кончающуюся здесь, и сбрасываем её при минусе — O(n).'),
  retold: T(
    `You get an array of integers nums. Find the subarray with the largest sum and return that sum. A subarray is a block of elements in a row, with no gaps: from a single element up to the whole array. Our example: ${list(NUMS)} — the answer is 6, from the subarray [2, -1, 5].`,
    `Дан массив целых чисел nums. Найди подмассив с наибольшей суммой и верни эту сумму. Подмассив — это элементы, идущие подряд без пропусков: от одного элемента до всего массива. Наш пример: ${list(NUMS)} — ответ 6, это подмассив [2, -1, 5].`,
  ),
  example: T(
    `${list(NUMS)}. Watch index 2: the run [3, -4] behind it sums to -1, so it is dropped and a new run starts at 2.`,
    `${list(NUMS)}. Смотрите на индекс 2: отрезок [3, -4] за ним даёт -1, поэтому его бросают и начинают новый с 2.`,
  ),
  why: {
    en: [
      'The best run that ends at index i is nums[i] alone or nums[i] added to the best run that ends at i - 1. Nothing else can end there, so one number, here, carries all that matters from the left.',
      'A run behind with a negative sum only lowers whatever follows it, so the run starts fresh. With a sum of 0 or more it never hurts, so the run grows.',
      'Every run ends somewhere, so the largest here over all indices, kept in best, is the answer. best starts at nums[0], not 0, so an array of only negative numbers still gets its largest number.',
    ],
    ru: [
      'Лучший отрезок, который кончается в индексе i, — это либо одно nums[i], либо nums[i], добавленное к лучшему отрезку, который кончается в i - 1. Других вариантов нет, поэтому одно число here несёт всё нужное слева.',
      'Отрезок за спиной с отрицательной суммой только уменьшает всё, что после него, поэтому отрезок начинается заново. С суммой 0 или больше он не мешает, поэтому отрезок растёт.',
      'Каждый отрезок где-то кончается, поэтому наибольшее here по всем индексам, которое хранит best, и есть ответ. best начинается с nums[0], а не с 0, так что массив из одних отрицательных чисел тоже получит своё наибольшее число.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, a constant amount of work per number. Memory O(1): only here and best; the rows in the picture are there to show their history.',
    'Время O(n): один проход, на каждое число постоянная работа. Память O(1): только here и best; строки на рисунке лишь показывают их историю.',
  ),
  code: [
    'function maxSubArray(nums):',
    '    here = nums[0]  // best sum of a run that ends at i',
    '    best = nums[0]',
    '    for i from 1 to len(nums) - 1:',
    '        if here < 0:',
    '            here = nums[i]  // start over',
    '        else:',
    '            here = here + nums[i]',
    '        best = max(best, here)',
    '    return best',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('the run that here sums', 'отрезок, который суммирует here')],
    ['alt', T('read from', 'берём отсюда')],
    ['out', T('dropped by a fresh start', 'отброшены новым началом')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    let brute = -Infinity;
    for (let a = 0; a < N; a++) {
      let sum = 0;
      for (let b = a; b < N; b++) {
        sum += NUMS[b] ?? 0;
        brute = Math.max(brute, sum);
      }
    }
    const last = fs.at(-1);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'best')?.[1]);
    if (got !== brute) return { ok: false, msg: `best ${got}, brute force ${brute}` };
    const run = last.view.nums.flatMap((st, k) => (st === 'done' ? [k] : []));
    const sum = run.reduce((a, k) => a + (NUMS[k] ?? 0), 0);
    const solid = run.every((k, n) => n === 0 || k === (run[n - 1] ?? 0) + 1);
    if (!run.length || !solid || sum !== brute) return { ok: false, msg: `drawn run ${run.join()} sums to ${sum}` };
    return { ok: true };
  },
};

export default walkthrough;
