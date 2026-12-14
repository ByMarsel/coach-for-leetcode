// 15. 3Sum, on our own example: sort, fix one number with i, then left and right walk towards each other
// looking for the other two. Equal numbers end up side by side, so a repeated first number is skipped.
import { T, array, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const INPUT = [2, -2, 0, 1, -1, -2];
const NUMS = [...INPUT].sort((a, b) => a - b);
const N = NUMS.length;

const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
const lists = (t: readonly (readonly number[])[]): string => `[${t.map(list).join(', ')}]`;
// A sum as it is written down: a negative term after the first one goes in brackets, 2 + (-1).
const sumOf = (xs: readonly number[]): string => xs.map((x, k) => (k > 0 && x < 0 ? `(${x})` : String(x))).join(' + ');

type View = {
  // The unsorted input, drawn under the array only on the sorting step.
  before: number[] | null;
  states: CellState[];
  ptrs: [number | null, string][];
  triples: number[][];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let i: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let sum: number | null = null;
  let t: number[] | null = null;
  let triples: number[][] | null = null;
  // left and right keep their old values when i moves on (the state shows that), but the drawing
  // points with them only once this i has set them: 0 neither, 1 left, 2 both.
  let placed = 0;
  // A triple was just found: its three cells are drawn as found until the pointers move.
  let found = false;
  // nums[i] repeats the number before it and is being skipped.
  let skipped = false;
  let sorted = false;
  let finished = false;
  const at = (k: number | null): number => (k === null ? 0 : (NUMS[k] ?? 0));

  const vars = (): [string, string][] => [
    ['i', show(i)],
    ['nums[i]', i === null ? show(null) : String(at(i))],
    ['left', show(left)],
    ['right', show(right)],
    ['sum', show(sum)],
    ['t', t === null ? show(null) : list(t)],
    ['triples', triples === null ? show(null) : lists(triples)],
  ];
  const state = (k: number): CellState => {
    if (finished || i === null) return 'new';
    if (k < i) return 'out';
    if (k === i) return skipped ? 'out' : found ? 'done' : 'alt';
    if (placed === 0 || left === null) return 'fr';
    if (k === left || (placed === 2 && k === right)) return found ? 'done' : 'cur';
    // Until right is placed, everything after left is still possible.
    const inside = placed === 2 && right !== null ? k < right : true;
    return k > left && inside ? 'fr' : 'out';
  };
  const view = (): View => ({
    before: sorted ? null : [...INPUT],
    states: NUMS.map((_, k) => state(k)),
    ptrs: finished
      ? []
      : [
          [i, 'i'],
          [placed >= 1 ? left : null, 'left'],
          [placed === 2 ? right : null, 'right'],
        ],
    triples: (triples ?? []).map((tr) => [...tr]),
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  push(
    1,
    `Sort: ${list(INPUT)} becomes ${list(NUMS)}. Equal numbers now stand side by side`,
    `Сортируем: ${list(INPUT)} становится ${list(NUMS)}. Одинаковые числа теперь стоят рядом`,
  );
  sorted = true;
  triples = [];
  push(2, 'No triples yet: triples = []', 'Троек пока нет: triples = []');

  for (let k = 0; k <= N - 3; k++) {
    i = k;
    placed = 0;
    const x = at(i);
    push(3, `i = ${i}: the fixed number is nums[${i}] = ${x}`, `i = ${i}: фиксируем nums[${i}] = ${x}`);
    if (i === 0) {
      push(4, 'i = 0: there is no number before it, so no repeat', 'i = 0: перед ним чисел нет, значит, и повтора нет');
    } else if (x === at(i - 1)) {
      push(
        4,
        `nums[${i}] = ${x} is the same as nums[${i - 1}]: every triple that starts with ${x} is already found`,
        `nums[${i}] = ${x} такое же, как nums[${i - 1}]: все тройки, которые начинаются с ${x}, уже найдены`,
      );
      skipped = true;
      push(5, `Skip the repeated ${x}, or the same triples come out twice`, `Пропускаем повторное ${x}, иначе те же тройки появятся второй раз`);
      skipped = false;
      continue;
    } else {
      push(
        4,
        `nums[${i}] = ${x} differs from nums[${i - 1}] = ${at(i - 1)}: not a repeat`,
        `nums[${i}] = ${x} не равно nums[${i - 1}] = ${at(i - 1)}: это не повтор`,
      );
    }
    left = i + 1;
    placed = 1;
    push(6, `left starts right after i, at index ${left} (${at(left)})`, `left — сразу за i, на индексе ${left} (${at(left)})`);
    right = N - 1;
    placed = 2;
    push(
      7,
      `right starts at the last number, index ${right} (${at(right)}). Now it is Two Sum II: find two numbers that add up to ${-x}`,
      `right — на последнем числе, индекс ${right} (${at(right)}). Дальше это Two Sum II: ищем два числа с суммой ${-x}`,
    );
    while (left < right) {
      push(8, `${left} < ${right}: the pointers have not met`, `${left} < ${right}: указатели ещё не встретились`);
      const a = at(left);
      const b = at(right);
      sum = x + a + b;
      push(9, `sum = ${sumOf([x, a, b])} = ${sum}`, `sum = ${sumOf([x, a, b])} = ${sum}`);
      if (sum < 0) {
        push(10, `${sum} < 0: too small`, `${sum} < 0: мало`);
        left++;
        push(
          11,
          `Drop ${a}: even with the largest ${b} the sum stays below 0. left = ${left}`,
          `Убираем ${a}: даже с самым большим ${b} сумма меньше 0. left = ${left}`,
        );
        continue;
      }
      push(10, `${sum} is not less than 0`, `${sum} не меньше 0`);
      if (sum > 0) {
        push(12, `${sum} > 0: too big`, `${sum} > 0: много`);
        right--;
        push(
          13,
          `Drop ${b}: even with the smallest ${a} the sum stays above 0. right = ${right}`,
          `Убираем ${b}: даже с самым маленьким ${a} сумма больше 0. right = ${right}`,
        );
        continue;
      }
      push(12, `${sum} is not greater than 0`, `${sum} не больше 0`);
      found = true;
      push(14, `So ${sumOf([x, a, b])} = 0`, `Значит, ${sumOf([x, a, b])} = 0`);
      t = [x, a, b];
      push(15, `The triple t = ${list(t)}`, `Тройка t = ${list(t)}`);
      triples.push(t);
      push(16, `Add ${list(t)} to triples`, `Добавляем ${list(t)} в triples`);
      found = false;
      left++;
      push(17, `left steps right, to ${left}`, `left шагает вправо, на ${left}`);
      right--;
      push(18, `right steps left, to ${right}`, `right шагает влево, на ${right}`);
      // After a found triple, left steps over the numbers equal to its middle one, t[1]: they would give it again.
      for (;;) {
        if (!(left < right)) {
          push(19, `${left} < ${right} is false: nothing left to skip`, `${left} < ${right} неверно: пропускать нечего`);
          break;
        }
        const v = at(left);
        if (v !== a) {
          push(19, `nums[${left}] = ${v} differs from t[1] = ${a}: not a repeat`, `nums[${left}] = ${v} не равно t[1] = ${a}: это не повтор`);
          break;
        }
        push(19, `nums[${left}] = ${v} is t[1] again: the same triple would come out`, `nums[${left}] = ${v} — снова t[1]: получилась бы та же тройка`);
        left++;
        push(20, `Skip the repeated ${v}: left = ${left}`, `Пропускаем повторное ${v}: left = ${left}`);
      }
    }
    push(
      8,
      left === right
        ? `${left} < ${right} is false: the pointers met, no more pairs for ${x}`
        : `${left} < ${right} is false: the pointers crossed, no more pairs for ${x}`,
      left === right
        ? `${left} < ${right} неверно: указатели встретились, пар для ${x} больше нет`
        : `${left} < ${right} неверно: указатели разминулись, пар для ${x} больше нет`,
    );
  }
  finished = true;
  push(21, `Every i is done: return ${lists(triples)}`, `Все i пройдены: возвращаем ${lists(triples)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: '3sum',
  pattern: 'two-pointers',
  titleRu: 'Сумма трёх чисел',
  hook: T('Sort, fix one number and close in on the other two with two pointers: O(n²) time.', 'Сортируем, фиксируем одно число и ищем пару двумя указателями навстречу — O(n²).'),
  retold: T(
    `You get an array of numbers. Find every triple of numbers from three different places in the array that adds up to 0. Each triple goes into the answer once, even if the array lets you build it in several ways. Our example: ${list(INPUT)} — the answer is [-2, 0, 2] and [-1, 0, 1].`,
    `Дан массив чисел. Нужно найти все тройки чисел из трёх разных мест массива с суммой 0. Каждая тройка попадает в ответ один раз, даже если её можно собрать из массива несколькими способами. Наш пример: ${list(INPUT)} — ответ [-2, 0, 2] и [-1, 0, 1].`,
  ),
  example: T(
    `${list(INPUT)}, sorted into ${list(NUMS)}. i fixes one number, left and right walk towards each other looking for the other two.`,
    `${list(INPUT)}, после сортировки ${list(NUMS)}. i фиксирует одно число, left и right идут навстречу и ищут два других.`,
  ),
  why: {
    en: [
      'Fix one number, nums[i], and the other two must add up to -nums[i]. In a sorted array that is Two Sum II: left and right walk towards each other, and each move rules a number out for good.',
      'After sorting, equal numbers stand side by side, so a repeat is easy to spot. If nums[i] equals the number before it, its triples are already found and i skips it; after a found triple, left steps over the copies of its middle number the same way.',
      'Each triple is found once, when i first stands on its smallest number: the loop tries every first number, and the pair search sees every pair to the right of it.',
    ],
    ru: [
      'Зафиксируем одно число, nums[i], — тогда два других должны дать в сумме -nums[i]. В отсортированном массиве это Two Sum II: left и right идут навстречу, и каждый сдвиг отбрасывает число навсегда.',
      'После сортировки одинаковые числа стоят рядом, поэтому повтор легко заметить. Если nums[i] равно предыдущему числу, его тройки уже найдены, и i его пропускает; после найденной тройки left так же перешагивает копии её среднего числа.',
      'Каждая тройка находится один раз — когда i впервые встаёт на её самое маленькое число: цикл перебирает все первые числа, а поиск пары видит все пары правее.',
    ],
  },
  complexity: T(
    'Time O(n²): sorting takes O(n log n), then for each of the n values of i the pointers cross the rest of the array once. Memory O(1) not counting the answer: the array is sorted in place, and no set is needed to catch repeats.',
    'Время O(n²): сортировка занимает O(n log n), а потом для каждого из n значений i указатели проходят остаток массива один раз. Память O(1) без учёта ответа: массив сортируем на месте, а для повторов не нужно множество.',
  ),
  code: [
    'function threeSum(nums):',
    '    sort(nums)',
    '    triples = []',
    '    for i from 0 to len(nums) - 3:',
    '        if i > 0 and nums[i] == nums[i - 1]:',
    '            continue',
    '        left = i + 1',
    '        right = len(nums) - 1',
    '        while left < right:',
    '            sum = nums[i] + nums[left] + nums[right]',
    '            if sum < 0:',
    '                left = left + 1',
    '            else if sum > 0:',
    '                right = right - 1',
    '            else:',
    '                t = [nums[i], nums[left], nums[right]]',
    '                add t to triples',
    '                left = left + 1',
    '                right = right - 1',
    '                while left < right and nums[left] == t[1]:',
    '                    left = left + 1',
    '    return triples',
  ],
  legend: [
    ['alt', T('the fixed number nums[i]', 'зафиксированное число nums[i]')],
    ['cur', T('the pair under left and right', 'пара под left и right')],
    ['fr', T('still possible', 'ещё возможны')],
    ['out', T('ruled out or skipped', 'отброшены или пропущены')],
    ['done', T('a triple with sum 0', 'тройка с суммой 0')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    const y = 118;
    const below = view.before
      ? row(lang === 'ru' ? 'до сортировки' : 'before sorting', view.before, y, { x0: 116, state: 'new' })
      : row(
          'triples',
          view.triples.map((t): [string, CellState] => [t.join(', '), 'done']),
          y,
          { x0: 116, w: 84 },
        );
    return svg(156, a.svg + below, list(INPUT));
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 21 ? last.vars.find(([k]) => k === 'triples')?.[1] : undefined;
    // Brute force: every three positions, each triple sorted and kept once.
    const seen = new Map<string, number[]>();
    for (let p = 0; p < N; p++)
      for (let q = p + 1; q < N; q++)
        for (let r = q + 1; r < N; r++) {
          const t = [INPUT[p] ?? 0, INPUT[q] ?? 0, INPUT[r] ?? 0].sort((u, v) => u - v);
          if (t[0]! + t[1]! + t[2]! === 0) seen.set(t.join(), t);
        }
    const want = lists([...seen.values()].sort((u, v) => u[0]! - v[0]! || u[1]! - v[1]!));
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
