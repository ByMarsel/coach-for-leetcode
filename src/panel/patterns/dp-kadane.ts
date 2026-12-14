import { T, svg, text, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

type View = { here: (number | null)[]; best: (number | null)[]; nums: CellState[]; hereSt: CellState[]; bestSt: CellState[] };
// row: which table gets its cell at cur written in this step.
type Look = { cur?: number | null; row?: 'here' | 'best'; read?: { here?: number; best?: number }; answer?: boolean };

const NUMS = [-2, 3, -1, 4, -7, 2, 5, -3] as const;
const N = NUMS.length;
const ROW = { w: 32, gap: 5, h: 32, x0: 63 };
const NUMS_Y = 26;
const HERE_Y = 70;
const BEST_Y = 114;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const hereAt: (number | null)[] = NUMS.map(() => null);
  const bestAt: (number | null)[] = NUMS.map(() => null);
  let i: number | null = null;
  let here: number | null = null;
  let extend: number | null = null;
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
    f.push({ line, vars: [['i', show(i)], ['here', show(here)], ['extend', show(extend)], ['best', show(best)]], cap: T(en, ru), view: scene(look) });
  };

  here = NUMS[0];
  hereAt[0] = here;
  end = 0;
  push(1, `The only run that ends at index 0 is [${here}]: here = ${here}`, `Единственный отрезок, который кончается в индексе 0, — [${here}]: here = ${here}`, { cur: 0, row: 'here' });
  best = here;
  bestAt[0] = best;
  push(2, `The best sum so far is the same: best = ${best}`, `Лучшая сумма пока такая же: best = ${best}`, { cur: 0, row: 'best' });
  for (let k = 1; k < N; k++) {
    i = k;
    const x = NUMS[k] ?? 0;
    push(3, `i = ${k}: the best run that ends at nums[${k}] = ${x}`, `i = ${k}: лучший отрезок, который кончается на nums[${k}] = ${x}`, { cur: k });
    const before = here;
    extend = before + x;
    push(
      4,
      `Extend the run behind: extend = ${before} + ${x} = ${extend}`,
      `Продлеваем отрезок за спиной: extend = ${before} + ${x} = ${extend}`,
      { cur: k, read: { here: k - 1 } },
    );
    const fresh = x > extend;
    here = Math.max(x, extend);
    hereAt[k] = here;
    if (fresh) start = k;
    end = k;
    push(
      5,
      fresh
        ? `here = max(${x}, ${extend}) = ${here}: the run behind only lowers the sum, so start fresh at ${k}`
        : `here = max(${x}, ${extend}) = ${here}: adding to the run beats starting fresh`,
      fresh
        ? `here = max(${x}, ${extend}) = ${here}: отрезок за спиной только уменьшает сумму, начинаем заново с ${k}`
        : `here = max(${x}, ${extend}) = ${here}: продлить отрезок выгоднее, чем начать заново`,
      { cur: k, row: 'here' },
    );
    const was = best;
    best = Math.max(best, here);
    bestAt[k] = best;
    if (here > was) {
      from = start;
      to = k;
    }
    push(
      6,
      here > was
        ? `best = max(${was}, ${here}) = ${best}: a new record, the run [${NUMS.slice(start, k + 1).join(', ')}]`
        : `best = max(${was}, ${here}) = ${best}: no new record`,
      here > was
        ? `best = max(${was}, ${here}) = ${best}: новый рекорд, отрезок [${NUMS.slice(start, k + 1).join(', ')}]`
        : `best = max(${was}, ${here}) = ${best}: рекорд не побит`,
      { cur: k, row: 'best', read: { here: k, best: k - 1 } },
    );
  }
  push(
    7,
    `Answer: best = ${best}, the run [${NUMS.slice(from, to + 1).join(', ')}] at indices ${from}–${to}`,
    `Ответ: best = ${best}, отрезок [${NUMS.slice(from, to + 1).join(', ')}] в индексах ${from}–${to}`,
    { answer: true },
  );
  return f;
}

const variant: Variant<View> = {
  id: 'kadane',
  label: T('Best subarray', 'Лучший подмассив'),
  example: T(
    `a shop's profit by day is ${show(NUMS)}. Over which days in a row did it earn the most? Answer: 7, on the days at indices 5 and 6 (2 + 5).`,
    `прибыль магазина по дням — ${show(NUMS)}. За какие несколько дней подряд он заработал больше всего? Ответ: 7 — дни с индексами 5 и 6 (2 + 5).`,
  ),
  idea: T(
    'The same, but the answer fits in one number: the best sum of a stretch that ends here. Such a stretch either extends the previous one or starts afresh if what is behind it is a loss.',
    'То же, но ответ хранится в одном числе: лучшая сумма отрезка, который кончается здесь. Такой отрезок либо продолжает предыдущий, либо начинается заново, если позади одни потери.',
  ),
  how: {
    en: [
      'Keep two numbers: here, the best sum of a run that ends at the current index, and best, the largest here so far.',
      'At each number pick the larger: extend the run (here + x) or start a new one at x.',
      'Update best after every step, and return it at the end.',
      'Circular array: the answer is either an ordinary run, or the total minus the smallest run, found the same way with min. If every number is negative, keep the ordinary one.',
      'Single buy and sell of a stock is the same idea: keep the lowest price so far and check the profit of selling today.',
    ],
    ru: [
      'Храни два числа: here — лучшая сумма отрезка, который кончается в текущем индексе, и best — наибольшее here на данный момент.',
      'На каждом числе выбирай большее: продлить отрезок (here + x) или начать новый с x.',
      'Обновляй best после каждого шага и верни его в конце.',
      'Кольцевой массив: ответ — либо обычный отрезок, либо сумма всех чисел минус самый маленький отрезок, который ищется так же, только через min. Если все числа отрицательные, бери обычный.',
      'Одна покупка и продажа акции — та же идея: храни самую низкую цену на данный момент и проверяй прибыль, если продать сегодня.',
    ],
  },
  code: [
    'function maxSubarray(nums):',
    '    here = nums[0]',
    '    best = nums[0]',
    '    for i from 1 to len(nums) - 1:',
    '        extend = here + nums[i]',
    '        here = max(nums[i], extend)',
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
  render(view) {
    const blank = (a: (number | null)[]): (number | string)[] => a.map((v) => (v === null ? '' : v));
    const nums = array({ ...ROW, y: NUMS_Y, values: NUMS, states: view.nums });
    const here = array({ ...ROW, y: HERE_Y, values: blank(view.here), states: view.hereSt, index: false });
    const best = array({ ...ROW, y: BEST_Y, values: blank(view.best), states: view.bestSt, index: false });
    let s = text(8, NUMS_Y + ROW.h / 2, 'nums', 'th', 'start');
    s += text(8, HERE_Y + ROW.h / 2, 'here', 'th', 'start');
    s += text(8, BEST_Y + ROW.h / 2, 'best', 'th', 'start');
    return svg(BEST_Y + ROW.h + 6, s + nums.svg + here.svg + best.svg);
  },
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
    const got = Number(last?.vars.find(([k]) => k === 'best')?.[1]);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    if (got !== brute) return { ok: false, msg: `best ${got}, brute force ${brute}` };
    const run = last.view.nums.flatMap((st, k) => (st === 'done' ? [k] : []));
    const sum = run.reduce((a, k) => a + (NUMS[k] ?? 0), 0);
    const solid = run.every((k, n) => n === 0 || k === (run[n - 1] ?? 0) + 1);
    if (!run.length || !solid || sum !== brute) return { ok: false, msg: `drawn run ${run.join()} sums to ${sum}` };
    return { ok: true };
  },
};

export default variant;
