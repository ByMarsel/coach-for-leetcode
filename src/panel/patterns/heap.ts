import { T, svg, text, node, edge, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import merge from './heap-merge.ts';
import twoHeaps from './heap-two-heaps.ts';

type View = { nums: CellState[]; heap: [number, CellState][]; ptrs: [number, string][] };

const NUMS = [4, 1, 7, 3, 8, 2, 9];
const K = 3;
const R = 16;
const ROOT_Y = 112;
const pos = (i: number): [number, number] => {
  const level = Math.floor(Math.log2(i + 1));
  const span = 220 / 2 ** level;
  return [70 + span * (i + 1.5 - 2 ** level), ROOT_Y + level * 50];
};
const num = (i: number): number => NUMS[i] ?? NaN;
const less = (a: number, b: number): boolean => num(a) < num(b);

const heapPush = (h: number[], v: number): void => {
  h.push(v);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    const parent = h[p];
    if (parent === undefined || !less(v, parent)) break;
    h[i] = parent;
    h[p] = v;
    i = p;
  }
};
const heapPop = (h: number[]): number | undefined => {
  const top = h[0];
  const last = h.pop();
  if (last === undefined || !h.length) return top;
  h[0] = last;
  let i = 0;
  for (;;) {
    let m = i;
    let smallest = last;
    for (const c of [2 * i + 1, 2 * i + 2]) {
      const child = h[c];
      if (child !== undefined && less(child, smallest)) {
        m = c;
        smallest = child;
      }
    }
    if (m === i) break;
    h[i] = smallest;
    h[m] = last;
    i = m;
  }
  return top;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let heap: number[] | null = null;
  let x: number | null = null;
  let at = -1;
  const dropped = new Set<number>();
  const vars = (): [string, string][] => [['heap', show(heap && heap.map((i) => NUMS[i]))], ['x', show(x)]];
  const push = (line: number, en: string, ru: string, mark: '' | 'push' | 'compare' = '') => {
    const fin = line === 8;
    const kept = heap ?? [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nums: NUMS.map((_, i): CellState => {
          if (fin) return kept.includes(i) ? 'done' : 'out';
          if (i === at) return 'cur';
          if (kept.includes(i)) return 'fr';
          return dropped.has(i) ? 'out' : 'new';
        }),
        heap: kept.map((i, p) => [num(i), fin ? 'done' : mark === 'push' && i === at ? 'cur' : mark === 'compare' && p === 0 ? 'alt' : 'fr']),
        ptrs: fin || at < 0 ? [] : [[at, 'x']],
      },
    });
  };
  const pushed = (line: number, v: number) =>
    heap !== null && heap.length > 1 && heap[0] === at
      ? push(line, `Push ${v}: it becomes the root`, `Кладём ${v}: теперь это корень`, 'push')
      : push(line, `Push ${v} into the heap`, `Кладём ${v} в кучу`, 'push');

  heap = [];
  push(1, 'Start with an empty min-heap', 'Начинаем с пустой мин-кучи');
  for (const [i, v] of NUMS.entries()) {
    at = i;
    x = v;
    push(2, `Next number: ${v}`, `Следующее число: ${v}`);
    if (heap.length < K) {
      push(3, `Size ${heap.length} < ${K}: there is room`, `Размер ${heap.length} < ${K}: есть место`);
      heapPush(heap, i);
      pushed(4, v);
      continue;
    }
    push(3, `Size ${K}: the heap is full`, `Размер ${K}: куча заполнена`);
    const rootAt = heap[0];
    if (rootAt === undefined) break;
    const root = num(rootAt);
    if (v <= root) {
      const sign = v < root ? '<' : '=';
      push(5, `${v} ${sign} ${root} at the root: skip ${v}`, `${v} ${sign} ${root} в корне: пропускаем ${v}`, 'compare');
      dropped.add(i);
      continue;
    }
    push(5, `${v} > ${root} at the root: keep ${v}`, `${v} > ${root} в корне: берём ${v}`, 'compare');
    heapPop(heap);
    dropped.add(rootAt);
    const newRoot = heap[0];
    push(
      6,
      newRoot !== undefined ? `Pop ${root}: ${num(newRoot)} is the new root` : `Pop ${root}`,
      newRoot !== undefined ? `Убираем ${root}: новый корень ${num(newRoot)}` : `Убираем ${root}`,
    );
    heapPush(heap, i);
    pushed(7, v);
  }
  const best = heap.map(num).sort((a, b) => b - a).join(', ');
  push(8, `The ${K} largest: ${best}`, `${K} самых больших: ${best}`);
  return f;
}

const pattern: Pattern<View> = {
  id: 'heap',
  group: 'arrays',
  order: 9,
  name: T('Heap and top K', 'Куча и топ-K'),
  short: T('The k largest, smallest or most frequent', 'k самых больших, малых или частых'),
  label: T('k largest', 'k наибольших'),
  example: T(
    `find the ${K} largest numbers in [${NUMS.join(', ')}] without sorting the whole array. Answer: 9, 8, 7.`,
    `найти ${K} самых больших числа в [${NUMS.join(', ')}], не сортируя весь массив. Ответ: 9, 8, 7.`,
  ),
  recognise: T(
    'the k largest, smallest, closest or most frequent items, or the k-th one, often from a long list or a stream.',
    'k самых больших, малых, близких или частых элементов либо k-й из них, часто из длинного списка или потока.',
  ),
  idea: T(
    'A heap always keeps the smallest (or the biggest) item on top and updates quickly when something is added or taken. So to get the best k you do not have to sort everything.',
    'Куча всегда держит наверху самый маленький (или самый большой) элемент и быстро обновляется, когда что-то добавили или забрали. Поэтому, чтобы взять лучшие k, не нужно сортировать всё.',
  ),
  how: {
    en: [
      'Flip the heap: a min-heap for the k largest, a max-heap for the k smallest.',
      'Pick the key to compare: the value, a count from a hash map, the distance to a point.',
      'Fill the heap up to k items. After that, a new item replaces the root only if it beats it.',
      'At the end the heap holds the answer, and its root is the k-th best.',
    ],
    ru: [
      'Переверни кучу: для k самых больших бери мин-кучу, для k самых малых — макс-кучу.',
      'Выбери ключ для сравнения: значение, счётчик из словаря, расстояние до точки.',
      'Заполни кучу до k элементов. Дальше новый элемент заменяет корень, только если он лучше корня.',
      'В конце в куче лежит ответ, а в её корне — k-й лучший элемент.',
    ],
  },
  code: [
    'function kLargest(nums, k):',
    '    heap = empty min-heap',
    '    for each x in nums:',
    '        if size of heap < k:',
    '            push x into heap',
    '        else if x > min of heap:',
    '            pop min from heap',
    '            push x into heap',
    '    return heap',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитано')],
    ['cur', T('current number x', 'текущее число x')],
    ['fr', T('in the heap', 'в куче')],
    ['alt', T('root, compared with x', 'корень, сравниваем с x')],
    ['out', T('dropped', 'выброшено')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: NUMS, states: view.nums, y: 10, h: 36, index: false, ptrs: view.ptrs });
    let s = a.svg;
    s += text(8, ROOT_Y, ru ? 'мин-куча' : 'min-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, `k = ${K}`, 'ts', 'start');
    view.heap.forEach((_, i) => {
      if (i) s += edge(...pos((i - 1) >> 1), ...pos(i), 'new', { r1: R, r2: R });
    });
    view.heap.forEach(([v, st], i) => (s += node(...pos(i), R, st, v)));
    if (view.heap.length) s += text(pos(0)[0] + R + 8, ROOT_Y, ru ? '← меньшее из взятых' : '← smallest kept', 'ts', 'start');
    return svg(pos(K - 1)[1] + R + 8, s);
  },
  uses: [
    {
      name: T('Timers in Node.js', 'Таймеры в Node.js'),
      text: T(
        'libuv, the library under Node.js, keeps timers in a heap: the one due first is always on top. So it never has to look through every timer to know how long to wait.',
        'Библиотека libuv, на которой работает Node.js, хранит таймеры в куче: наверху всегда тот, что сработает раньше всех. Поэтому, чтобы понять, сколько ждать, ей не нужно перебирать все таймеры.',
      ),
    },
    {
      name: T('Python', 'Python'),
      text: T(
        'heapq.nlargest(k, data) keeps a heap of the best k and runs the rest of the data past it instead of sorting everything.',
        'heapq.nlargest(k, данные) держит кучу из k лучших и пропускает через неё остальные данные, а не сортирует всё.',
      ),
    },
    {
      name: T('RocksDB', 'RocksDB'),
      text: T(
        'RocksDB stores data in several sorted files. To read them in order, it merges them through a heap that always has the next key on top.',
        'RocksDB хранит данные в нескольких отсортированных файлах. Чтобы читать их по порядку, он сливает их через кучу, где наверху всегда следующий ключ.',
      ),
    },
  ],
  thumb() {
    const e = { r1: 5, r2: 5 };
    return `<svg viewBox="0 0 48 32">${edge(24, 8, 12, 24, 'new', e)}${edge(24, 8, 36, 24, 'new', e)}${node(24, 8, 5, 'alt', '')}${node(12, 24, 5, 'fr', '')}${node(36, 24, 5, 'fr', '')}</svg>`;
  },
  check(fs) {
    const want = [...NUMS].sort((a, b) => b - a).slice(0, K).sort((a, b) => a - b).join();
    const got = fs.at(-1)?.vars.find(([k]) => k === 'heap')?.[1];
    const kept = (got?.match(/-?\d+/g) ?? []).map(Number).sort((a, b) => a - b).join();
    return kept === want ? { ok: true } : { ok: false, msg: `heap ${got}, brute force ${want}` };
  },
  variants: [merge, twoHeaps],
};

export default pattern;
