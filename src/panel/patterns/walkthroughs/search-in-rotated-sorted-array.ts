// 33. Search in Rotated Sorted Array, on our own example: at each mid one half rises without a drop, and the target is
// either between that half's ends or in the other half. Here the target turns up in the rising half on the right.
import { T, W, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// 2, 5, ..., 36 in order, then rotated so that it starts at 12.
const NUMS = [12, 19, 25, 31, 36, 2, 5, 9];
const TARGET = 5;
const AY = 46;

type Ptr = [number | null, string];
// rising: the half known to rise, drawn with a bracket above it.
type View = { states: CellState[]; ptrs: Ptr[]; rising: [number, number] | null };

const at = (k: number): number => NUMS[k] ?? NaN;
const numbersRu = (n: number): string => `${n} ${n === 1 ? 'число' : n >= 2 && n <= 4 ? 'числа' : 'чисел'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let rising: [number, number] | null = null;
  let found = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: NUMS.map((_, k): CellState => {
      if (found && k === mid) return 'done';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      if (k === mid) return 'cur';
      return rising && k >= rising[0] && k <= rising[1] ? 'alt' : 'fr';
    }),
    ptrs: [[lo, 'lo'], ...(mid !== null && (found || inRange(mid)) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    rising,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = NUMS.length - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo <= hi) {
    rising = null;
    const n = hi - lo + 1;
    push(3, `${lo} <= ${hi}: ${n} ${n === 1 ? 'number' : 'numbers'} left`, `${lo} <= ${hi}: осталось ${numbersRu(n)}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    if (m === TARGET) {
      push(5, `nums[${mid}] = ${m}: this is the target`, `nums[${mid}] = ${m}: это и есть искомое`);
      found = true;
      push(6, `${TARGET} is at index ${mid}: return ${mid}`, `${TARGET} стоит на индексе ${mid}: возвращаем ${mid}`);
      return f;
    }
    push(5, `nums[${mid}] = ${m}, not ${TARGET}`, `nums[${mid}] = ${m}, а не ${TARGET}`);
    const a = at(lo);
    const b = at(hi);
    if (a <= m) {
      rising = [lo, mid];
      push(7, `${a} <= ${m}: no drop between lo and mid, ${a}..${m} rises`, `${a} <= ${m}: между lo и mid спуска нет, ${a}..${m} растёт`);
      if (a <= TARGET && TARGET < m) {
        push(8, `${a} <= ${TARGET} < ${m}: the target is in the rising half`, `${a} <= ${TARGET} < ${m}: искомое в растущей половине`);
        hi = mid - 1;
        push(8, `Keep that half: hi = ${hi}`, `Оставляем эту половину: hi = ${hi}`);
      } else {
        push(
          8,
          `${TARGET} is not between ${a} and ${m}, and a rising piece holds only values between its ends`,
          `${TARGET} не между ${a} и ${m}, а в растущем куске только значения между его краями`,
        );
        lo = mid + 1;
        rising = null;
        push(9, `So it can only be on the right: lo = ${lo}`, `Значит, оно может быть только справа: lo = ${lo}`);
      }
      continue;
    }
    push(7, `${a} > ${m}: the drop is between lo and mid`, `${a} > ${m}: спуск между lo и mid`);
    rising = [mid, hi];
    push(10, `So mid..hi has no drop: ${m}..${b} rises`, `Значит, в mid..hi спуска нет: ${m}..${b} растёт`);
    if (m < TARGET && TARGET <= b) {
      push(11, `${m} < ${TARGET} <= ${b}: the target is in the rising half`, `${m} < ${TARGET} <= ${b}: искомое в растущей половине`);
      lo = mid + 1;
      push(11, `Keep that half: lo = ${lo}`, `Оставляем эту половину: lo = ${lo}`);
    } else {
      push(
        11,
        `${TARGET} is not between ${m} and ${b}, and a rising piece holds only values between its ends`,
        `${TARGET} не между ${m} и ${b}, а в растущем куске только значения между его краями`,
      );
      hi = mid - 1;
      rising = null;
      push(12, `So it can only be on the left: hi = ${hi}`, `Значит, оно может быть только слева: hi = ${hi}`);
    }
  }
  push(13, `lo passed hi: ${TARGET} is not in the array, return -1`, `lo обогнал hi: ${TARGET} в массиве нет, возвращаем -1`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'search-in-rotated-sorted-array',
  pattern: 'binary-search',
  titleRu: 'Поиск в повёрнутом отсортированном массиве',
  hook: T('At each mid one half rises with no drop; check whether the target fits it, drop a half: O(log n).', 'У mid одна половина растёт без скачка; смотрим, там ли цель, и отбрасываем половину, O(log n).'),
  retold: T(
    `A sorted array of distinct numbers was rotated: some numbers from its start moved to its end, keeping their order. Find the index of a target, or return −1 if it is not there, in O(log n) time. Our example: [${NUMS.join(', ')}] and ${TARGET} — the answer is 6.`,
    `Отсортированный массив различных чисел повернули: несколько чисел из начала переехали в конец, не меняя порядка. Нужно найти индекс искомого числа или вернуть −1, если его нет, за O(log n). Наш пример: [${NUMS.join(', ')}] и ${TARGET} — ответ 6.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]: 2..36 in order, rotated to start at 12. Find ${TARGET}. The bracket marks the half that rises with no drop.`,
    `[${NUMS.join(', ')}]: 2..36 по порядку, повёрнутые так, что начинаются с 12. Ищем ${TARGET}. Скобка отмечает половину, которая растёт без спуска.`,
  ),
  why: {
    en: [
      'Cut a rotated array at mid, and at least one side rises with no drop. nums[lo] <= nums[mid] means the left side does; otherwise the right side does.',
      'A rising piece holds exactly the values between its ends, so one check tells whether the target can be in it. If yes, keep that half; if not, the target can only be in the other one.',
      'Either way half the range goes, as in plain binary search. Here the first step drops the left half 12..31, and the second finds 5 between 2 and 9.',
    ],
    ru: [
      'Если разрезать повёрнутый массив на mid, хотя бы одна сторона растёт без спуска. nums[lo] <= nums[mid] значит, что левая, иначе — правая.',
      'В растущем куске лежат ровно значения между его краями, поэтому одна проверка показывает, может ли там быть искомое. Если да, оставляем эту половину, если нет — оно может быть только в другой.',
      'В любом случае половина диапазона уходит, как в обычном бинарном поиске. Здесь первый шаг отбрасывает левую половину 12..31, а второй находит 5 между 2 и 9.',
    ],
  },
  complexity: T(
    'Time O(log n): every step halves the range. Memory O(1): three indices.',
    'Время O(log n): каждый шаг делит диапазон пополам. Память O(1): три индекса.',
  ),
  code: [
    'function search(nums, target):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo <= hi:',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] == target:',
    '            return mid',
    '        if nums[lo] <= nums[mid]:  // lo..mid rises',
    '            if nums[lo] <= target < nums[mid]: hi = mid - 1',
    '            else: lo = mid + 1',
    '        else:  // mid..hi rises',
    '            if nums[mid] < target <= nums[hi]: lo = mid + 1',
    '            else: hi = mid - 1',
    '    return -1',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['alt', T('rises with no drop', 'растёт без спуска')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('found', 'найдено')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs, y: AY });
    let s = a.svg;
    if (view.rising) {
      const [from, to] = view.rising;
      const x1 = a.X(from) + 2;
      const x2 = a.X(to) + a.w - 2;
      const y = 22;
      s += `<path class="ed-alt" fill="none" d="M${x1} ${y + 6} V${y} H${x2} V${y + 6}"/>`;
      const label = lang === 'ru' ? 'растёт' : 'rises';
      const half = label.length * 3.4;
      s += text(Math.min(Math.max((x1 + x2) / 2, half + 2), W - half - 2), y - 11, label, 'ts');
    }
    return svg(a.bottom + 4, s, `[${NUMS.join(', ')}], ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'mid')?.[1]);
    const want = NUMS.indexOf(TARGET);
    return last?.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, a linear scan finds ${want}` };
  },
};

export default walkthrough;
