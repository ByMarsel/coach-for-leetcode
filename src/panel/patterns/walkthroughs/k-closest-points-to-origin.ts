// 973. K Closest Points to Origin, on our own example: the card's k largest flipped. A max-heap ordered by the squared
// distance keeps the k closest points, with the farthest of them on top; a new point replaces the root only if it is
// closer. No square root: squares keep the order of distances.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { R, heapPop, heapPush, tree, treeBottom, treePos } from './heap-tree.ts';
import type { Slot } from './heap-tree.ts';

const POINTS: [number, number][] = [
  [2, 2],
  [-3, 1],
  [1, 0],
  [0, -4],
  [-1, -2],
  [3, 3],
];
const K = 3;
const ROOT_Y = 124;

const pt = (i: number): [number, number] => POINTS[i] ?? [0, 0];
const dist = (i: number): number => pt(i)[0] ** 2 + pt(i)[1] ** 2;
const name = (i: number): string => `(${pt(i)[0]}, ${pt(i)[1]})`;
const sq = (v: number): string => (v < 0 ? `(${v})²` : `${v}²`);
// The max-heap: the farther point belongs above.
const before = (a: number, b: number): boolean => dist(a) > dist(b);

type View = { pts: CellState[]; ds: (number | null)[]; at: number | null; heap: Slot[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let heap: number[] | null = null;
  let x: number | null = null;
  let y: number | null = null;
  let d: number | null = null;
  let at: number | null = null;
  let read = 0;
  const dropped = new Set<number>();
  const vars = (): [string, string][] => [
    ['x', show(x)],
    ['y', show(y)],
    ['d', show(d)],
    ['heap', show(heap && heap.map(name))],
  ];
  const view = ({ root = null, fresh = false, end = false }: { root?: 'alt' | null; fresh?: boolean; end?: boolean } = {}): View => {
    const h = heap ?? [];
    return {
      pts: POINTS.map((_, i): CellState => {
        if (h.includes(i)) return end ? 'done' : fresh && i === at ? 'cur' : 'fr';
        if (dropped.has(i)) return 'out';
        return i === at ? 'cur' : 'new';
      }),
      ds: POINTS.map((_, i) => (i < read ? dist(i) : null)),
      at: end ? null : at,
      heap: h.map((i, p): Slot => ({
        label: dist(i),
        sub: name(i),
        state: end ? 'done' : fresh && i === at ? 'cur' : p === 0 && root ? root : 'fr',
      })),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  heap = [];
  push(
    1,
    view(),
    `The heap will keep the ${K} closest points, with the farthest of them on top`,
    `В куче будут ${K} самые близкие точки, наверху — самая дальняя из них`,
  );
  for (const [i, [px, py]] of POINTS.entries()) {
    at = i;
    x = px;
    y = py;
    push(2, view(), `Next point: ${name(i)}`, `Следующая точка: ${name(i)}`);
    d = dist(i);
    read = i + 1;
    const how = `${sq(px)} + ${sq(py)} = ${d}`;
    push(
      3,
      view(),
      i === 0 ? `d = ${how}: the distance squared. No square root: squares of distances are in the same order` : `d = ${how}`,
      i === 0 ? `d = ${how}: квадрат расстояния. Корень не нужен: квадраты расстояний идут в том же порядке` : `d = ${how}`,
    );
    if (heap.length < K) {
      push(4, view(), `Size ${heap.length} < ${K}: there is room`, `Размер ${heap.length} < ${K}: есть место`);
      heapPush(heap, i, before);
      push(
        5,
        view({ fresh: true }),
        heap.length > 1 && heap[0] === i ? `Push ${name(i)}: the farthest so far, so it is the root` : `Push ${name(i)} with d = ${d}`,
        heap.length > 1 && heap[0] === i ? `Кладём ${name(i)}: пока самая дальняя, это корень` : `Кладём ${name(i)} с d = ${d}`,
      );
      continue;
    }
    push(4, view(), `Size ${K}: the heap is full`, `Размер ${K}: куча заполнена`);
    const rootAt = heap[0] ?? 0;
    const far = dist(rootAt);
    if (d >= far) {
      push(
        6,
        view({ root: 'alt' }),
        `${d} ≥ ${far}, the farthest kept: ${name(i)} is farther than every point kept, skip it`,
        `${d} ≥ ${far}, d самой дальней из взятых: ${name(i)} дальше всех взятых точек, пропускаем`,
      );
      dropped.add(i);
      continue;
    }
    push(
      6,
      view({ root: 'alt' }),
      `${d} < ${far}: ${name(i)} is closer than ${name(rootAt)}, the farthest kept`,
      `${d} < ${far}: ${name(i)} ближе, чем ${name(rootAt)} — самая дальняя из взятых`,
    );
    heapPop(heap, before);
    dropped.add(rootAt);
    const next = heap[0] ?? 0;
    push(
      7,
      view(),
      `Pop ${name(rootAt)}: now ${name(next)}, d = ${dist(next)}, is the farthest`,
      `Убираем ${name(rootAt)}: теперь самая дальняя ${name(next)}, d = ${dist(next)}`,
    );
    heapPush(heap, i, before);
    push(
      8,
      view({ fresh: true }),
      heap[0] === i ? `Push ${name(i)}: it is the farthest now, so it is the root` : `Push ${name(i)}: ${name(heap[0] ?? 0)} stays on top`,
      heap[0] === i ? `Кладём ${name(i)}: теперь она самая дальняя, это корень` : `Кладём ${name(i)}: наверху остаётся ${name(heap[0] ?? 0)}`,
    );
  }
  const kept = heap.map(name);
  push(
    9,
    view({ end: true }),
    `Every point is read: return the ${K} closest, ${kept.slice(0, -1).join(', ')} and ${kept.at(-1)}`,
    `Все точки прочитаны: возвращаем ${K} ближайшие — ${kept.slice(0, -1).join(', ')} и ${kept.at(-1)}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'k-closest-points-to-origin',
  pattern: 'heap',
  titleRu: 'Ближайшие k точек к началу координат',
  hook: T('A max-heap of k squared distances keeps the closest; a closer point replaces the root: O(n log k).', 'Max-куча из k квадратов расстояний хранит ближайшие, более близкая точка вытесняет корень, — O(n log k).'),
  retold: T(
    `You get points on a plane as pairs (x, y) and a number k. Return the k points closest to the origin (0, 0), in any order; the answer is always unique. Our example: ${POINTS.map((_, i) => name(i)).join(', ')} and k = ${K} — the answer is (2, 2), (1, 0) and (-1, -2).`,
    `Даны точки на плоскости — пары (x, y) — и число k. Нужно вернуть k точек, ближайших к началу координат (0, 0), в любом порядке; ответ всегда однозначный. Наш пример: ${POINTS.map((_, i) => name(i)).join(', ')} и k = ${K} — ответ (2, 2), (1, 0) и (-1, -2).`,
  ),
  example: T(
    `${POINTS.map((_, i) => name(i)).join(', ')}, k = ${K}. Top row: the points, with d, the squared distance, above each one read; below, the max-heap of d, the point under each d.`,
    `${POINTS.map((_, i) => name(i)).join(', ')}, k = ${K}. Сверху — точки, над прочитанными — d, квадрат расстояния; ниже — макс-куча по d, точка под каждым d.`,
  ),
  why: {
    en: [
      'The heap always holds the k closest points read so far. Its root is the farthest of them, so a new point belongs in it exactly when it is closer than the root.',
      'This is the card’s k largest turned over: for the k smallest distances the heap keeps the largest on top, the one to drop first.',
      'x² + y² grows with the distance itself, so comparing squares gives the same order without a square root.',
    ],
    ru: [
      'В куче всегда k ближайших из прочитанных точек. Её корень — самая дальняя из них, поэтому новая точка попадает в кучу ровно тогда, когда она ближе корня.',
      'Это k наибольших с карточки, только наоборот: для k самых маленьких расстояний куча держит наверху самое большое — то, что уходит первым.',
      'x² + y² растёт вместе с самим расстоянием, поэтому сравнение квадратов даёт тот же порядок, и корень извлекать не нужно.',
    ],
  },
  complexity: T(
    'Time O(n log k): each of n points costs at most one pop and one push on a heap of k. Memory O(k) for the heap.',
    'Время O(n log k): каждая из n точек стоит не больше одного удаления и одного добавления в куче из k. Память O(k) на кучу.',
  ),
  code: [
    'function kClosest(points, k):',
    '    heap = empty max-heap  // ordered by d',
    '    for each (x, y) in points:',
    '        d = x * x + y * y',
    '        if size of heap < k:',
    '            push (d, x, y) into heap',
    '        else if d < max of heap:',
    '            pop max from heap',
    '            push (d, x, y) into heap',
    '    return points in heap',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитано')],
    ['cur', T('current point', 'текущая точка')],
    ['fr', T('in the heap', 'в куче')],
    ['alt', T('root: the farthest kept', 'корень: самая дальняя из взятых')],
    ['out', T('dropped', 'выброшено')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({
      values: POINTS.map(([px, py]) => `${px},${py}`),
      states: view.pts,
      y: 24,
      w: 52,
      gap: 4,
      h: 34,
      index: false,
      ptrs: view.at === null ? [] : [[view.at, '(x, y)']],
    });
    let s = a.svg;
    view.ds.forEach((v, i) => {
      if (v !== null) s += text(a.X(i) + a.w / 2, 12, `d = ${v}`, 'ts');
    });
    s += text(8, ROOT_Y, ru ? 'макс-куча' : 'max-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, `k = ${K}`, 'ts', 'start');
    s += tree(view.heap, ROOT_Y);
    if (view.heap.length) s += text(treePos(0, ROOT_Y)[0] + R + 8, ROOT_Y, ru ? '← самая дальняя' : '← the farthest', 'ts', 'start');
    return svg(treeBottom(K, ROOT_Y, true) + 8, s, `${POINTS.map((_, i) => name(i)).join(', ')}, k = ${K}`);
  },
  check(fs) {
    const want = POINTS.map((_, i) => i)
      .sort((a, b) => dist(a) - dist(b))
      .slice(0, K)
      .map(name)
      .sort();
    const got = (fs.at(-1)?.view.heap ?? []).map((s) => s.sub ?? '').sort();
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `returned ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
