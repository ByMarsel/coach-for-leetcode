// 128. Longest Consecutive Sequence, on our own example: all numbers go into a set, and a chain is counted
// only from its start, the number with no x - 1 before it.
import { T, array, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [20, 4, 21, 2, 1, 3, 15];
// The set drawn in order, so a chain of consecutive numbers stands side by side.
const SORTED = [...NUMS].sort((a, b) => a - b);

type View = {
  states: CellState[];
  // One state per number of SORTED; null before the set is built.
  set: CellState[] | null;
  i: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let numbers: Set<number> | null = null;
  let best: number | null = null;
  let x: number | null = null;
  let length: number | null = null;
  let i: number | null = null;
  // What the set row shows: x - 1 looked up, the chain counted so far, the best chain.
  let before: number | null = null;
  let bestChain: [number, number] | null = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['numbers', numbers ? `{${[...numbers].join(', ')}}` : '–'],
    ['best', best === null ? '–' : String(best)],
    ['x', x === null ? '–' : String(x)],
    ['length', length === null ? '–' : String(length)],
  ];
  const view = (): View => ({
    states: NUMS.map((_, k) => (done ? 'fr' : k === i ? 'cur' : i !== null && k < i ? 'fr' : 'new')),
    set: numbers
      ? SORTED.map((v): CellState => {
          if (done) return bestChain && v >= bestChain[0] && v <= bestChain[1] ? 'done' : 'new';
          if (x !== null && v === before) return 'alt';
          if (x !== null && length !== null && v >= x && v < x + length) return v === x ? 'cur' : 'fr';
          if (x !== null && length === null && v === x) return 'cur';
          return 'new';
        })
      : null,
    i,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  numbers = new Set(NUMS);
  push(1, 'Put every number into a set: now "is it there?" takes one step', 'Кладём все числа в множество: теперь «есть ли такое?» — один шаг');
  best = 0;
  push(2, 'No chain yet: best = 0', 'Цепочки пока нет: best = 0');
  for (i = 0; i < NUMS.length; i++) {
    x = NUMS[i] ?? 0;
    length = null;
    before = null;
    push(3, `Next number: x = ${x}`, `Следующее число: x = ${x}`);
    if (numbers.has(x - 1)) {
      before = x - 1;
      push(4, `${x - 1} is in the set, so ${x} is not where a chain starts`, `${x - 1} есть в множестве, значит, ${x} — не начало цепочки`);
      push(5, `Skip ${x}: its chain is counted from its start`, `Пропускаем ${x}: его цепочку посчитаем от её начала`);
      continue;
    }
    push(4, `${x - 1} is not in the set: ${x} starts a chain`, `${x - 1} в множестве нет: с ${x} начинается цепочка`);
    length = 1;
    push(6, `The chain is ${x} alone so far: length = 1`, `Пока в цепочке только ${x}: length = 1`);
    while (numbers.has(x + length)) {
      push(7, `${x + length} is in the set`, `${x + length} есть в множестве`);
      length++;
      push(8, `The chain grows to ${x}…${x + length - 1}: length = ${length}`, `Цепочка растёт до ${x}…${x + length - 1}: length = ${length}`);
    }
    push(7, `${x + length} is not in the set: the chain ends at ${x + length - 1}`, `${x + length} в множестве нет: цепочка кончается на ${x + length - 1}`);
    if (length > best) {
      best = length;
      bestChain = [x, x + length - 1];
      push(9, `${length} is the longest so far: best = ${length}`, `${length} — длиннее всех до сих пор: best = ${length}`);
    } else push(9, `${length} is not more than ${best}: best stays`, `${length} не больше ${best}: best не меняется`);
  }
  i = null;
  x = null;
  length = null;
  before = null;
  done = true;
  push(10, `Every chain is counted: return ${best}`, `Все цепочки посчитаны: возвращаем ${best}`);
  return f;
}

const SET_Y = 124;
const SW = 30;
const SGAP = 6;
const SX0 = 100;

const walkthrough: Walkthrough<View> = {
  slug: 'longest-consecutive-sequence',
  pattern: 'hash-map',
  titleRu: 'Самая длинная последовательность подряд идущих чисел',
  hook: T('Put the numbers in a set and count a chain only from its start, a number with no x - 1: O(n).', 'Кладём числа в множество и считаем цепочку только от начала — числа без x - 1, — O(n).'),
  label: T('A set of numbers', 'Множество чисел'),
  retold: T(
    `You get an unsorted array of numbers. Find the length of the longest chain of numbers that follow each other, x, x + 1, x + 2 and so on; where they stand in the array does not matter. Our example: [${NUMS.join(', ')}] — the answer is 4: 1, 2, 3, 4.`,
    `Дан неотсортированный массив чисел. Нужно найти длину самой длинной цепочки чисел подряд: x, x + 1, x + 2 и так далее; где они стоят в массиве, неважно. Наш пример: [${NUMS.join(', ')}] — ответ 4: 1, 2, 3, 4.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. Below the array is the set, drawn in order so that a chain stands side by side.`,
    `[${NUMS.join(', ')}]. Под массивом — множество, нарисованное по порядку, чтобы цепочка стояла рядом.`,
  ),
  why: {
    en: [
      'Every chain has one start: the number with no x − 1 in the set. A number with x − 1 there sits inside someone else\'s chain, so it is skipped at once.',
      'From a start the chain is counted upwards, x + 1, x + 2, while the set has the next number. The set answers each of these questions in one step.',
      'So each number is stepped on at most once inside a chain, and the loop inside the loop still makes O(n) steps in total.',
    ],
    ru: [
      'У каждой цепочки одно начало: число, для которого x − 1 в множестве нет. Число, у которого x − 1 есть, сидит внутри чужой цепочки, и его сразу пропускаем.',
      'От начала цепочку считаем вверх, x + 1, x + 2, пока следующее число есть в множестве. На каждый такой вопрос множество отвечает за один шаг.',
      'Поэтому каждое число проходим внутри цепочки не больше одного раза, и цикл в цикле всё равно делает O(n) шагов в сумме.',
    ],
  },
  complexity: T(
    'Time O(n): set lookups are O(1) on average, and each number is counted in at most one chain. Sorting first would take O(n log n). Memory O(n) for the set.',
    'Время O(n): поиск в множестве в среднем O(1), а каждое число попадает в подсчёт не больше одной цепочки. С сортировкой было бы O(n log n). Память O(n) на множество.',
  ),
  code: [
    'function longestConsecutive(nums):',
    '    numbers = set of nums',
    '    best = 0',
    '    for each x in nums:',
    '        if x - 1 in numbers:',
    '            continue',
    '        length = 1',
    '        while x + length in numbers:',
    '            length = length + 1',
    '        best = max(best, length)',
    '    return best',
  ],
  legend: [
    ['cur', T('current number', 'текущее число')],
    ['fr', T('counted in the chain', 'посчитано в цепочке')],
    ['alt', T('x − 1 is there', 'x − 1 есть')],
    ['done', T('the longest chain', 'самая длинная цепочка')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.i, 'x']] });
    let s = a.svg + text(8, SET_Y + 15, 'numbers', 'th', 'start');
    if (view.set) view.set.forEach((st, k) => (s += cell(SX0 + k * (SW + SGAP), SET_Y, SW, 30, st, SORTED[k])));
    else s += text(SX0, SET_Y + 15, '—', 'ts', 'start');
    return svg(SET_Y + 40, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'best')?.[1]);
    // Brute force: from every number, count upwards through the array itself.
    let want = 0;
    for (const v of NUMS) {
      let n = 0;
      while (NUMS.includes(v + n)) n++;
      want = Math.max(want, n);
    }
    return last.line === 10 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
