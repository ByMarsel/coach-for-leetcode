// 724. Find Pivot Index, on our own example: one sum of everything up front, then left grows as a running sum
// and right is what is left of the total. The pivot's own number, the 9, counts on neither side.
import { T, W, cell, edge, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [3, -1, 4, 9, 2, 5, -1];
const N = NUMS.length;
const STEP = 38;
const CW = 32;
const PW = 30;
// The value of left before nums[j] sits in the gap before nums[j].
const gapX = (j: number): number => 73 + j * STEP;
const signed = (x: number): string => (x < 0 ? `− ${-x}` : `+ ${x}`);
const minus = (x: number): string => (x < 0 ? `(${x})` : String(x));

type View = {
  nums: CellState[];
  lefts: [number | null, CellState][];
  // The left side covers the gaps 0 to leftEnd; the right side starts after i.
  leftEnd: number | null;
  // The sums drawn under the two sides of i, once they are known.
  left: number | null;
  right: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let total: number | null = null;
  let left: number | null = null;
  let i: number | null = null;
  let right: number | null = null;
  // left at every gap it has reached: lefts[j] is the sum of nums[0..j-1].
  const lefts: number[] = [];
  const vars = (): [string, string][] => [
    ['total', show(total)],
    ['left', show(left)],
    ['i', show(i)],
    ['right', show(right)],
  ];
  // grew: nums[i] has just joined left, so the left side runs up to i + 1 and right is no longer drawn.
  // known: right is worked out for this i (from its line on); before that the old value is not drawn.
  const view = ({ grew = false, pivot = false, known = true }: { grew?: boolean; pivot?: boolean; known?: boolean } = {}): View => ({
    nums: NUMS.map((_, k): CellState => {
      if (i === null) return 'new';
      if (k === i) return pivot ? 'done' : grew ? 'fr' : 'cur';
      if (k < i) return 'fr';
      return known && !grew ? 'alt' : 'new';
    }),
    lefts: Array.from({ length: N + 1 }, (_, j): [number | null, CellState] => {
      const v = lefts[j];
      if (v === undefined) return [null, 'new'];
      return [v, j === lefts.length - 1 ? 'cur' : 'fr'];
    }),
    leftEnd: i === null ? null : grew ? i + 1 : i,
    left: i === null ? null : left,
    right: i === null || grew || !known ? null : right,
  });
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  total = NUMS.reduce((a, b) => a + b, 0);
  push(1, view(), `Add up every number once: total = ${total}`, `Один раз складываем все числа: total = ${total}`);
  left = 0;
  lefts.push(left);
  push(2, view(), 'Nothing is to the left of index 0 yet: left = 0', 'Левее индекса 0 ничего нет: left = 0');
  for (i = 0; i < N; i++) {
    const x = NUMS[i] ?? 0;
    push(3, view({ known: false }), `i = ${i}, nums[${i}] = ${x}`, `i = ${i}, nums[${i}] = ${x}`);
    right = total - left - x;
    const how = `${total} − ${minus(left)} − ${minus(x)} = ${right}`;
    push(
      4,
      view(),
      right === left
        ? `right = ${how}: the ${x} itself is on neither side`
        : `Everything except left and nums[${i}] itself lies to the right: right = ${how}`,
      right === left
        ? `right = ${how}: само число ${x} не входит ни в одну сторону`
        : `Всё, кроме left и самого nums[${i}], лежит правее: right = ${how}`,
    );
    if (left === right) {
      push(5, view({ pivot: true }), `left = right = ${left}: index ${i} is the pivot`, `left = right = ${left}: индекс ${i} — опорный`);
      push(6, view({ pivot: true }), `Return ${i}`, `Возвращаем ${i}`);
      return f;
    }
    push(5, view(), `left ${left} ≠ right ${right}: not the pivot`, `left ${left} ≠ right ${right}: не опорный`);
    const before = left;
    left += x;
    lefts.push(left);
    push(
      7,
      view({ grew: true }),
      `nums[${i}] moves to the left side: left = ${before} ${signed(x)} = ${left}`,
      `nums[${i}] переходит в левую часть: left = ${before} ${signed(x)} = ${left}`,
    );
  }
  i = null;
  push(8, view(), 'No index has equal sides: return -1', 'Ни у одного индекса стороны не равны: возвращаем -1');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-pivot-index',
  pattern: 'prefix-sums',
  titleRu: 'Поиск индекса равновесия',
  hook: T('The right sum is total minus left minus nums[i], so one running sum checks every index: O(n).', 'Правая сумма — это total минус left минус nums[i], и одна бегущая сумма даёт ответ за O(n).'),
  retold: T(
    `You get an array of numbers. Find the pivot index: the sum of the numbers strictly to its left equals the sum of the numbers strictly to its right, and an empty side sums to 0. If there are several, return the leftmost; if there is none, return -1. Our example: [${NUMS.join(', ')}] — the answer is 3: left of the 9 is 3 - 1 + 4 = 6, right of it is 2 + 5 - 1 = 6.`,
    `Дан массив чисел. Нужно найти опорный индекс: сумма чисел строго левее него равна сумме чисел строго правее, а у пустой стороны сумма 0. Если таких индексов несколько — вернуть самый левый, если нет ни одного — вернуть -1. Наш пример: [${NUMS.join(', ')}] — ответ 3: левее девятки 3 - 1 + 4 = 6, правее неё 2 + 5 - 1 = 6.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. Under the numbers is left at every gap it reaches; under them, the sums of the two sides of i.`,
    `[${NUMS.join(', ')}]. Под числами — left в каждом промежутке, до которого он дошёл; ниже — суммы двух сторон от i.`,
  ),
  why: {
    en: [
      'For every i, left + nums[i] + right = total. So right = total − left − nums[i]: one sum up front gives the right side at every index without adding it up again.',
      'left grows by one number per step, so it is the running prefix sum, and no stretch is added up twice.',
      'The check comes before nums[i] joins left, so the number at i counts on neither side. Indices are tried from left to right, so the first match is the leftmost pivot.',
    ],
    ru: [
      'Для любого i: left + nums[i] + right = total. Значит, right = total − left − nums[i]: одна сумма в начале даёт правую сторону у каждого индекса, складывать её заново не нужно.',
      'left растёт на одно число за шаг — это и есть накопленная префиксная сумма, ни один отрезок не складывается дважды.',
      'Проверка идёт до того, как nums[i] уходит в left, поэтому число на i не входит ни в одну сторону. Индексы проверяются слева направо, значит, первое совпадение — самый левый опорный индекс.',
    ],
  },
  complexity: T(
    'Time O(n): one pass for the total and one for the pivot. Memory O(1): only total and left, no array of prefix sums.',
    'Время O(n): один проход ради total и один в поисках индекса. Память O(1): только total и left, массив префиксных сумм не нужен.',
  ),
  code: [
    'function pivotIndex(nums):',
    '    total = sum(nums)',
    '    left = 0',
    '    for i from 0 to len(nums) - 1:',
    '        right = total - left - nums[i]',
    '        if left == right:',
    '            return i',
    '        left = left + nums[i]',
    '    return -1',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('left of i, in left', 'левее i, в left')],
    ['cur', T('current', 'текущее')],
    ['alt', T('right of i, in right', 'правее i, в right')],
    ['done', T('the pivot', 'опорный индекс')],
  ],
  frames,
  render(view) {
    let s = text(8, 27, 'nums', 'ts', 'start') + text(8, 73, 'left', 'ts', 'start');
    view.nums.forEach((st, k) => (s += cell(gapX(k) + 3, 10, CW, 34, st, NUMS[k])));
    view.lefts.forEach(([v, st], j) => (s += edge(gapX(j), 46, gapX(j), 56, 'new') + cell(gapX(j) - PW / 2, 58, PW, 30, st, v)));
    // A bracket under each side of i with its sum; an empty side shows its 0 at the edge.
    const side = (a: number, b: number, sum: number, name: string, st: CellState): string => {
      const xa = gapX(a);
      const xb = gapX(b);
      const bracket = b > a ? cell(xa - 1.5, 92, 3, 11, st) + cell(xb - 1.5, 92, 3, 11, st) + cell(xa - 1.5, 100, xb - xa + 3, 3, st) : '';
      const label = `${name} ${sum}`;
      const half = label.length * 3.3;
      return bracket + text(Math.min(Math.max((xa + xb) / 2, half + 2), W - half - 2), 118, label, 'th sm');
    };
    if (view.leftEnd !== null && view.left !== null) s += side(0, view.leftEnd, view.left, 'left', 'fr');
    if (view.leftEnd !== null && view.right !== null) s += side(view.leftEnd + 1, N, view.right, 'right', 'alt');
    return svg(130, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 6 ? Number(last.vars.find(([k]) => k === 'i')?.[1]) : last.line === 8 ? -1 : null;
    const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
    const want = NUMS.findIndex((_, k) => sum(NUMS.slice(0, k)) === sum(NUMS.slice(k + 1)));
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
