// 643. Maximum Average Subarray I, on our own example: one loop slides a window of k numbers and keeps its sum.
// Sums are compared, not averages: k is the same for every window, so the division waits for the very end.
import { T, array, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

export const NUMS = [5, -3, 4, 8, -2, 6, -7];
export const K = 4;
const list = (a: number[]): string => `[${a.join(', ')}]`;
// A negative number in a sum goes in brackets: 5 + (-3), 14 - (-3).
const term = (x: number): string => (x < 0 ? `(${x})` : String(x));

type View = {
  states: CellState[];
  right: number | null;
  // right - k, drawn once a number has left the window.
  gone: number | null;
  sum: string;
  best: string;
  // What the run returned, null before the return.
  answer: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let sum: number | null = null;
  let best: number | null = null;
  let right: number | null = null;
  let bestAt = 0;
  let answer: number | null = null;
  const fmtBest = (): string => (best === null ? '–' : best === -Infinity ? '-∞' : String(best));
  const vars = (): [string, string][] => [
    ['sum', sum === null ? '–' : String(sum)],
    ['best', fmtBest()],
    ['right', right === null ? '–' : String(right)],
  ];
  // lo..hi is in the sum; inc is the number just added, dec the one just taken away.
  const view = (
    lo: number,
    hi: number,
    { inc = -1, dec = -1, sumNote, bestNote }: { inc?: number; dec?: number; sumNote?: string; bestNote?: string } = {},
  ): View => ({
    states: NUMS.map((_, j): CellState => (j === inc ? 'cur' : j === dec ? 'alt' : j >= lo && j <= hi ? 'fr' : j < lo ? 'out' : 'new')),
    right,
    gone: right !== null && right >= K ? right - K : null,
    sum: sumNote ?? (sum === null ? '–' : String(sum)),
    best: bestNote ?? fmtBest(),
    answer,
  });
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  sum = 0;
  push(1, view(0, -1), 'Start with an empty window: sum = 0', 'Начинаем с пустого окна: sum = 0');
  best = -Infinity;
  push(
    2,
    view(0, -1),
    'best = -∞: the numbers can be negative, so the first full window has to win whatever its sum',
    'best = -∞: числа бывают отрицательными, поэтому первое полное окно должно победить при любой сумме',
  );
  for (let r = 0; r < NUMS.length; r++) {
    right = r;
    const x = NUMS[r] ?? 0;
    const lo = Math.max(0, r - K);
    push(3, view(lo, r - 1, { inc: r }), `right = ${r}: nums[${r}] = ${x} comes in`, `right = ${r}: входит nums[${r}] = ${x}`);
    const before = sum;
    sum += x;
    const added = `${before} + ${term(x)} = ${sum}`;
    push(4, view(lo, r - 1, { inc: r, sumNote: added }), `sum = ${added}`, `sum = ${added}`);
    if (r >= K) {
      const y = NUMS[r - K] ?? 0;
      push(
        5,
        view(lo, r - 1, { inc: r }),
        `${r} ≥ k = ${K}: the window holds ${K + 1} numbers, one too many. nums[${r - K}] = ${y} has to leave`,
        `${r} ≥ k = ${K}: в окне ${K + 1} чисел, одно лишнее. nums[${r - K}] = ${y} должно уйти`,
      );
      const mid = sum;
      sum -= y;
      const taken = `${mid} - ${term(y)} = ${sum}`;
      push(
        6,
        view(r - K + 1, r - 1, { inc: r, dec: r - K, sumNote: taken }),
        `sum = ${taken}: now it is the sum of ${list(NUMS.slice(r - K + 1, r + 1))}`,
        `sum = ${taken}: теперь это сумма ${list(NUMS.slice(r - K + 1, r + 1))}`,
      );
    } else {
      push(5, view(lo, r, {}), `${r} < k = ${K}: nothing leaves yet, the window is still filling up`, `${r} < k = ${K}: пока ничего не уходит, окно ещё набирается`);
    }
    const from = Math.max(0, r - K + 1);
    if (r < K - 1) {
      push(
        7,
        view(from, r),
        `${r} < k - 1 = ${K - 1}: only ${r + 1} of ${K} numbers, too few to compare`,
        `${r} < k - 1 = ${K - 1}: только ${r + 1} из ${K} чисел, сравнивать рано`,
      );
      continue;
    }
    const win = list(NUMS.slice(from, r + 1));
    push(7, view(from, r), `The window ${win} is full: compare its sum with best`, `Окно ${win} полное: сравниваем его сумму с best`);
    const prev = best;
    best = Math.max(best, sum);
    const prevText = prev === -Infinity ? '-∞' : String(prev);
    if (best > prev) bestAt = from;
    push(
      8,
      view(from, r, { bestNote: `max(${prevText}, ${sum}) = ${best}` }),
      best > prev ? `${sum} beats ${prevText}: best = ${best}` : `${sum} does not beat ${prevText}: best stays ${best}`,
      best > prev ? `${sum} больше ${prevText}: best = ${best}` : `${sum} не больше ${prevText}: best остаётся ${best}`,
    );
  }
  answer = best / K;
  const top = list(NUMS.slice(bestAt, bestAt + K));
  f.push({
    line: 9,
    vars: vars(),
    cap: T(
      `Every window has the same k = ${K}, so the largest sum gives the largest average. Divide once: return ${best} / ${K} = ${answer}, the average of ${top}`,
      `У всех окон одно и то же k = ${K}, поэтому наибольшая сумма даёт наибольшее среднее. Делим один раз: возвращаем ${best} / ${K} = ${answer}, это среднее ${top}`,
    ),
    view: {
      states: NUMS.map((_, j): CellState => (j >= bestAt && j < bestAt + K ? 'done' : 'new')),
      right: null,
      gone: null,
      sum: String(sum),
      best: `${best} / ${K} = ${answer}`,
      answer,
    },
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'maximum-average-subarray-i',
  pattern: 'sliding-window',
  titleRu: 'Максимальное среднее подмассива I',
  hook: T('Slide a window of k numbers, adding the one that enters and dropping the one that leaves: O(n).', 'Сдвигаем окно из k чисел: прибавляем вошедшее и вычитаем вышедшее — O(n).'),
  retold: T(
    `You get an array of numbers and a length k. Among all runs of k numbers in a row, find the largest average. Our example: ${list(NUMS)} and k = ${K} — the answer is 4: the run [4, 8, -2, 6] sums to 16, and 16 / 4 = 4.`,
    `Дан массив чисел и длина k. Среди всех отрезков из k чисел подряд найди наибольшее среднее. Наш пример: ${list(NUMS)} и k = ${K} — ответ 4: отрезок [4, 8, -2, 6] даёт сумму 16, а 16 / 4 = 4.`,
  ),
  example: T(
    `${list(NUMS)}, k = ${K}. One loop does it all: the number at right comes in, the one at right - k goes out.`,
    `${list(NUMS)}, k = ${K}. Всё делает один цикл: число на right входит, число на right - k выходит.`,
  ),
  why: {
    en: [
      'Next to each other, two windows share k - 1 numbers. So the new sum is the old one plus the number that came in minus the one that left: O(1) per step instead of adding k numbers again.',
      'All windows have the same length k, so the largest sum is the largest average. Comparing sums keeps the numbers whole, and the division happens once, at the end.',
      'best starts at -∞, not 0: if every number were negative, every sum would be below 0, and best = 0 would come out as a wrong answer.',
    ],
    ru: [
      'У двух соседних окон k - 1 общих чисел. Поэтому новая сумма — это старая плюс вошедшее число минус ушедшее: O(1) за шаг вместо того, чтобы снова складывать k чисел.',
      'Длина у всех окон одна — k, поэтому наибольшая сумма и есть наибольшее среднее. Сравниваем суммы, числа остаются целыми, а делим один раз, в конце.',
      'best начинается с -∞, а не с 0: если бы все числа были отрицательными, все суммы были бы меньше 0, и best = 0 стал бы неверным ответом.',
    ],
  },
  complexity: T(
    'Time O(n): each number comes into the window once and leaves once. Memory O(1): only the sum, best and the index.',
    'Время O(n): каждое число один раз входит в окно и один раз выходит. Память O(1): только сумма, best и индекс.',
  ),
  code: [
    'function findMaxAverage(nums, k):',
    '    sum = 0',
    '    best = -infinity',
    '    for right from 0 to len(nums) - 1:',
    '        sum = sum + nums[right]',
    '        if right >= k:',
    '            sum = sum - nums[right - k]',
    '        if right >= k - 1:',
    '            best = max(best, sum)',
    '    return best / k',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('window', 'окно')],
    ['cur', T('number coming in', 'входящее число')],
    ['alt', T('number going out', 'уходящее число')],
    ['out', T('left the window', 'вышло из окна')],
    ['done', T('best window', 'лучшее окно')],
  ],
  frames,
  render(view) {
    const ptrs: [number | null, string][] = [[view.right, 'right']];
    if (view.gone !== null) ptrs.push([view.gone, 'right - k']);
    const a = array({ values: NUMS, states: view.states, ptrs });
    const s =
      text(8, 124, 'sum', 'th', 'start') +
      text(56, 124, view.sum, 't', 'start') +
      text(8, 148, 'best', 'th', 'start') +
      text(56, 148, view.best, 't', 'start');
    return svg(164, a.svg + s, `${list(NUMS)}, k = ${K}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    let want = -Infinity;
    for (let s = 0; s + K <= NUMS.length; s++) want = Math.max(want, NUMS.slice(s, s + K).reduce((p, q) => p + q, 0) / K);
    const got = last.line === 9 ? last.view.answer : null;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
