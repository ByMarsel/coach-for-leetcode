// 167. Two Sum II - Input Array Is Sorted, on our own example: two pointers walk in from both ends of a sorted
// array until their numbers add up to the target; the answer is their positions counted from 1, not their indices.
import { T, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 4, 6, 7, 10, 13];
const TARGET = 16;

type View = { states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left: number | null = null;
  let right: number | null = null;
  let sum: number | null = null;
  let found = false;
  const vars = (): [string, string][] => [['left', show(left)], ['right', show(right)], ['sum', show(sum)]];
  const view = (): View => ({
    states: NUMS.map((_, k) => {
      if (k === left || k === right) return found ? 'done' : 'cur';
      return (left !== null && k < left) || (right !== null && k > right) ? 'out' : 'fr';
    }),
    ptrs: [
      [left, 'left'],
      [right, 'right'],
    ],
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  left = 0;
  push(1, `left starts at the smallest number, ${NUMS[left]}`, `left — на самом маленьком числе, ${NUMS[left]}`);
  right = NUMS.length - 1;
  push(2, `right starts at the largest, ${NUMS[right]}`, `right — на самом большом, ${NUMS[right]}`);
  while (left < right) {
    push(3, `${left} < ${right}: the pointers have not met`, `${left} < ${right}: указатели ещё не встретились`);
    const a = NUMS[left] ?? 0;
    const b = NUMS[right] ?? 0;
    sum = a + b;
    push(4, `Sum: ${a} + ${b} = ${sum}`, `Сумма: ${a} + ${b} = ${sum}`);
    if (sum < TARGET) {
      push(5, `${sum} < ${TARGET}: too small`, `${sum} < ${TARGET}: мало`);
      left++;
      push(
        6,
        `${a} is out for good: even with ${b}, the largest still in play, the sum falls short. left moves to ${left}`,
        `${a} отброшено навсегда: даже с ${b}, самым большим из оставшихся, суммы не хватает. left — на ${left}`,
      );
      continue;
    }
    push(5, `${sum} is not less than ${TARGET}`, `${sum} не меньше ${TARGET}`);
    if (sum > TARGET) {
      push(7, `${sum} > ${TARGET}: too big`, `${sum} > ${TARGET}: много`);
      right--;
      push(
        8,
        `${b} is out for good: even with ${a}, the smallest still in play, the sum is too big. right moves to ${right}`,
        `${b} отброшено навсегда: даже с ${a}, самым маленьким из оставшихся, сумма слишком большая. right — на ${right}`,
      );
      continue;
    }
    push(7, `${sum} is not greater than ${TARGET}`, `${sum} не больше ${TARGET}`);
    found = true;
    push(9, `So ${a} + ${b} is exactly ${TARGET}`, `Значит, ${a} + ${b} ровно ${TARGET}`);
    push(
      10,
      `Positions count from 1: return [${left} + 1, ${right} + 1] = [${left + 1}, ${right + 1}]`,
      `Номера считаются с 1: возвращаем [${left} + 1, ${right} + 1] = [${left + 1}, ${right + 1}]`,
    );
    break;
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'two-sum-ii-input-array-is-sorted',
  pattern: 'two-pointers',
  titleRu: 'Два числа с заданной суммой в отсортированном массиве',
  hook: T('Two pointers from both ends: a small sum moves left inward, a big one moves right inward, O(n).', 'Два указателя с концов: сумма мала — двигаем левый, велика — правый; O(n) и O(1) памяти.'),
  retold: T(
    `You get numbers sorted from smallest to largest and a target sum. Find two numbers that add up to it and return their positions, counting from 1, not from 0. A pair always exists, and one number cannot be taken twice. Our example: [${NUMS.join(', ')}], sum ${TARGET} — the answer is [3, 5]: 6 + 10.`,
    `Даны числа, отсортированные от меньшего к большему, и нужная сумма. Найди два числа, которые дают её вместе, и верни их номера, считая с 1, а не с 0. Пара всегда есть, одно число дважды брать нельзя. Наш пример: [${NUMS.join(', ')}], сумма ${TARGET} — ответ [3, 5]: 6 + 10.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], sum ${TARGET}. The pointers start at both ends: too small — left moves right, too big — right moves left.`,
    `[${NUMS.join(', ')}], сумма ${TARGET}. Указатели стоят на концах: мало — левый идёт вправо, много — правый идёт влево.`,
  ),
  why: {
    en: [
      'The numbers are sorted, so moving left to the right can only make the sum bigger, and moving right to the left can only make it smaller.',
      'A move rules a number out for good. If the sum is too small, the left number with any other number still in play is no bigger, so it has no partner. Too big: the same for the right number.',
      'Unlike the card, the answer is positions counted from 1, not indices: add 1 to each pointer.',
    ],
    ru: [
      'Числа отсортированы, поэтому сдвиг левого вправо может сумму только увеличить, а сдвиг правого влево — только уменьшить.',
      'Сдвиг отбрасывает число навсегда. Если суммы мало, левое число с любым другим из оставшихся даст не больше, значит, пары у него нет. Много — то же для правого.',
      'В отличие от карточки, ответ — номера с 1, а не индексы: к каждому указателю прибавляем 1.',
    ],
  },
  complexity: T(
    'Time O(n): each step moves one pointer inwards, so there are at most n − 1 steps. Memory O(1): only two pointers and a sum.',
    'Время O(n): каждый шаг сдвигает один указатель внутрь, так что шагов не больше n − 1. Память O(1): только два указателя и сумма.',
  ),
  code: [
    'function twoSumSorted(numbers, target):',
    '    left = 0',
    '    right = len(numbers) - 1',
    '    while left < right:',
    '        sum = numbers[left] + numbers[right]',
    '        if sum < target:',
    '            left = left + 1',
    '        else if sum > target:',
    '            right = right - 1',
    '        else:',
    '            return [left + 1, right + 1]',
  ],
  legend: [
    ['fr', T('still possible', 'ещё возможны')],
    ['cur', T('the pair being checked', 'проверяемая пара')],
    ['out', T('ruled out', 'отброшены')],
    ['done', T('the pair found', 'найденная пара')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const get = (name: string) => Number(last.vars.find(([k]) => k === name)?.[1]);
    const got = `${get('left') + 1},${get('right') + 1}`;
    const pairs: string[] = [];
    for (const [a, x] of NUMS.entries()) for (const [b, y] of NUMS.entries()) if (b > a && x + y === TARGET) pairs.push(`${a + 1},${b + 1}`);
    return last.line === 10 && pairs.includes(got)
      ? { ok: true }
      : { ok: false, msg: `returned [${got}], brute force pairs ${pairs.join(' ') || 'none'}` };
  },
};

export default walkthrough;
