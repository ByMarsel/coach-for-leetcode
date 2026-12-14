// 303. Range Sum Query - Immutable, on our own example: the class builds the prefix sums once in init,
// then each sumRange is two lookups. The query from index 0 subtracts prefix[0], the empty sum.
import { T, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [4, -2, 3, 5, -1, 2];
const N = NUMS.length;
const QUERIES: [number, number][] = [
  [2, 4],
  [0, 3],
  [1, 1],
];
const STEP = 38;
const CW = 32;
const PW = 30;
// prefix[j] sits in the gap before nums[j].
const gapX = (j: number): number => 73 + j * STEP;
const minus = (a: number, b: number): string => `${a} − ${b < 0 ? `(${b})` : b}`;

type View = {
  nums: CellState[];
  prefix: [number | null, CellState][];
  // The range of a query and, once it returns, its answer.
  query: { left: number; right: number; answer: number | null } | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let prefix: number[] | null = null;
  let i: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  // How many prefix sums are filled in: prefix[0] is ready as soon as the array exists.
  let built = 0;
  const vars = (): [string, string][] => [
    ['prefix', show(prefix)],
    ['i', show(i)],
    ['left', show(left)],
    ['right', show(right)],
  ];
  const view = ({ wrote = false, answer = null }: { wrote?: boolean; answer?: number | null } = {}): View => {
    const q = left !== null && right !== null ? { left, right, answer } : null;
    return {
      nums: NUMS.map((_, k): CellState => {
        if (q) return k >= q.left && k <= q.right ? 'done' : 'new';
        if (i === null) return built > N ? 'fr' : 'new';
        return k === i ? 'cur' : k < i ? 'fr' : 'new';
      }),
      prefix: Array.from({ length: N + 1 }, (_, j): [number | null, CellState] => {
        const v = prefix ? (prefix[j] ?? 0) : null;
        if (q && q.answer !== null) return [v, j === q.right + 1 ? 'cur' : j === q.left ? 'alt' : 'fr'];
        if (q) return [v, 'fr'];
        if (!prefix || j >= built) return [v, 'new'];
        return [v, wrote && j === built - 1 ? 'cur' : 'fr'];
      }),
      query: q,
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  push(
    1,
    view(),
    `NumArray([${NUMS.join(', ')}]) is created: init runs once`,
    `Создаём NumArray([${NUMS.join(', ')}]): init выполняется один раз`,
  );
  prefix = Array.from({ length: N + 1 }, () => 0);
  built = 1;
  push(
    2,
    view(),
    `${N + 1} slots, one more than the numbers: prefix[0] = 0 is the sum of no numbers`,
    `${N + 1} ячеек, на одну больше, чем чисел: prefix[0] = 0 — сумма пустого начала`,
  );
  for (i = 0; i < N; i++) {
    push(3, view(), `i = ${i}: add nums[${i}] = ${NUMS[i]}`, `i = ${i}: добавляем nums[${i}] = ${NUMS[i]}`);
    const before = prefix[i] ?? 0;
    const x = NUMS[i] ?? 0;
    prefix[i + 1] = before + x;
    built = i + 2;
    const sum = `${before} ${x < 0 ? `− ${-x}` : `+ ${x}`} = ${prefix[i + 1]}`;
    push(
      4,
      view({ wrote: true }),
      i === 0 ? `prefix[1] = ${sum}: the sum of the first number` : `prefix[${i + 1}] = ${sum}: the sum of the first ${i + 1} numbers`,
      i === 0 ? `prefix[1] = ${sum}: сумма первого числа` : `prefix[${i + 1}] = ${sum}: сумма первых ${i + 1} чисел`,
    );
  }
  i = null;
  built = N + 1;
  QUERIES.forEach(([l, r], q) => {
    left = l;
    right = r;
    const range = NUMS.slice(l, r + 1).join(', ');
    push(
      5,
      view(),
      q === 0
        ? `The table is ready. Query sumRange(${l}, ${r}): the sum of [${range}]`
        : `Next query sumRange(${l}, ${r}): the sum of [${range}]`,
      q === 0
        ? `Таблица готова. Запрос sumRange(${l}, ${r}): сумма [${range}]`
        : `Следующий запрос sumRange(${l}, ${r}): сумма [${range}]`,
    );
    const hi = prefix?.[r + 1] ?? 0;
    const lo = prefix?.[l] ?? 0;
    const answer = hi - lo;
    const how = `prefix[${r + 1}] − prefix[${l}] = ${minus(hi, lo)} = ${answer}`;
    push(
      6,
      view({ answer }),
      l === 0
        ? `From index 0, so subtract prefix[0], the empty sum: ${how}. Return ${answer}`
        : l === r
          ? `A single number, still two lookups: ${how}. Return ${answer}`
          : `First ${r + 1} numbers minus the first ${l}: ${how}. Return ${answer}`,
      l === 0
        ? `С индекса 0, поэтому вычитаем prefix[0] — пустую сумму: ${how}. Возвращаем ${answer}`
        : l === r
          ? `Одно число — всё равно два обращения: ${how}. Возвращаем ${answer}`
          : `Первые ${r + 1} чисел минус первые ${l}: ${how}. Возвращаем ${answer}`,
    );
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'range-sum-query-immutable',
  pattern: 'prefix-sums',
  titleRu: 'Сумма на отрезке неизменяемого массива',
  hook: T('Build prefix sums once in O(n); each sumRange is prefix[right + 1] - prefix[left] in O(1).', 'Префиксные суммы строим один раз за O(n), и каждый sumRange — разность двух из них за O(1).'),
  retold: T(
    `Build a class that gets an array of numbers once and then answers many queries: the sum of the numbers from index left to index right, both included. The array never changes. Our example: [${NUMS.join(', ')}] and three queries — sumRange(2, 4) = 7, sumRange(0, 3) = 10 and sumRange(1, 1) = -2.`,
    `Нужно написать класс: он один раз получает массив чисел и потом отвечает на много запросов — сумма чисел с индекса left по индекс right включительно. Массив не меняется. Наш пример: [${NUMS.join(', ')}] и три запроса — sumRange(2, 4) = 7, sumRange(0, 3) = 10 и sumRange(1, 1) = -2.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], then ${QUERIES.map(([l, r]) => `sumRange(${l}, ${r})`).join(', ')}. Under the numbers are the prefix sums: prefix[j] stands before nums[j] and holds the sum of everything to its left.`,
    `[${NUMS.join(', ')}], затем ${QUERIES.map(([l, r]) => `sumRange(${l}, ${r})`).join(', ')}. Под числами — префиксные суммы: prefix[j] стоит перед nums[j] и хранит сумму всего, что левее.`,
  ),
  why: {
    en: [
      'prefix[j] is the sum of the first j numbers. The numbers from left to right are the first right + 1 numbers without the first left ones, so their sum is prefix[right + 1] − prefix[left].',
      'The extra slot prefix[0] = 0 is the sum of no numbers: a query from index 0 subtracts it and needs no special case.',
      'The array never changes, so the table built once stays right for every query, and each query is two lookups however long its range is.',
    ],
    ru: [
      'prefix[j] — сумма первых j чисел. Числа с left по right — это первые right + 1 чисел без первых left, поэтому их сумма равна prefix[right + 1] − prefix[left].',
      'Лишняя ячейка prefix[0] = 0 — сумма пустого начала: запрос с индекса 0 вычитает её, и особый случай не нужен.',
      'Массив не меняется, поэтому таблица, построенная один раз, верна для всех запросов, а каждый запрос — два обращения, какой бы длинный ни был отрезок.',
    ],
  },
  complexity: T(
    'init: time O(n) and memory O(n) for n + 1 sums. Each sumRange: time O(1), two lookups and a subtraction.',
    'init: время O(n) и память O(n) на n + 1 сумму. Каждый sumRange: время O(1), два обращения и вычитание.',
  ),
  code: [
    'class NumArray:',
    '    function init(nums):',
    '        prefix = array of len(nums) + 1 zeros',
    '        for i from 0 to len(nums) - 1:',
    '            prefix[i + 1] = prefix[i] + nums[i]',
    '    function sumRange(left, right):',
    '        return prefix[right + 1] - prefix[left]',
  ],
  legend: [
    ['new', T('not filled in yet', 'ещё не заполнено')],
    ['fr', T('ready prefix sum', 'готовая префиксная сумма')],
    ['cur', T('current', 'текущее')],
    ['alt', T('prefix[left], subtracted', 'prefix[left], вычитаем')],
    ['done', T('the queried range', 'отрезок запроса')],
  ],
  frames,
  render(view) {
    let s = text(8, 27, 'nums', 'ts', 'start') + text(8, 73, 'prefix', 'ts', 'start');
    view.nums.forEach((st, k) => (s += cell(gapX(k) + 3, 10, CW, 34, st, NUMS[k])));
    view.prefix.forEach(([v, st], j) => (s += edge(gapX(j), 46, gapX(j), 56, 'new') + cell(gapX(j) - PW / 2, 58, PW, 30, st, v)));
    const q = view.query;
    if (q && q.answer !== null) {
      // A bracket from prefix[left] to prefix[right + 1], with the subtraction under it.
      const a = gapX(q.left);
      const b = gapX(q.right + 1);
      s += cell(a - 1.5, 90, 3, 11, 'done') + cell(b - 1.5, 90, 3, 11, 'done') + cell(a - 1.5, 98, b - a + 3, 3, 'done');
      const hi = view.prefix[q.right + 1]?.[0] ?? 0;
      const lo = view.prefix[q.left]?.[0] ?? 0;
      s += text((a + b) / 2, 114, `${minus(hi, lo)} = ${q.answer}`, 'th sm');
    }
    return svg(126, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const answers = fs.filter((fr) => fr.line === 6).map((fr) => [fr.view.query?.left, fr.view.query?.right, fr.view.query?.answer]);
    const want = QUERIES.map(([l, r]) => [l, r, NUMS.slice(l, r + 1).reduce((a, b) => a + b, 0)]);
    return JSON.stringify(answers) === JSON.stringify(want)
      ? { ok: true }
      : { ok: false, msg: `answers ${JSON.stringify(answers)}, brute force ${JSON.stringify(want)}` };
  },
};

export default walkthrough;
