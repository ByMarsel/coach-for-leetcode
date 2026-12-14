// 34. Find First and Last Position of Element in Sorted Array, on our own example: two binary searches that do not stop
// on a match. The first writes the match down and keeps going left, the second keeps going right.
import { T, W, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 3, 3, 3, 3, 3, 6, 8];
const TARGET = 3;
const AY = 52;

type Ptr = [number | null, string];
// pass: which search runs, 1 for the first target and 2 for the last, or none before and after them.
// first and last are marked above the array, so their labels never crowd lo, mid and hi under it.
type View = { states: CellState[]; ptrs: Ptr[]; pass: 1 | 2 | null; first: number | null; last: number | null };

const at = (k: number): number => NUMS[k] ?? NaN;
const numbersRu = (n: number): string => `${n} ${n === 1 ? 'число' : n >= 2 && n <= 4 ? 'числа' : 'чисел'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let first: number | null = null;
  let last: number | null = null;
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let pass: 1 | 2 | null = null;
  let over = false;
  const vars = (): [string, string][] => [
    ['first', show(first)],
    ['last', show(last)],
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: NUMS.map((_, k): CellState => {
      if (k === first || k === last) return 'done';
      if (over || (lo !== null && hi !== null && !inRange(k))) return 'out';
      return k === mid ? 'cur' : 'fr';
    }),
    ptrs: over ? [] : [[lo, 'lo'], ...(mid !== null && inRange(mid) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    pass,
    first: first !== null && first >= 0 ? first : null,
    last: last !== null && last >= 0 ? last : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  const left = (n: number): [string, string] => (n === 1 ? ['one number left', 'осталось одно число'] : [`${n} numbers left`, `осталось ${numbersRu(n)}`]);

  first = -1;
  last = -1;
  push(1, `No ${TARGET} found yet: first = last = -1`, 'Ни одной тройки ещё не нашли: first = last = -1');
  pass = 1;
  lo = 0;
  hi = NUMS.length - 1;
  push(2, `Search 1, for the first ${TARGET}: lo = 0, hi = ${hi}`, `Поиск 1, первой тройки: lo = 0, hi = ${hi}`);
  while (lo <= hi) {
    const [en, ru] = left(hi - lo + 1);
    push(3, `${lo} <= ${hi}: ${en}`, `${lo} <= ${hi}: ${ru}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    if (m < TARGET) {
      lo = mid + 1;
      push(5, `${m} < ${TARGET}: the first ${TARGET} is after it, lo = ${lo}`, `${m} < ${TARGET}: первая тройка правее, lo = ${lo}`);
      continue;
    }
    push(5, `${m} is not less than ${TARGET}`, `${m} не меньше ${TARGET}`);
    if (m === TARGET) {
      const before = first;
      first = mid;
      push(
        7,
        before === -1 ? `A ${TARGET}! Write it down, first = ${mid}, but it may not be the first one` : `Another ${TARGET}, further left: first = ${mid}`,
        before === -1 ? `Тройка! Запоминаем first = ${mid}, но она может быть не первой` : `Ещё одна тройка, левее: first = ${mid}`,
      );
    } else push(7, `${m} is bigger than ${TARGET}: not a match`, `${m} больше ${TARGET}: это не тройка`);
    hi = mid - 1;
    push(8, `Don't stop: an earlier ${TARGET} may exist, hi = ${hi}`, `Не останавливаемся: левее может быть ещё тройка, hi = ${hi}`);
  }
  push(3, `lo = ${lo} > hi = ${hi}: search 1 is over, first = ${first}`, `lo = ${lo} > hi = ${hi}: поиск 1 закончен, first = ${first}`);
  pass = 2;
  lo = 0;
  hi = NUMS.length - 1;
  mid = null;
  push(9, `Search 2, for the last ${TARGET}: lo = 0, hi = ${hi} again`, `Поиск 2, последней тройки: снова lo = 0, hi = ${hi}`);
  while (lo <= hi) {
    const [en, ru] = left(hi - lo + 1);
    push(10, `${lo} <= ${hi}: ${en}`, `${lo} <= ${hi}: ${ru}`);
    mid = Math.floor((lo + hi) / 2);
    push(11, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    if (m > TARGET) {
      hi = mid - 1;
      push(12, `${m} > ${TARGET}: the last ${TARGET} is before it, hi = ${hi}`, `${m} > ${TARGET}: последняя тройка левее, hi = ${hi}`);
      continue;
    }
    push(12, `${m} is not greater than ${TARGET}`, `${m} не больше ${TARGET}`);
    if (m === TARGET) {
      const before = last;
      last = mid;
      push(
        14,
        before === -1 ? `A ${TARGET}: last = ${mid}, but it may not be the last one` : `Another ${TARGET}, further right: last = ${mid}`,
        before === -1 ? `Тройка: last = ${mid}, но она может быть не последней` : `Ещё одна тройка, правее: last = ${mid}`,
      );
    } else push(14, `${m} is less than ${TARGET}: not a match`, `${m} меньше ${TARGET}: это не тройка`);
    lo = mid + 1;
    push(15, `Don't stop: a later ${TARGET} may exist, lo = ${lo}`, `Не останавливаемся: правее может быть ещё тройка, lo = ${lo}`);
  }
  push(10, `lo = ${lo} > hi = ${hi}: search 2 is over, last = ${last}`, `lo = ${lo} > hi = ${hi}: поиск 2 закончен, last = ${last}`);
  pass = null;
  over = true;
  push(16, `The 3s run from index ${first} to ${last}: return [${first}, ${last}]`, `Тройки идут с индекса ${first} по ${last}: возвращаем [${first}, ${last}]`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-first-and-last-position-of-element-in-sorted-array',
  pattern: 'binary-search',
  titleRu: 'Первая и последняя позиция элемента в отсортированном массиве',
  hook: T('Two binary searches keep going after a match, one to the left and one to the right: O(log n).', 'Два бинарных поиска после совпадения идут дальше: один влево, другой вправо, O(log n).'),
  label: T('Both edges', 'Оба края'),
  retold: T(
    `You get an array sorted in non-decreasing order, so equal numbers stand together, and a target. Return the first and the last index of the target, or [−1, −1] if it is not there, in O(log n) time. Our example: [${NUMS.join(', ')}] and ${TARGET} — the answer is [1, 5].`,
    `Дан массив, отсортированный по неубыванию, так что равные числа стоят рядом, и искомое число. Нужно вернуть первый и последний индекс искомого или [−1, −1], если его нет, за O(log n). Наш пример: [${NUMS.join(', ')}] и ${TARGET} — ответ [1, 5].`,
  ),
  example: T(
    `[${NUMS.join(', ')}], find the edges of the ${TARGET}s. Two searches run one after the other; the matches written down stay lit.`,
    `[${NUMS.join(', ')}], ищем края блока троек. Два поиска идут друг за другом; записанные совпадения остаются подсвеченными.`,
  ),
  why: {
    en: [
      'Finding one 3 is not enough: the answer is the edges of the block of 3s. So on a match the run writes the index down and keeps going, left in the first search and right in the second.',
      'In the first search everything left of lo is smaller than the target, and everything right of hi is the target or bigger. When lo passes hi, the last match written down is the leftmost one. The second search is its mirror.',
      'Stopping at a match and stepping outwards one by one would take O(n) on an array of nothing but 3s. Two searches take O(log n) whatever the block.',
    ],
    ru: [
      'Найти одну тройку мало: ответ — края блока троек. Поэтому при совпадении прогон записывает индекс и идёт дальше: влево в первом поиске, вправо во втором.',
      'В первом поиске всё левее lo меньше искомого, а всё правее hi — искомое или больше. Когда lo обгоняет hi, последнее записанное совпадение — самое левое. Второй поиск — зеркальный.',
      'Если остановиться на совпадении и шагать от него в стороны по одному, на массиве из одних троек выйдет O(n). Два поиска дают O(log n) при любом блоке.',
    ],
  },
  complexity: T(
    'Time O(log n): two binary searches, one after the other. Memory O(1).',
    'Время O(log n): два бинарных поиска друг за другом. Память O(1).',
  ),
  code: [
    'function searchRange(nums, target):',
    '    first = -1; last = -1',
    '    lo = 0; hi = len(nums) - 1',
    '    while lo <= hi:  // search 1: the first target',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] < target: lo = mid + 1',
    '        else:',
    '            if nums[mid] == target: first = mid',
    '            hi = mid - 1  // an earlier one may exist',
    '    lo = 0; hi = len(nums) - 1',
    '    while lo <= hi:  // search 2: the last target',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] > target: hi = mid - 1',
    '        else:',
    '            if nums[mid] == target: last = mid',
    '            lo = mid + 1  // a later one may exist',
    '    return [first, last]',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('written down: first or last', 'записано: first или last')],
  ],
  frames,
  render(view, lang) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs, y: AY });
    let s = a.svg;
    if (view.pass !== null) {
      const title =
        view.pass === 1
          ? lang === 'ru'
            ? 'поиск 1: первая тройка'
            : `search 1: the first ${TARGET}`
          : lang === 'ru'
            ? 'поиск 2: последняя тройка'
            : `search 2: the last ${TARGET}`;
      s += text(W / 2, 10, title, 'ts');
    }
    for (const [i, name] of [
      [view.first, 'first'],
      [view.last, 'last'],
    ] as const)
      if (i !== null) s += text(a.X(i) + a.w / 2, 26, name, 'th sm');
    return svg(a.bottom + 4, s, `[${NUMS.join(', ')}], ${TARGET}`);
  },
  check(fs) {
    const end = fs.at(-1);
    const v = (k: string): number => Number(end?.vars.find(([n]) => n === k)?.[1]);
    const want = [NUMS.indexOf(TARGET), NUMS.lastIndexOf(TARGET)];
    const got = [v('first'), v('last')];
    return end?.line === 16 && got.join() === want.join() ? { ok: true } : { ok: false, msg: `returned [${got}], a scan finds [${want}]` };
  },
};

export default walkthrough;
