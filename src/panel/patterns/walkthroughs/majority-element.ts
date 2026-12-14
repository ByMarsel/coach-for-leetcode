// 169. Majority Element, on our own example: count every value and stop as soon as one count goes over n / 2.
import { T, array, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [3, 1, 3, 2, 3, 3, 1];
const HALF = NUMS.length / 2;
// Russian writes the decimal point as a comma.
const HALF_RU = String(HALF).replace('.', ',');
const COUNT_Y = 128;
const CW = 30;
const X0 = 100;
const X = (k: number): number => X0 + k * (CW + 6);
const showCount = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = { states: CellState[]; count: [number, number, CellState][]; i: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<number, number> | null = null;
  let x: number | null = null;
  let i: number | null = null;
  let changed = false;
  let answer: number | null = null;
  const vars = (): [string, string][] => [
    ['count', showCount(count)],
    ['x', x === null ? '–' : String(x)],
  ];
  const view = (): View => ({
    states: NUMS.map((v, k) => {
      if (answer !== null && i !== null && k <= i && v === answer) return 'done';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    }),
    count: [...(count ?? [])].map(([key, v]): [number, number, CellState] => [
      key,
      v,
      answer !== null && key === answer ? 'done' : changed && key === x ? 'cur' : 'fr',
    ]),
    i,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  count = new Map();
  push(1, 'Start with an empty map: every value counts 0', 'Начинаем с пустого словаря: у каждого значения счётчик 0');
  for (i = 0; i < NUMS.length; i++) {
    x = NUMS[i] ?? 0;
    changed = false;
    push(2, `Next number: x = ${x}`, `Следующее число: x = ${x}`);
    const n = (count.get(x) ?? 0) + 1;
    count.set(x, n);
    changed = true;
    push(3, n === 1 ? `First ${x}: count[${x}] = 1` : `One more ${x}: count[${x}] = ${n}`, n === 1 ? `Первая ${x}: count[${x}] = 1` : `Ещё одна ${x}: count[${x}] = ${n}`);
    if (n > HALF) {
      push(4, `${n} > ${NUMS.length} / 2 = ${HALF}: ${x} fills more than half of the array`, `${n} > ${NUMS.length} / 2 = ${HALF_RU}: ${x} занимает больше половины массива`);
      answer = x;
      push(
        5,
        `No other value can have as many: return ${x}, the rest of the array is not needed`,
        `Ни у какого другого значения столько не будет: возвращаем ${x}, остаток массива не нужен`,
      );
      return f;
    }
    push(4, `${n} is not more than ${HALF}: go on`, `${n} не больше ${HALF_RU}: идём дальше`);
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'majority-element',
  pattern: 'hash-map',
  titleRu: 'Мажоритарный элемент',
  hook: T('Count each value in a map and return the first whose count goes over n / 2: O(n).', 'Считаем каждое значение в карте и возвращаем первое, чей счёт превысил n / 2, — O(n).'),
  retold: T(
    `You get an array in which one value fills more than half of the places. Find that value. Our example: [${NUMS.join(', ')}] — the answer is 3, it appears 4 times out of 7.`,
    `Дан массив, в котором одно значение занимает больше половины мест. Нужно найти это значение. Наш пример: [${NUMS.join(', ')}] — ответ 3, оно встречается 4 раза из 7.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]: 7 numbers, so the answer appears more than ${HALF} times. Below is the map: value and its count.`,
    `[${NUMS.join(', ')}]: 7 чисел, значит, ответ встречается больше ${HALF_RU} раза. Ниже — словарь: значение и его счётчик.`,
  ),
  why: {
    en: [
      'Count each value as you go: the map holds value → how many times so far, and finds the count at once.',
      'The answer appears more than n / 2 times, and then no other value can: together they would not fit in the array. So the first count that goes over n / 2 is the answer.',
      'That is why the run may stop right there: the numbers after it cannot change the answer.',
    ],
    ru: [
      'Считаем каждое значение по ходу: словарь хранит «значение → сколько раз уже было» и сразу находит счётчик.',
      'Ответ встречается больше n / 2 раз, и тогда никакое другое значение так часто встречаться не может: вместе они не поместились бы в массив. Значит, первый счётчик больше n / 2 — это ответ.',
      'Поэтому можно остановиться сразу: числа после него ответ не изменят.',
    ],
  },
  complexity: T(
    'Time O(n): at most one pass. Memory O(n): the map may hold many different values. Boyer–Moore voting finds the answer with O(1) memory, but it is a different idea.',
    'Время O(n): не больше одного прохода. Память O(n): в словаре может оказаться много разных значений. Голосование Бойера — Мура находит ответ с памятью O(1), но это другая идея.',
  ),
  code: [
    'function majorityElement(nums):',
    '    count = empty map  // missing keys: 0',
    '    for each x in nums:',
    '        count[x] = count[x] + 1',
    '        if count[x] > len(nums) / 2:',
    '            return x',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current number', 'текущее число')],
    ['fr', T('counted', 'посчитано')],
    ['done', T('the majority', 'большинство')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'x']] });
    let s = a.svg + text(8, COUNT_Y + 16, 'count', 'th', 'start');
    if (!view.count.length) s += text(X0, COUNT_Y + 16, '—', 'ts', 'start');
    view.count.forEach(([key, v, st], k) => (s += text(X(k) + CW / 2, COUNT_Y - 10, key, 'ts') + cell(X(k), COUNT_Y, CW, 30, st, v)));
    return svg(166, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'x')?.[1]);
    const want = NUMS.find((v) => NUMS.filter((y) => y === v).length > HALF);
    return last.line === 5 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
