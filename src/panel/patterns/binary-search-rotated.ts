import { T, W, svg, text, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

type Ptr = [number | null, string];
// sorted: the half known to be in order, drawn with a bracket above it.
type View = { states: CellState[]; ptrs: Ptr[]; sorted: [number, number] | null };

// 4, 7, ..., 30 in order, then rotated so that it starts at 21.
const NUMS = [21, 26, 30, 4, 7, 10, 13, 17];
const TARGET = 30;
const AY = 46;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const at = (k: number): number => NUMS[k] ?? NaN;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let sorted: [number, number] | null = null;
  let found = false;
  const vars = (): [string, string][] => [['lo', show(lo)], ['hi', show(hi)], ['mid', show(mid)]];
  const view = (): View => {
    // An old mid that has just been thrown away gets no pointer: it would sit on a faded cell.
    const midPtr: Ptr[] = mid !== null && (found || (lo !== null && hi !== null && mid >= lo && mid <= hi)) ? [[mid, 'mid']] : [];
    return {
      states: NUMS.map((_, k): CellState => {
        if (found && k === mid) return 'done';
        if ((lo !== null && k < lo) || (hi !== null && k > hi)) return 'out';
        if (k === mid) return 'cur';
        return sorted && k >= sorted[0] && k <= sorted[1] ? 'alt' : 'fr';
      }),
      ptrs: [[lo, 'lo'], ...midPtr, [hi, 'hi']],
      sorted,
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = NUMS.length - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo <= hi) {
    const n = hi - lo + 1;
    sorted = null;
    push(3, `${lo} <= ${hi}: ${n} ${n === 1 ? 'number' : 'numbers'} left`, `${lo} <= ${hi}: осталось ${n} ${ruPlural(n, 'число', 'числа', 'чисел')}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    if (m === TARGET) {
      push(5, `nums[${mid}] = ${m}: this is the target`, `nums[${mid}] = ${m}: это и есть цель`);
      found = true;
      push(6, `${TARGET} is at index ${mid}: return ${mid}`, `${TARGET} стоит на индексе ${mid}: возвращаем ${mid}`);
      break;
    }
    push(5, `nums[${mid}] = ${m}, not ${TARGET}`, `nums[${mid}] = ${m}, а не ${TARGET}`);
    const a = at(lo);
    const b = at(hi);
    if (a <= m) {
      sorted = [lo, mid];
      push(
        7,
        `${a} <= ${m}: no drop between lo and mid, so ${a}..${m} is sorted`,
        `${a} <= ${m}: между lo и mid спуска нет, значит, ${a}..${m} отсортирована`,
      );
      if (a <= TARGET && TARGET < m) {
        push(8, `${a} <= ${TARGET} < ${m}: the target is in the sorted half`, `${a} <= ${TARGET} < ${m}: цель в отсортированной половине`);
        hi = mid - 1;
        push(8, `Keep that half: hi = ${hi}`, `Оставляем эту половину: hi = ${hi}`);
      } else {
        push(
          8,
          `${TARGET} is not in ${a}..${m}: a sorted range holds only values between its ends`,
          `${TARGET} не попадает в ${a}..${m}: в отсортированном куске только значения между его краями`,
        );
        lo = mid + 1;
        sorted = null;
        push(9, `So it can only be on the right: lo = ${lo}`, `Значит, она может быть только справа: lo = ${lo}`);
      }
      continue;
    }
    push(7, `${a} > ${m}: the left half has the drop, it is not sorted`, `${a} > ${m}: в левой половине есть спуск, она не отсортирована`);
    sorted = [mid, hi];
    push(10, `So the right half, ${m}..${b}, is sorted`, `Значит, отсортирована правая половина, ${m}..${b}`);
    if (m < TARGET && TARGET <= b) {
      push(11, `${m} < ${TARGET} <= ${b}: the target is in the sorted half`, `${m} < ${TARGET} <= ${b}: цель в отсортированной половине`);
      lo = mid + 1;
      push(11, `Keep that half: lo = ${lo}`, `Оставляем эту половину: lo = ${lo}`);
    } else {
      push(
        11,
        `${TARGET} is not in ${m}..${b}: a sorted range holds only values between its ends`,
        `${TARGET} не попадает в ${m}..${b}: в отсортированном куске только значения между его краями`,
      );
      hi = mid - 1;
      sorted = null;
      push(12, `So it can only be on the left: hi = ${hi}`, `Значит, она может быть только слева: hi = ${hi}`);
    }
  }
  return f;
}

const variant: Variant<View> = {
  id: 'rotated',
  label: T('Rotated array', 'Повёрнутый массив'),
  example: T(
    `a sorted array was rotated: its start moved to the end, giving [${NUMS.join(', ')}]. Find the index of ${TARGET} without checking every number in turn. Answer: 2.`,
    `отсортированный массив повернули: начало переехало в конец, получилось [${NUMS.join(', ')}]. Найти индекс числа ${TARGET}, не просматривая все числа подряд. Ответ: 2.`,
  ),
  idea: T(
    'The same, but the array is rotated, as if it were cut and its pieces swapped. Cut it in the middle and one half is still sorted, which tells you where to go next.',
    'То же, но массив повёрнут, будто его разрезали и переставили куски. Если разрезать его посередине, одна половина всё равно отсортирована, и по ней видно, куда идти дальше.',
  ),
  how: {
    en: [
      'Spot it: the array is "sorted, but rotated", or it rises and then falls, and you still need O(log n).',
      'At each mid, find the half you can trust: compare nums[lo] with nums[mid] to see which half is sorted.',
      'Check whether the target lies between the ends of the sorted half. Keep that half if it does, the other half if not.',
      'To find the minimum of a rotated array, compare nums[mid] with nums[hi]: if nums[mid] > nums[hi], the drop and the minimum are to the right of mid, else at mid or to its left.',
      'To find a peak, compare nums[mid] with its neighbour nums[mid + 1]: if the next one is bigger, a peak is to the right, else at mid or to the left.',
    ],
    ru: [
      'Как узнать: массив «отсортирован, но повёрнут» или сначала растёт, а потом падает, а нужно всё равно O(log n).',
      'На каждом mid найди половину, которой можно верить: сравни nums[lo] и nums[mid] и пойми, какая половина отсортирована.',
      'Проверь, лежит ли цель между краями отсортированной половины. Если да, оставь её, если нет — другую.',
      'Минимум повёрнутого массива ищут так же, сравнивая nums[mid] с nums[hi]: если nums[mid] > nums[hi], спуск и минимум правее mid, иначе на mid или левее.',
      'Пик ищут, сравнивая nums[mid] с соседом nums[mid + 1]: если сосед больше, пик правее, иначе на mid или левее.',
    ],
  },
  code: [
    'function searchRotated(nums, target):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo <= hi:  // ends if not found',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] == target:',
    '            return mid',
    '        if nums[lo] <= nums[mid]:  // left half is sorted',
    '            if nums[lo] <= target < nums[mid]: hi = mid - 1',
    '            else: lo = mid + 1',
    '        else:  // right half is sorted',
    '            if nums[mid] < target <= nums[hi]: lo = mid + 1',
    '            else: hi = mid - 1',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['alt', T('the sorted half', 'отсортированная половина')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('found', 'найдено')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs, y: AY });
    let s = a.svg;
    if (view.sorted) {
      const [from, to] = view.sorted;
      const x1 = a.X(from) + 2;
      const x2 = a.X(to) + a.w - 2;
      const y = 22;
      s += `<path class="ed-alt" fill="none" d="M${x1} ${y + 6} V${y} H${x2} V${y + 6}"/>`;
      const label = lang === 'ru' ? 'отсортирована' : 'sorted';
      const half = label.length * 3.4;
      s += text(Math.min(Math.max((x1 + x2) / 2, half + 2), W - half - 2), y - 11, label, 'ts');
    }
    return svg(a.bottom + 4, s);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'mid')?.[1]);
    const want = NUMS.indexOf(TARGET);
    return last?.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, linear scan finds ${want}` };
  },
};

export default variant;
