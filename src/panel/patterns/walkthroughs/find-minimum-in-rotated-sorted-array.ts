// 153. Find Minimum in Rotated Sorted Array, on our own example: compare the middle with the right end. The first mid
// lands on the minimum itself, and hi = mid (not mid - 1) keeps it until the range closes on it.
import { T, W, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// 3, 6, ..., 22 in order, then rotated so that it starts at 15.
const NUMS = [15, 18, 22, 3, 6, 9, 11];
const AY = 46;

type Ptr = [number | null, string];
// part: mid..hi with what the comparison found there, a rise or the drop.
type View = { states: CellState[]; ptrs: Ptr[]; part: { from: number; to: number; rises: boolean } | null };

const at = (k: number): number => NUMS[k] ?? NaN;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let part: View['part'] = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: NUMS.map((_, k): CellState => {
      if (done) return k === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      if (k === mid) return 'cur';
      return part?.rises && k >= part.from && k <= part.to ? 'alt' : 'fr';
    }),
    ptrs: done ? [[lo, 'lo, hi']] : [[lo, 'lo'], ...(mid !== null && inRange(mid) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    part,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = NUMS.length - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo < hi) {
    part = null;
    push(3, `${lo} < ${hi}: ${hi - lo + 1} numbers left`, `${lo} < ${hi}: осталось ${hi - lo + 1} ${hi - lo + 1 <= 4 ? 'числа' : 'чисел'}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    const h = at(hi);
    if (m > h) {
      part = { from: mid, to: hi, rises: false };
      push(
        5,
        `${m} > ${h}: going from mid to hi the numbers fall somewhere. The drop, and the minimum right after it, are after mid`,
        `${m} > ${h}: от mid к hi числа где-то падают. Спуск и минимум сразу за ним — правее mid`,
      );
      lo = mid + 1;
      part = null;
      push(6, `Drop ${m} and everything before it: lo = ${lo}`, `Отбрасываем ${m} и всё, что левее: lo = ${lo}`);
    } else {
      part = { from: mid, to: hi, rises: true };
      push(
        5,
        `${m} <= ${h}: no drop between mid and hi, ${m}..${h} rises. The minimum is ${m} or before it`,
        `${m} <= ${h}: между mid и hi спуска нет, ${m}..${h} растёт. Минимум — ${m} или левее`,
      );
      hi = mid;
      part = null;
      push(
        8,
        `hi = mid = ${hi}, not mid − 1: ${m} itself may be the minimum`,
        `hi = mid = ${hi}, а не mid − 1: ${m} само может оказаться минимумом`,
      );
    }
  }
  push(3, `lo = hi = ${lo}: one number left`, `lo = hi = ${lo}: осталось одно число`);
  done = true;
  push(9, `It is the minimum: return nums[${lo}] = ${at(lo)}`, `Это и есть минимум: возвращаем nums[${lo}] = ${at(lo)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-minimum-in-rotated-sorted-array',
  pattern: 'binary-search',
  titleRu: 'Минимум в повёрнутом отсортированном массиве',
  hook: T('Compare the middle with the right end to see which side holds the drop: O(log n).', 'Сравниваем середину с правым краем и узнаём, с какой стороны обрыв, — O(log n).'),
  retold: T(
    `A sorted array of distinct numbers was rotated: some numbers from its start moved to its end, keeping their order. Find the smallest number in O(log n) time. Our example: [${NUMS.join(', ')}] — the answer is 3.`,
    `Отсортированный массив различных чисел повернули: несколько чисел из начала переехали в конец, не меняя порядка. Нужно найти наименьшее число за O(log n). Наш пример: [${NUMS.join(', ')}] — ответ 3.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]: 3..22 in order, rotated to start at 15. Each step compares nums[mid] with nums[hi].`,
    `[${NUMS.join(', ')}]: 3..22 по порядку, повёрнутые так, что начинаются с 15. Каждый шаг сравнивает nums[mid] с nums[hi].`,
  ),
  why: {
    en: [
      'A rotated sorted array rises, drops once and rises again. The minimum is right after the drop, or at index 0 if there is no drop.',
      'Compare the middle with the right end. If nums[mid] > nums[hi], the drop is between them, so the minimum is after mid. If not, mid..hi rises with no drop, so the minimum is mid or before it.',
      'In the second case hi = mid, not mid − 1: mid may be the minimum itself. Here the very first mid lands on 3, and the range then closes on it.',
    ],
    ru: [
      'Повёрнутый отсортированный массив растёт, один раз падает и снова растёт. Минимум стоит сразу после спуска или на индексе 0, если спуска нет.',
      'Сравниваем середину с правым краем. Если nums[mid] > nums[hi], спуск между ними, и минимум правее mid. Если нет, mid..hi растёт без спуска, и минимум — mid или левее.',
      'Во втором случае hi = mid, а не mid − 1: mid сам может быть минимумом. Здесь уже первый mid попадает на 3, и диапазон потом сходится к нему.',
    ],
  },
  complexity: T(
    'Time O(log n): every step halves the range. Memory O(1): three indices.',
    'Время O(log n): каждый шаг делит диапазон пополам. Память O(1): три индекса.',
  ),
  code: [
    'function findMin(nums):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] > nums[hi]:  // the drop is after mid',
    '            lo = mid + 1',
    '        else:  // no drop: the minimum is mid or before',
    '            hi = mid',
    '    return nums[lo]',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['alt', T('rises from mid to hi', 'растёт от mid до hi')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('the minimum', 'минимум')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs, y: AY });
    let s = a.svg;
    if (view.part) {
      const { from, to, rises } = view.part;
      const x1 = a.X(from) + 2;
      const x2 = a.X(to) + a.w - 2;
      const y = 22;
      s += `<path class="${rises ? 'ed-alt' : 'ed-cur'}" fill="none" d="M${x1} ${y + 6} V${y} H${x2} V${y + 6}"/>`;
      const label = rises ? (lang === 'ru' ? 'растёт' : 'rises') : lang === 'ru' ? 'есть спуск' : 'has the drop';
      const half = label.length * 3.4;
      s += text(Math.min(Math.max((x1 + x2) / 2, half + 2), W - half - 2), y - 11, label, 'ts');
    }
    return svg(a.bottom + 4, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const lo = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    const want = Math.min(...NUMS);
    return last?.line === 9 && at(lo) === want ? { ok: true } : { ok: false, msg: `returned ${at(lo)}, the smallest is ${want}` };
  },
};

export default walkthrough;
