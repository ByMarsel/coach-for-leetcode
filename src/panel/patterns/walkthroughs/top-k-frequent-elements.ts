// 347. Top K Frequent Elements, on our own example: count each number in a map, then run the distinct numbers through
// a min-heap ordered by count and pop the rarest whenever there are k + 1. The 9 is the largest number but the
// rarest, so it is the one that leaves: the heap compares counts, not values.
import { T, array, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { R, heapPop, heapPush, tree, treeBottom, treePos } from './heap-tree.ts';
import type { Slot } from './heap-tree.ts';

const NUMS = [9, 1, 9, 4, 1, 4, 1, 4];
const K = 2;
const COUNT_Y = 92;
const ROOT_Y = 168;

const showMap = (m: Map<number, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : show(null));
const timesEn = (n: number): string => (n === 1 ? 'once' : `${n} times`);
const timesRu = (n: number): string => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'раза' : 'раз'}`;

type View = { nums: CellState[]; at: number | null; counts: [string, CellState][]; heap: Slot[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<number, number> | null = null;
  let heap: number[] | null = null;
  let x: number | null = null;
  // The number lit on the drawing: x while a step works on it.
  let hot: number | null = null;
  // While counting: the index read. While the heap fills: null, x is a key of count.
  let at: number | null = null;
  let counting = true;
  const popped = new Set<number>();
  const c = (v: number): number => count?.get(v) ?? 0;
  const before = (a: number, b: number): boolean => c(a) < c(b);
  const vars = (): [string, string][] => [
    ['count', showMap(count)],
    ['x', show(x)],
    ['heap', show(heap)],
  ];
  const view = ({ root = null, fresh = false, end = false }: { root?: 'alt' | null; fresh?: boolean; end?: boolean } = {}): View => {
    const h = heap ?? [];
    const state = (v: number): CellState => (end && h.includes(v) ? 'done' : popped.has(v) ? 'out' : v === hot ? 'cur' : 'fr');
    return {
      nums: NUMS.map((v, i): CellState => (counting ? (at === null || i > at ? 'new' : i === at ? 'cur' : 'fr') : state(v))),
      at: counting ? at : null,
      counts: [...(count ?? [])].map(([v, n]): [string, CellState] => [`${v}: ${n}`, state(v)]),
      heap: h.map((v, p): Slot => ({
        label: v,
        sub: `×${c(v)}`,
        state: end ? 'done' : fresh && v === hot ? 'cur' : p === 0 && root ? root : 'fr',
      })),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  count = new Map();
  push(1, view(), 'Nothing counted yet: count = {}', 'Пока ничего не посчитано: count = {}');
  for (const [i, v] of NUMS.entries()) {
    at = i;
    x = v;
    hot = v;
    push(2, view(), `Next number: ${v}`, `Следующее число: ${v}`);
    count.set(v, c(v) + 1);
    push(3, view(), `count[${v}] = ${c(v)}`, `count[${v}] = ${c(v)}`);
  }
  counting = false;
  at = null;
  hot = null;
  heap = [];
  push(
    4,
    view(),
    'Every number is counted. Now a min-heap of the numbers, ordered by count: the rarest is on top',
    'Все числа посчитаны. Теперь мин-куча из чисел, упорядоченная по счётчику: наверху самое редкое',
  );
  for (const v of count.keys()) {
    x = v;
    hot = v;
    push(5, view(), `x = ${v}: it appears ${timesEn(c(v))}`, `x = ${v}: встречается ${timesRu(c(v))}`);
    heapPush(heap, v, before);
    push(
      6,
      view({ fresh: true }),
      heap.length === 1
        ? `Push ${v}, count ${c(v)}: the only number in the heap, so it is the root`
        : heap[0] === v
          ? `Push ${v}, count ${c(v)}: the rarest in the heap, so it rises to the root`
          : `Push ${v}, count ${c(v)}: not rarer than the root ${heap[0]}, so it stays below`,
      heap.length === 1
        ? `Кладём ${v}, счётчик ${c(v)}: оно в куче одно, это корень`
        : heap[0] === v
          ? `Кладём ${v}, счётчик ${c(v)}: оно самое редкое в куче и поднимается в корень`
          : `Кладём ${v}, счётчик ${c(v)}: оно не реже корня ${heap[0]}, поэтому остаётся ниже`,
    );
    if (heap.length <= K) {
      push(7, view(), `Size ${heap.length} ≤ ${K}: nothing to pop`, `Размер ${heap.length} ≤ ${K}: убирать нечего`);
      continue;
    }
    const r = heap[0] ?? 0;
    push(
      7,
      view({ root: 'alt' }),
      `Size ${heap.length} > ${K}: the root ${r} has the smallest count, ${c(r)}`,
      `Размер ${heap.length} > ${K}: у корня ${r} самый маленький счётчик, ${c(r)}`,
    );
    heapPop(heap, before);
    popped.add(r);
    const biggest = r === Math.max(...count.keys());
    push(
      8,
      view(),
      biggest ? `Pop ${r}: it is the largest number, but the rarest. The heap compares counts, not values` : `Pop ${r}: it is the rarest`,
      biggest ? `Убираем ${r}: это самое большое число, но самое редкое. Куча сравнивает счётчики, а не значения` : `Убираем ${r}: оно самое редкое`,
    );
  }
  hot = null;
  const kept = heap.map((v) => `${v} (×${c(v)})`);
  push(
    9,
    view({ end: true }),
    `The ${K} most frequent are left: ${kept.join(' and ')}. Return ${show(heap)}`,
    `Остались ${K} самых частых: ${kept.join(' и ')}. Возвращаем ${show(heap)}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'top-k-frequent-elements',
  pattern: 'heap',
  titleRu: 'Топ K частых элементов',
  hook: T('Count each number, then keep a min-heap of k numbers by count, popping the rarest: O(n + m log k).', 'Считаем частоты и держим min-кучу из k чисел по частоте, выкидывая самое редкое, — O(n + m log k).'),
  retold: T(
    `You get an array of integers and a number k. Return the k numbers that appear most often, in any order; the answer is always unique. Our example: [${NUMS.join(', ')}] and k = ${K} — the answer is [4, 1]: 4 and 1 appear 3 times each, 9 only twice.`,
    `Дан массив целых чисел и число k. Нужно вернуть k чисел, которые встречаются чаще всего, в любом порядке; ответ всегда однозначный. Наш пример: [${NUMS.join(', ')}] и k = ${K} — ответ [4, 1]: 4 и 1 встречаются по 3 раза, а 9 — только 2.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], k = ${K}. Top row: the numbers; then their counts; below, the min-heap ordered by count, the count under each number.`,
    `[${NUMS.join(', ')}], k = ${K}. Сверху — числа; под ними — счётчики; ниже — мин-куча по счётчику, счётчик под каждым числом.`,
  ),
  why: {
    en: [
      'The heap is the card’s k largest with another key: it compares how often numbers appear, not the numbers themselves. So 9, the largest number, is popped, because it is the rarest.',
      'Each distinct number goes through the heap once, and whenever there are k + 1 the rarest of them leaves. So the k most frequent stay to the end.',
      'The heap holds at most k + 1 numbers, so with many distinct numbers it is cheaper than sorting all of them by count.',
    ],
    ru: [
      'Куча — те же k наибольших, но с другим ключом: она сравнивает, как часто встречаются числа, а не сами числа. Поэтому уходит 9, самое большое число, — оно самое редкое.',
      'Каждое разное число проходит через кучу один раз, и как только их k + 1, уходит самое редкое. Поэтому до конца остаются k самых частых.',
      'В куче не больше k + 1 чисел, поэтому при большом числе разных значений это дешевле, чем сортировать их все по счётчику.',
    ],
  },
  complexity: T(
    'Time O(n + m log k): one pass to count n numbers, then m distinct numbers through a heap of at most k + 1. Memory O(m) for the counts.',
    'Время O(n + m log k): один проход, чтобы посчитать n чисел, затем m разных чисел через кучу не больше чем из k + 1. Память O(m) на счётчики.',
  ),
  code: [
    'function topKFrequent(nums, k):',
    '    count = empty map  // missing keys: 0',
    '    for each x in nums:',
    '        count[x] = count[x] + 1',
    '    heap = empty min-heap  // ordered by count[x]',
    '    for each x in keys of count:',
    '        push x into heap',
    '        if size of heap > k:',
    '            pop min from heap  // the rarest',
    '    return heap',
  ],
  legend: [
    ['new', T('not counted yet', 'ещё не посчитано')],
    ['cur', T('current x', 'текущее x')],
    ['fr', T('counted; in the heap', 'посчитано; в куче')],
    ['alt', T('root: the rarest in the heap', 'корень: самое редкое в куче')],
    ['out', T('dropped', 'выброшено')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = array({ values: NUMS, states: view.nums, y: 10, h: 34, index: false, ptrs: view.at === null ? [] : [[view.at, 'x']] }).svg;
    s += row('count', view.counts, COUNT_Y, { x0: 104, w: 48 });
    s += text(8, ROOT_Y, ru ? 'мин-куча' : 'min-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, ru ? 'по счётчику' : 'by count', 'ts', 'start');
    s += tree(view.heap, ROOT_Y);
    if (view.heap.length) s += text(treePos(0, ROOT_Y)[0] + R + 8, ROOT_Y, ru ? '← самое редкое' : '← the rarest', 'ts', 'start');
    return svg(treeBottom(K + 1, ROOT_Y, true) + 8, s, `[${NUMS.join(', ')}], k = ${K}`);
  },
  check(fs) {
    const counts = new Map<number, number>();
    for (const v of NUMS) counts.set(v, (counts.get(v) ?? 0) + 1);
    const want = [...counts].sort((a, b) => b[1] - a[1]).slice(0, K).map(([v]) => v).sort((a, b) => a - b);
    const got = (fs.at(-1)?.view.heap ?? []).map((s) => Number(s.label)).sort((a, b) => a - b);
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `returned ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
