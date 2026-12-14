// 35. Search Insert Position, on our own example: the target is missing, so the run looks for the first place whose
// number is not less than it. hi starts one past the end, and a mid that may be the place is kept (hi = mid).
import { T, array, svg, show, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 4, 6, 9, 13, 17];
const TARGET = 10;
const N = NUMS.length;
// The places: before each number, and the one after the last number, drawn as an empty cell.
const PLACES = [...NUMS, ''];

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[]; at: number | null };

const placesEn = (n: number): string => `${n} ${n === 1 ? 'place' : 'places'}`;
// Russian plurals for the small counts here: 1 место, 2–4 места, 5+ мест.
const placesRu = (n: number): string => `${n} ${n === 1 ? 'место' : n >= 2 && n <= 4 ? 'места' : 'мест'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: PLACES.map((_, k): CellState => {
      if (done) return k === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      return k === mid ? 'cur' : 'fr';
    }),
    ptrs: done ? [[lo, 'lo, hi']] : [[lo, 'lo'], ...(mid !== null && inRange(mid) && lo !== hi ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    at: done ? lo : null,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = N;
  push(
    2,
    `hi = ${hi}, one past the last number: if ${TARGET} were bigger than all, it would go there`,
    `hi = ${hi}, сразу за последним числом: будь ${TARGET} больше всех, оно встало бы туда`,
  );
  while (lo < hi) {
    const n = hi - lo + 1;
    push(3, `${lo} < ${hi}: ${placesEn(n)} are still possible`, `${lo} < ${hi}: ещё возможны ${placesRu(n)}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const v = NUMS[mid] ?? NaN;
    if (v < TARGET) {
      push(5, `${v} < ${TARGET}: ${TARGET} goes after ${v}`, `${v} < ${TARGET}: ${TARGET} встанет после ${v}`);
      lo = mid + 1;
      push(6, `Drop place ${mid} and everything before it: lo = ${lo}`, `Отбрасываем место ${mid} и всё, что левее: lo = ${lo}`);
    } else {
      push(5, `${v} is not less than ${TARGET}`, `${v} не меньше ${TARGET}`);
      hi = mid;
      push(
        8,
        `So ${TARGET} goes before ${v}, at ${mid} or earlier. Place ${mid} may be the one, so keep it: hi = mid = ${hi}`,
        `Значит, ${TARGET} встанет перед ${v}, на ${mid} или раньше. Место ${mid} может оказаться нужным, оставляем его: hi = mid = ${hi}`,
      );
    }
  }
  push(3, `lo = hi = ${lo}: one place is left`, `lo = hi = ${lo}: осталось одно место`);
  done = true;
  push(
    9,
    `Everything before index ${lo} is less than ${TARGET}, and ${NUMS[lo] ?? ''} and the rest are bigger: return ${lo}`,
    `Всё до индекса ${lo} меньше ${TARGET}, а ${NUMS[lo] ?? ''} и дальше — больше: возвращаем ${lo}`,
  );
  return f;
}

const CELLS_Y = 44;

const walkthrough: Walkthrough<View> = {
  slug: 'search-insert-position',
  pattern: 'binary-search',
  titleRu: 'Поиск позиции вставки',
  hook: T('Binary search for the first number not less than the target, hi starting past the end: O(log n).', 'Бинарный поиск первого числа не меньше цели, hi начинается за концом массива, — O(log n).'),
  retold: T(
    `You get a sorted array of distinct numbers and a target. Return the index of the target if it is there; if not, the index where it would go so the array stays sorted. It has to take O(log n) time. Our example: [${NUMS.join(', ')}] and ${TARGET} — the answer is 4: ${TARGET} goes between 9 and 13.`,
    `Дан отсортированный массив различных чисел и искомое число. Нужно вернуть его индекс, если оно есть, а если нет — индекс, куда его вставить, чтобы порядок не сломался. И всё за O(log n). Наш пример: [${NUMS.join(', ')}] и ${TARGET} — ответ 4: ${TARGET} встанет между 9 и 13.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], where does ${TARGET} go? The empty cell ${N} is the place after the last number.`,
    `[${NUMS.join(', ')}], куда встанет ${TARGET}? Пустая клетка ${N} — место после последнего числа.`,
  ),
  why: {
    en: [
      'The answer is the first index whose number is not less than the target: the target itself if it is there, the next bigger number if not. If every number is smaller, it is the place after the end, so hi starts at len(nums).',
      'If nums[mid] < target, the place is after mid: lo = mid + 1. Otherwise mid may be the place itself, so hi = mid keeps it in the range.',
      'Everything before lo is less than the target, and everything from hi on is not. When lo meets hi, that border is the answer, found or not.',
    ],
    ru: [
      'Ответ — первый индекс, где число не меньше искомого: само искомое, если оно есть, или следующее за ним большее. Если все числа меньше, это место за концом, поэтому hi начинается с len(nums).',
      'Если nums[mid] < target, место правее mid: lo = mid + 1. Иначе mid сам может оказаться этим местом, и hi = mid оставляет его в диапазоне.',
      'Всё до lo меньше искомого, а всё начиная с hi — нет. Когда lo встречает hi, эта граница и есть ответ, нашлось число или нет.',
    ],
  },
  complexity: T(
    'Time O(log n): every step halves the range of places. Memory O(1): three indices.',
    'Время O(log n): каждый шаг делит диапазон мест пополам. Память O(1): три индекса.',
  ),
  code: [
    'function searchInsert(nums, target):',
    '    lo = 0',
    '    hi = len(nums)  // the target may go after the end',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] < target:',
    '            lo = mid + 1  // the place is after mid',
    '        else:',
    '            hi = mid  // mid may be the place: keep it',
    '    return lo',
  ],
  legend: [
    ['fr', T('the place can still be here', 'место ещё может быть здесь')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('ruled out', 'отброшено')],
    ['done', T(`the place for ${TARGET}`, `место для ${TARGET}`)],
  ],
  frames,
  render(view) {
    const a = array({ values: PLACES, states: view.states, ptrs: view.ptrs, y: CELLS_Y });
    let s = a.svg;
    if (view.at !== null) {
      // The new number goes into the gap before the place it takes.
      const x = view.at === 0 ? a.X(0) - 3 : a.X(view.at) - (a.X(view.at) - a.X(view.at - 1) - a.w) / 2;
      s += text(x, 10, TARGET, 'th');
      s += `<path class="mk-cur" d="M${x} ${CELLS_Y - 2} l-5 -8 h10z"/>`;
    }
    return svg(a.bottom + 4, s, `[${NUMS.join(', ')}], ${TARGET}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    let want = NUMS.findIndex((x) => x >= TARGET);
    if (want < 0) want = N;
    return last?.line === 9 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, a linear scan finds ${want}` };
  },
};

export default walkthrough;
