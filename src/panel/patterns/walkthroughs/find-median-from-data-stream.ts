// 295. Find Median from Data Stream, on our own example and our own sequence of calls: addNum sends a number to the
// half it belongs to, comparing it with the top of low, then evens the sizes; findMedian reads the tops. The 5 is the
// middle number that changes sides: it moves to high when low gets two ahead, and back when high gets ahead.
import { T, W, array, cell, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

// The calls in order: a number is addNum(number), null is findMedian().
const CALLS: (number | null)[] = [5, 8, null, 2, 1, null, 9, null];
const ADDED = CALLS.filter((c): c is number => c !== null);
const CW = 34;
const GAP = 6;
const MID = W / 2;
const HEAP_Y = 116;
const MED_Y = 168;
const fmt = (x: number): string => String(Math.round(x * 10) / 10);

// low and high are kept sorted here; a real heap only promises its top, which is all the run reads.
type View = {
  stream: CellState[];
  at: number | null;
  low: number[];
  high: number[];
  moved: number | null;
  // The tops findMedian reads on this step.
  read: 'low' | 'both' | null;
  medians: string[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let low: number[] | null = null; // ascending, so its max is last
  let high: number[] | null = null; // ascending, so its min is first
  let x: number | null = null;
  let at: number | null = null;
  const medians: string[] = [];
  // Shown with the top first, as a heap hands them out.
  const vars = (): [string, string][] => [
    ['x', show(x)],
    ['low', show(low && [...low].reverse())],
    ['high', show(high)],
  ];
  const view = ({ moved = null, read = null }: { moved?: number | null; read?: View['read'] } = {}): View => ({
    stream: ADDED.map((_, i): CellState => (at === null || i > at ? 'new' : i === at && x !== null ? 'cur' : 'fr')),
    at: x === null ? null : at,
    low: [...(low ?? [])],
    high: [...(high ?? [])],
    moved,
    read,
    medians: [...medians],
  });
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };
  const insert = (h: number[], v: number): void => {
    const i = h.findIndex((y) => y > v);
    h.splice(i < 0 ? h.length : i, 0, v);
  };
  const sizes = (l: number[], h: number[]): [string, string] => [`low has ${l.length}, high has ${h.length}`, `В low ${l.length}, в high ${h.length}`];

  push(1, view(), 'MedianFinder() is created: init runs once', 'Создаём MedianFinder(): init выполняется один раз');
  low = [];
  push(2, view(), 'low: a max-heap for the smaller half, its top is the largest there', 'low — макс-куча для меньшей половины, наверху наибольшее из них');
  high = [];
  push(3, view(), 'high: a min-heap for the larger half, its top is the smallest there', 'high — мин-куча для большей половины, наверху наименьшее из них');

  for (const c of CALLS) {
    if (c === null) {
      x = null;
      push(13, view(), 'findMedian(): the median of the numbers so far', 'findMedian(): медиана пришедших чисел');
      const lowTop = low.at(-1) ?? 0;
      if (low.length > high.length) {
        push(14, view({ read: 'low' }), `low has ${low.length}, high has ${high.length}: the middle number is the top of low`, `В low ${low.length}, в high ${high.length}: среднее число — верх low`);
        medians.push(fmt(lowTop));
        push(15, view({ read: 'low' }), `Return ${lowTop}`, `Возвращаем ${lowTop}`);
      } else {
        const highTop = high[0] ?? 0;
        push(
          14,
          view({ read: 'both' }),
          `Equal halves, ${low.length} and ${high.length}: the middle is between the two tops`,
          `Половины равны, ${low.length} и ${high.length}: середина — между двумя верхами`,
        );
        const m = fmt((lowTop + highTop) / 2);
        medians.push(m);
        push(16, view({ read: 'both' }), `Return (${lowTop} + ${highTop}) / 2 = ${m}`, `Возвращаем (${lowTop} + ${highTop}) / 2 = ${m}`);
      }
      continue;
    }
    at = ADDED.indexOf(c);
    x = c;
    push(4, view(), `addNum(${c})`, `addNum(${c})`);
    const top = low.at(-1);
    if (top === undefined || c <= top) {
      push(
        5,
        view(),
        top === undefined ? `low is empty: ${c} goes to low` : `${c} ≤ ${top}, the top of low: ${c} belongs to the smaller half`,
        top === undefined ? `low пуста: ${c} идёт в low` : `${c} ≤ ${top}, верха low: ${c} — в меньшую половину`,
      );
      insert(low, c);
      push(6, view({ moved: c }), `Push ${c} into low`, `Кладём ${c} в low`);
    } else {
      push(5, view(), `${c} > ${top}, the top of low: ${c} belongs to the larger half`, `${c} > ${top}, верха low: ${c} — в большую половину`);
      insert(high, c);
      push(8, view({ moved: c }), `Push ${c} into high`, `Кладём ${c} в high`);
    }
    const [en, ru] = sizes(low, high);
    if (low.length > high.length + 1) {
      push(9, view(), `${en}: low is two ahead`, `${ru}: low впереди на два`);
      const m = low.pop() ?? 0;
      insert(high, m);
      push(
        10,
        view({ moved: m }),
        `Move ${m}, the top of low, to high: now ${low.length} and ${high.length}`,
        `Переносим ${m}, верх low, в high: теперь ${low.length} и ${high.length}`,
      );
      continue;
    }
    push(9, view(), `${en}: low is not two ahead`, `${ru}: low не впереди на два`);
    if (high.length > low.length) {
      push(11, view(), `${en}: high is ahead`, `${ru}: high впереди`);
      const m = high.shift() ?? 0;
      insert(low, m);
      push(
        12,
        view({ moved: m }),
        `Move ${m}, the top of high, back to low: now ${low.length} and ${high.length}`,
        `Возвращаем ${m}, верх high, в low: теперь ${low.length} и ${high.length}`,
      );
    } else push(11, view(), `${en}: high is not ahead, nothing to move`, `${ru}: high не впереди, переносить нечего`);
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-median-from-data-stream',
  pattern: 'heap',
  titleRu: 'Медиана потока данных',
  hook: T('A max-heap of the low half and a min-heap of the high half: addNum O(log n), findMedian O(1).', 'Макс-куча хранит меньшую половину, мин-куча — большую: addNum за O(log n), findMedian за O(1).'),
  retold: T(
    'Build a class that gets numbers one at a time with addNum and, whenever findMedian is called, returns the median of all the numbers so far: the middle one for an odd count, the average of the two middle ones for an even count. Our example: addNum(5), addNum(8), findMedian(), addNum(2), addNum(1), findMedian(), addNum(9), findMedian() — the medians are 6.5, 3.5 and 5.',
    'Нужно написать класс: он получает числа по одному через addNum и по вызову findMedian возвращает медиану всех пришедших чисел — среднее из них при нечётном количестве и полусумму двух средних при чётном. Наш пример: addNum(5), addNum(8), findMedian(), addNum(2), addNum(1), findMedian(), addNum(9), findMedian() — медианы 6.5, 3.5 и 5.',
  ),
  example: T(
    `addNum gets ${ADDED.join(', ')}, with findMedian() after the 8, the 1 and the 9. In the middle, low grows to the left and high to the right; their tops face each other.`,
    `addNum получает ${ADDED.join(', ')}, а findMedian() вызывается после 8, 1 и 9. Посередине low растёт влево, high — вправо; их верхи смотрят друг на друга.`,
  ),
  why: {
    en: [
      'A number goes to low only if it is no bigger than the top of low, and a number moves only as a top. So everything in low stays at or below everything in high.',
      'After each addNum, low has the same size as high or one more. So the middle of the sorted numbers is right at the tops: the top of low, or the average of both tops.',
      'The 5 shows why both moves are needed: the 1 puts low two ahead and 5 goes to high; the 9 puts high ahead and 5 comes back.',
    ],
    ru: [
      'Число попадает в low, только если оно не больше верха low, а переносятся числа только с верхов. Поэтому всё в low не больше всего в high.',
      'После каждого addNum в low столько же чисел, сколько в high, или на одно больше. Значит, середина отсортированных чисел — прямо на верхах: верх low или среднее двух верхов.',
      'По 5 видно, зачем нужны оба переноса: 1 выводит low вперёд на два, и 5 уходит в high; 9 выводит вперёд high, и 5 возвращается.',
    ],
  },
  complexity: T(
    'addNum: time O(log n), at most two pushes and one pop. findMedian: time O(1), it only reads the tops. Memory O(n) for all the numbers.',
    'addNum: время O(log n), не больше двух добавлений и одного удаления. findMedian: время O(1), он только читает верхи. Память O(n) на все числа.',
  ),
  code: [
    'class MedianFinder:',
    '    function init():',
    '        low = empty max-heap   // smaller half',
    '        high = empty min-heap  // larger half',
    '    function addNum(x):',
    '        if low is empty or x <= max of low:',
    '            push x into low',
    '        else:',
    '            push x into high',
    '        if size of low > size of high + 1:',
    '            push (pop max from low) into high',
    '        else if size of high > size of low:',
    '            push (pop min from high) into low',
    '    function findMedian():',
    '        if size of low > size of high:',
    '            return max of low',
    '        return (max of low + min of high) / 2',
  ],
  legend: [
    ['new', T('not added yet', 'ещё не добавлено')],
    ['cur', T('x, or the number being moved', 'x или переносимое число')],
    ['fr', T('added; in a heap', 'добавлено; в куче')],
    ['alt', T('top of a heap', 'верх кучи')],
    ['done', T('median: tops read, value returned', 'медиана: прочитанные верхи, ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 12, 'addNum(x)', 'th', 'start');
    s += array({ values: ADDED, states: view.stream, y: 26, h: 34, index: false, ptrs: view.at === null ? [] : [[view.at, 'x']] }).svg;
    s += text(MID - 8, HEAP_Y - 12, ru ? 'low, макс-куча' : 'low, max-heap', 'ts', 'end');
    s += text(MID + 8, HEAP_Y - 12, ru ? 'high, мин-куча' : 'high, min-heap', 'ts', 'start');
    s += `<line class="ed-new" x1="${MID}" y1="${HEAP_Y - 20}" x2="${MID}" y2="${HEAP_Y + CW + 6}"/>`;
    const state = (v: number, top: boolean, read: boolean): CellState => (v === view.moved ? 'cur' : top && read ? 'done' : top ? 'alt' : 'fr');
    const n = view.low.length;
    view.low.forEach((v, i) => (s += cell(MID - 8 - (n - i) * (CW + GAP) + GAP, HEAP_Y, CW, CW, state(v, i === n - 1, view.read !== null), v)));
    view.high.forEach((v, i) => (s += cell(MID + 8 + i * (CW + GAP), HEAP_Y, CW, CW, state(v, i === 0, view.read === 'both'), v)));
    if (!n) s += text(MID - 8, HEAP_Y + CW / 2, '—', 'ts', 'end');
    if (!view.high.length) s += text(MID + 8, HEAP_Y + CW / 2, '—', 'ts', 'start');
    s += row('findMedian', view.medians.map((m): [string, CellState] => [m, 'done']), MED_Y, { x0: 104, w: 34 });
    return svg(MED_Y + 34, s, `addNum ${ADDED.join(', ')}`);
  },
  check(fs) {
    const want: string[] = [];
    const seen: number[] = [];
    for (const c of CALLS) {
      if (c !== null) {
        seen.push(c);
        continue;
      }
      const sorted = [...seen].sort((a, b) => a - b);
      const k = sorted.length;
      want.push(fmt(k % 2 ? (sorted[(k - 1) / 2] ?? 0) : ((sorted[k / 2 - 1] ?? 0) + (sorted[k / 2] ?? 0)) / 2));
    }
    const got = fs.at(-1)?.view.medians ?? [];
    return show(got) === show(want) ? { ok: true } : { ok: false, msg: `medians ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
