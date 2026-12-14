// 209. Minimum Size Subarray Sum, on our own example: grow on the right until the sum reaches the target, then shrink
// from the left while it still does, recording the length at every good window. One new number can let it shrink
// several times in a row; the shortest window, [6, 5], hits the target exactly.
import { T, array, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const NUMS = [3, 1, 4, 2, 6, 5, 1];
export const TARGET = 11;
const list = (a: number[]): string => `[${a.join(', ')}]`;

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  sum: string;
  best: string;
  // What the run returned, null before a return.
  answer: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let sum: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  let best: number | null = null;
  let bestAt = -1;
  let answer: number | null = null;
  const show = (v: number | null): string => (v === null ? '–' : v === Infinity ? '∞' : String(v));
  const vars = (): [string, string][] => [
    ['sum', show(sum)],
    ['left', show(left)],
    ['right', show(right)],
    ['best', show(best)],
  ];
  // The window is left..hi; inc is the number just added, dec the one about to leave; good marks a window at the target.
  const view = (
    hi: number,
    { inc = -1, dec = -1, good = false, sumNote, bestNote }: { inc?: number; dec?: number; good?: boolean; sumNote?: string; bestNote?: string } = {},
  ): View => ({
    states: NUMS.map((_, j): CellState => {
      const lo = left ?? 0;
      if (j === dec) return 'alt';
      if (j === inc) return 'cur';
      if (j >= lo && j <= hi) return good ? 'done' : 'fr';
      return j < lo ? 'out' : 'new';
    }),
    left,
    right,
    sum: sumNote ?? show(sum),
    best: bestNote ?? show(best),
    answer,
  });
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  sum = 0;
  push(1, view(-1), 'The window is empty: sum = 0', 'Окно пустое: sum = 0');
  left = 0;
  push(2, view(-1), 'The window starts at index 0', 'Окно начинается с индекса 0');
  best = Infinity;
  push(3, view(-1), 'No good window yet: best = ∞, so any length beats it', 'Хорошего окна ещё нет: best = ∞, его побьёт любая длина');
  for (let r = 0; r < NUMS.length; r++) {
    right = r;
    const x = NUMS[r] ?? 0;
    push(4, view(r - 1, { inc: r }), `right = ${r}: nums[${r}] = ${x} comes in`, `right = ${r}: входит nums[${r}] = ${x}`);
    const before = sum;
    sum += x;
    push(5, view(r - 1, { inc: r, sumNote: `${before} + ${x} = ${sum}` }), `sum = ${before} + ${x} = ${sum}`, `sum = ${before} + ${x} = ${sum}`);
    let shrunk = false;
    for (;;) {
      const win = list(NUMS.slice(left, r + 1));
      if (sum < TARGET) {
        push(
          6,
          view(r),
          shrunk
            ? `${sum} < ${TARGET}: the window ${win} is no longer enough, stop shrinking`
            : `${sum} < ${TARGET}: ${win} is not enough yet, grow on the right`,
          shrunk
            ? `${sum} < ${TARGET}: окна ${win} уже не хватает, хватит сужать`
            : `${sum} < ${TARGET}: окна ${win} пока не хватает, растём вправо`,
        );
        break;
      }
      push(
        6,
        view(r, { good: true }),
        sum === TARGET
          ? `${sum} ≥ ${TARGET}: exactly the target, and that is enough. ${win} is a good window`
          : shrunk
            ? `${sum} ≥ ${TARGET}: still enough without the number that left, ${win} is good`
            : `${sum} ≥ ${TARGET}: ${win} is a good window, now try to make it shorter`,
        sum === TARGET
          ? `${sum} ≥ ${TARGET}: ровно target, этого достаточно. ${win} — хорошее окно`
          : shrunk
            ? `${sum} ≥ ${TARGET}: хватает и без ушедшего числа, ${win} — хорошее окно`
            : `${sum} ≥ ${TARGET}: ${win} — хорошее окно, теперь пробуем его укоротить`,
      );
      const len = r - left + 1;
      const prev = best;
      best = Math.min(best, len);
      if (best < prev) bestAt = left;
      const prevText = show(prev);
      push(
        7,
        view(r, { good: true, bestNote: `min(${prevText}, ${len}) = ${best}` }),
        best < prev ? `Length ${len} is shorter than ${prevText}: best = ${best}` : `Length ${len} is not shorter than ${prevText}: best stays ${best}`,
        best < prev ? `Длина ${len} меньше ${prevText}: best = ${best}` : `Длина ${len} не меньше ${prevText}: best остаётся ${best}`,
      );
      const y = NUMS[left] ?? 0;
      const mid = sum;
      sum -= y;
      push(
        8,
        view(r, { dec: left, sumNote: `${mid} - ${y} = ${sum}` }),
        `Drop nums[${left}] = ${y} from the left: sum = ${mid} - ${y} = ${sum}`,
        `Убираем слева nums[${left}] = ${y}: sum = ${mid} - ${y} = ${sum}`,
      );
      left++;
      push(9, view(r), `The window now starts at ${left}`, `Теперь окно начинается с ${left}`);
      shrunk = true;
    }
  }
  right = null;
  const top = list(NUMS.slice(bestAt, bestAt + (best ?? 0)));
  const done = (): View => ({ ...view(-1), states: NUMS.map((_, j): CellState => (j >= bestAt && j < bestAt + (best ?? 0) ? 'done' : 'new')), left: null });
  push(10, done(), `best = ${best}, not ∞: some window reached ${TARGET}`, `best = ${best}, не ∞: какое-то окно дотянуло до ${TARGET}`);
  answer = best;
  push(12, done(), `return ${best}: the shortest good window is ${top}`, `возвращаем ${best}: самое короткое хорошее окно — ${top}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-size-subarray-sum',
  pattern: 'sliding-window',
  titleRu: 'Подмассив минимальной длины с заданной суммой',
  hook: T('Grow the window on the right and shrink it from the left while the sum is enough: O(n).', 'Расширяем окно справа и сжимаем слева, пока сумма не меньше target, — O(n).'),
  retold: T(
    `You get an array of positive numbers and a target. Find the length of the shortest run of numbers in a row whose sum is at least the target, or 0 if there is none. Our example: ${list(NUMS)} and target = ${TARGET} — the answer is 2: 6 + 5 = 11.`,
    `Дан массив положительных чисел и число target. Найди длину самого короткого отрезка подряд идущих чисел с суммой не меньше target или 0, если такого нет. Наш пример: ${list(NUMS)} и target = ${TARGET} — ответ 2: 6 + 5 = 11.`,
  ),
  example: T(
    `${list(NUMS)}, target = ${TARGET}. A good window, with a sum of at least ${TARGET}, is drawn as found.`,
    `${list(NUMS)}, target = ${TARGET}. Хорошее окно, с суммой не меньше ${TARGET}, закрашено как найденное.`,
  ),
  why: {
    en: [
      'All numbers are positive, so a longer window has a bigger sum. Once a window is good, every longer window with the same right end is good too, but none of them is shorter: the only ones worth checking come from shrinking.',
      'The length is recorded while shrinking, at each good window, and shrinking goes on until the sum drops below the target. So for every right the shortest good window ending there is measured.',
      'Dropping the number at left is safe: the window from left to right was good and is already measured, and a later window starting at the same left would end further right, so it could only be longer.',
    ],
    ru: [
      'Все числа положительные, поэтому у длинного окна сумма больше. Если окно хорошее, то и все окна длиннее с тем же правым краем хорошие, но короче они не станут: проверять стоит только то, что получится при сужении.',
      'Длина записывается во время сужения, на каждом хорошем окне, а сужаем, пока сумма не станет меньше target. Так для каждого right измеряется самое короткое хорошее окно, которое кончается на нём.',
      'Убирать число на left безопасно: окно от left до right было хорошим и уже измерено, а окно с тем же left и следующим right кончалось бы правее, то есть было бы только длиннее.',
    ],
  },
  complexity: T(
    'Time O(n): right passes each number once and left passes each number at most once, so the inner loop runs at most n times in all. Memory O(1).',
    'Время O(n): right проходит каждое число один раз, left — не больше одного раза, поэтому внутренний цикл за всё время выполняется не больше n раз. Память O(1).',
  ),
  code: [
    'function minSubArrayLen(target, nums):',
    '    sum = 0',
    '    left = 0',
    '    best = infinity',
    '    for right from 0 to len(nums) - 1:',
    '        sum = sum + nums[right]',
    '        while sum >= target:',
    '            best = min(best, right - left + 1)',
    '            sum = sum - nums[left]',
    '            left = left + 1',
    '    if best == infinity:',
    '        return 0',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('number coming in', 'входящее число')],
    ['alt', T('number going out', 'уходящее число')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('good window', 'хорошее окно')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: [[view.left, 'left'], [view.right, 'right']] });
    const s =
      text(8, 124, 'sum', 'th', 'start') +
      text(56, 124, view.sum, 't', 'start') +
      text(200, 124, 'target', 'th', 'start') +
      text(260, 124, TARGET, 't', 'start') +
      text(8, 148, 'best', 'th', 'start') +
      text(56, 148, view.best, 't', 'start');
    return svg(164, a.svg + s, `${list(NUMS)}, target = ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    let want = 0;
    for (let i = 0; i < NUMS.length; i++) {
      let s = 0;
      for (let j = i; j < NUMS.length; j++) {
        s += NUMS[j] ?? 0;
        if (s >= TARGET && (want === 0 || j - i + 1 < want)) want = j - i + 1;
      }
    }
    const got = last.line === 11 ? 0 : last.line === 12 ? last.view.answer : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
