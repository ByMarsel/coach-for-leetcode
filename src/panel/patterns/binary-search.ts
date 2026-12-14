import { T, svg, cell, edge, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import answer from './binary-search-answer.ts';
import rotated from './binary-search-rotated.ts';

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[] };

const NUMS = [2, 5, 8, 12, 16, 23, 38, 56, 72];
const TARGET = 12;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let found = false;
  const vars = (): [string, string][] => [['lo', show(lo)], ['hi', show(hi)], ['mid', show(mid)]];
  const view = (): View => {
    // An old mid that has just been thrown away gets no pointer: it would sit on a faded cell.
    const midPtr: Ptr[] = mid !== null && (found || (lo !== null && hi !== null && mid >= lo && mid <= hi)) ? [[mid, 'mid']] : [];
    return {
      states: NUMS.map((_, k): CellState => {
        if (found && k === mid) return 'done';
        if ((lo !== null && k < lo) || (hi !== null && k > hi)) return 'out';
        return k === mid ? 'cur' : 'fr';
      }),
      ptrs: [[lo, 'lo'], ...midPtr, [hi, 'hi']],
    };
  };
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = NUMS.length - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo <= hi) {
    const n = hi - lo + 1;
    push(3, `${lo} <= ${hi}: ${n} ${n === 1 ? 'number' : 'numbers'} left`, `${lo} <= ${hi}: осталось ${n} ${ruPlural(n, 'число', 'числа', 'чисел')}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const v = NUMS[mid];
    if (v === undefined) break;
    if (v < TARGET) {
      push(5, `${v} < ${TARGET}: look to the right`, `${v} < ${TARGET}: ищем правее`);
      lo = mid + 1;
      push(6, `Drop ${v} and everything before it: lo = ${lo}`, `Отбрасываем ${v} и всё, что левее: lo = ${lo}`);
      continue;
    }
    push(5, `${v} is not less than ${TARGET}`, `${v} не меньше ${TARGET}`);
    if (v > TARGET) {
      push(7, `${v} > ${TARGET}: look to the left`, `${v} > ${TARGET}: ищем левее`);
      hi = mid - 1;
      push(8, `Drop ${v} and everything after it: hi = ${hi}`, `Отбрасываем ${v} и всё, что правее: hi = ${hi}`);
      continue;
    }
    push(7, `${v} is not greater than ${TARGET}`, `${v} не больше ${TARGET}`);
    found = true;
    push(9, `So nums[${mid}] = ${TARGET}: found it`, `Значит, nums[${mid}] = ${TARGET}: нашли`);
    push(10, `${TARGET} is at index ${mid}: return ${mid}`, `${TARGET} стоит на индексе ${mid}: возвращаем ${mid}`);
    break;
  }
  return f;
}

const pattern: Pattern<View> = {
  id: 'binary-search',
  group: 'arrays',
  order: 5,
  name: T('Binary search', 'Бинарный поиск'),
  short: T('Searching sorted data', 'Поиск в отсортированных данных'),
  label: T('Find a number', 'Найти число'),
  variants: [answer, rotated],
  example: T(
    `at which index is ${TARGET} in the sorted array [${NUMS.join(', ')}]? Find it without checking every number in turn. Answer: 3.`,
    `на каком индексе стоит ${TARGET} в отсортированном массиве [${NUMS.join(', ')}]? Найти, не просматривая все числа подряд. Ответ: 3.`,
  ),
  recognise: T(
    'a sorted array, O(log n) in the constraints, or "the smallest value that works" when every bigger value works too.',
    'отсортированный массив, O(log n) в ограничениях или «наименьшее подходящее значение», когда все большие тоже подходят.',
  ),
  idea: T(
    'Look at the middle and decide which half holds the answer; throw the other half away. Each step halves what is left, so even a million items take about twenty steps.',
    'Смотрим на середину и по ней понимаем, в какой половине ответ, а вторую половину выбрасываем. Каждый шаг делит оставшееся пополам, поэтому даже для миллиона элементов хватает примерно двадцати шагов.',
  ),
  how: {
    en: [
      'Set lo and hi to the ends of the range where the answer can be.',
      'Look at the middle and ask a yes-or-no question about it.',
      'Keep the half that can still hold the answer. Move lo or hi past mid, so the range always shrinks.',
      'Stop when you find it. If lo passes hi, the answer is not there.',
    ],
    ru: [
      'Поставь lo и hi на края диапазона, где может быть ответ.',
      'Посмотри на середину и задай про неё вопрос «да или нет».',
      'Оставь половину, где ответ ещё может быть. Сдвигай lo или hi за mid, чтобы диапазон всегда сужался.',
      'Остановись, когда нашёл. Если lo обогнал hi, ответа нет.',
    ],
  },
  code: [
    'function binarySearch(nums, target):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo <= hi:  // ends if not found',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] < target:',
    '            lo = mid + 1',
    '        else if nums[mid] > target:',
    '            hi = mid - 1',
    '        else:',
    '            return mid',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('found', 'найдено')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg);
  },
  uses: [
    {
      name: T('git bisect', 'git bisect'),
      text: T(
        'It finds the commit that broke something. It picks the commit halfway between "still worked" and "already broken", you test it, and half of the history is dropped. Even among 1,000 commits the culprit is found in about 10 tests.',
        'Ищет коммит, который что-то сломал. Берёт коммит посередине между «ещё работало» и «уже сломано», ты его проверяешь, и половина истории отбрасывается. Даже среди 1000 коммитов виновника находят примерно за 10 проверок.',
      ),
    },
    {
      name: T('Database indexes', 'Индексы в базах данных'),
      text: T(
        'Inside each page of an index the keys are kept in order, and PostgreSQL finds the one it needs by halving, not by reading them all.',
        'Внутри каждой страницы индекса ключи лежат по порядку, и PostgreSQL находит нужный делением пополам, а не перебором.',
      ),
    },
    {
      name: T('Python', 'Python'),
      text: T(
        'The bisect module finds where to insert a number into a sorted list so that it stays sorted.',
        'Модуль bisect находит, куда вставить число в отсортированный список, чтобы порядок не сломался.',
      ),
    },
  ],
  thumb() {
    // A tree of halves: each range splits in two, one half is dropped (faded), the other splits again down to the answer.
    const bar = (x: number, y: number, w: number, st: CellState): string => cell(x, y, w, 5, st);
    const link = (x1: number, y1: number, x2: number, y2: number, out = false): string =>
      out ? `<g class="st-out">${edge(x1, y1, x2, y2, 'out')}</g>` : edge(x1, y1, x2, y2, 'tree');
    const links = link(24, 7, 12, 13.5, true) + link(24, 7, 34, 13.5) + link(34, 18.5, 27, 25) + link(34, 18.5, 41, 25, true);
    const bars = bar(15, 2, 18, 'fr') + bar(5, 13.5, 14, 'out') + bar(27, 13.5, 14, 'fr') + bar(22.5, 25, 9, 'cur') + bar(36.5, 25, 9, 'out');
    return `<svg viewBox="0 0 48 32">${links}${bars}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'mid')?.[1]);
    let want = -1;
    for (let k = 0; k < NUMS.length; k++) if (NUMS[k] === TARGET) want = k;
    return last?.line === 10 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, linear scan finds ${want}` };
  },
};

export default pattern;
