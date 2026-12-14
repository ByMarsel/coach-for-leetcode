// 704. Binary Search, on our own example: the target is not in the array. The range shrinks down to one number,
// that number is still checked (lo <= hi), and then lo passes hi: nothing is left, return -1.
import { T, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [-4, 0, 3, 9, 14, 20, 27];
const TARGET = 15;

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[] };

const numbersEn = (n: number): string => `${n} ${n === 1 ? 'number' : 'numbers'}`;
// Russian plurals for the small counts here: 1 число, 2–4 числа, 5+ чисел.
const numbersRu = (n: number): string => `${n} ${n === 1 ? 'число' : n >= 2 && n <= 4 ? 'числа' : 'чисел'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: NUMS.map((_, k): CellState => (lo !== null && hi !== null && !inRange(k) ? 'out' : k === mid ? 'cur' : 'fr')),
    // A mid that has just been thrown away gets no pointer: it would sit on a faded cell.
    ptrs: [[lo, 'lo'], ...(mid !== null && inRange(mid) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = NUMS.length - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo <= hi) {
    const n = hi - lo + 1;
    if (n === 1)
      push(3, `${lo} <= ${hi}: one number left, and it still has to be checked`, `${lo} <= ${hi}: осталось одно число, и его тоже надо проверить`);
    else push(3, `${lo} <= ${hi}: ${numbersEn(n)} left`, `${lo} <= ${hi}: осталось ${numbersRu(n)}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const v = NUMS[mid] ?? NaN;
    push(5, `nums[${mid}] = ${v}, not ${TARGET}`, `nums[${mid}] = ${v}, а не ${TARGET}`);
    if (v < TARGET) {
      push(7, `${v} < ${TARGET}: ${TARGET} can only be to the right`, `${v} < ${TARGET}: ${TARGET} может быть только правее`);
      lo = mid + 1;
      push(8, `Drop ${v} and everything before it: lo = ${lo}`, `Отбрасываем ${v} и всё, что левее: lo = ${lo}`);
    } else {
      push(7, `${v} is not less than ${TARGET}`, `${v} не меньше ${TARGET}`);
      hi = mid - 1;
      push(10, `So ${v} > ${TARGET}: drop ${v} and everything after it, hi = ${hi}`, `Значит, ${v} > ${TARGET}: отбрасываем ${v} и всё, что правее, hi = ${hi}`);
    }
  }
  push(3, `lo = ${lo} > hi = ${hi}: the range is empty`, `lo = ${lo} > hi = ${hi}: диапазон пуст`);
  push(
    11,
    `${TARGET} would stand between ${NUMS[hi] ?? ''} and ${NUMS[lo] ?? ''}, but it is not there: return -1`,
    `Место ${TARGET} — между ${NUMS[hi] ?? ''} и ${NUMS[lo] ?? ''}, но его там нет: возвращаем -1`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-search',
  pattern: 'binary-search',
  titleRu: 'Бинарный поиск',
  hook: T('Compare with the middle and throw away the half that cannot hold the target: O(log n).', 'Сравниваем с серединой и отбрасываем половину, где цели быть не может, — O(log n).'),
  retold: T(
    `You get an array of distinct numbers sorted in increasing order and a target number. Return the index of the target, or −1 if it is not in the array, in O(log n) time. Our example: [${NUMS.join(', ')}] and ${TARGET} — the answer is −1: ${TARGET} would stand between 14 and 20, but it is not there.`,
    `Дан массив различных чисел, отсортированный по возрастанию, и искомое число. Нужно вернуть индекс этого числа или −1, если его в массиве нет, причём за O(log n). Наш пример: [${NUMS.join(', ')}] и ${TARGET} — ответ −1: место ${TARGET} между 14 и 20, но его там нет.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], find ${TARGET}. Faded numbers are thrown away: the target cannot be among them.`,
    `[${NUMS.join(', ')}], ищем ${TARGET}. Бледные числа отброшены: искомого среди них быть не может.`,
  ),
  why: {
    en: [
      'The array is sorted, so one comparison with the middle shows which half can hold the target. The other half is thrown away whole.',
      'lo only moves past mid to the right and hi past mid to the left, so the range shrinks on every step and the loop always ends.',
      'The loop runs while lo <= hi, so a range of one number is still checked. When lo passes hi, no place is left where the target could be: it is not in the array.',
    ],
    ru: [
      'Массив отсортирован, поэтому одно сравнение с серединой показывает, в какой половине может быть искомое. Другая половина отбрасывается целиком.',
      'lo сдвигается только правее mid, а hi — только левее, поэтому диапазон сужается на каждом шаге и цикл всегда заканчивается.',
      'Цикл идёт, пока lo <= hi, поэтому диапазон из одного числа тоже проверяется. Когда lo обогнал hi, места для искомого не осталось: его в массиве нет.',
    ],
  },
  complexity: T(
    `Time O(log n): every step halves the range, so ${NUMS.length} numbers take at most 3 checks. Memory O(1): three indices.`,
    `Время O(log n): каждый шаг делит диапазон пополам, поэтому на ${NUMS.length} чисел хватает 3 проверок. Память O(1): три индекса.`,
  ),
  code: [
    'function search(nums, target):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo <= hi:  // one number left still counts',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] == target:',
    '            return mid',
    '        if nums[mid] < target:',
    '            lo = mid + 1',
    '        else:',
    '            hi = mid - 1',
    '    return -1',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg, `[${NUMS.join(', ')}], ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const want = NUMS.indexOf(TARGET);
    return last?.line === 11 && want === -1 ? { ok: true } : { ok: false, msg: `the run ends on line ${last?.line}, a linear scan finds ${want}` };
  },
};

export default walkthrough;
