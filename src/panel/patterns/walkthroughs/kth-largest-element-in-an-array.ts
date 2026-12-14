// 215. Kth Largest Element in an Array, on our own example: push each number into a min-heap and pop the root
// whenever there are k + 1, so the k largest stay and the root is the answer. The 9 comes twice and both 9s stay:
// repeats count, so the 3rd largest is 7, not 5.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { R, heapPop, heapPush, tree, treeBottom, treePos } from './heap-tree.ts';
import type { Slot } from './heap-tree.ts';

const NUMS = [5, 9, 2, 9, 4, 7];
const K = 3;
// K is 3: the English captions name the k-th largest as «3rd».
const KTH = '3rd';
const ROOT_Y = 112;

const num = (i: number): number => NUMS[i] ?? 0;
const before = (a: number, b: number): boolean => num(a) < num(b);

type View = { nums: CellState[]; at: number | null; heap: Slot[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let heap: number[] | null = null;
  let x: number | null = null;
  let at: number | null = null;
  const popped = new Set<number>();
  const vars = (): [string, string][] => [
    ['x', show(x)],
    ['heap', show(heap && heap.map(num))],
  ];
  const view = ({ root = null, fresh = null }: { root?: 'alt' | 'done' | null; fresh?: number | null } = {}): View => {
    const h = heap ?? [];
    return {
      nums: NUMS.map((_, i): CellState => {
        if (h[0] === i && root === 'done') return 'done';
        if (h.includes(i)) return i === fresh ? 'cur' : 'fr';
        if (popped.has(i)) return 'out';
        return i === at ? 'cur' : 'new';
      }),
      at: root === 'done' ? null : at,
      heap: h.map((i, p): Slot => ({ label: num(i), state: i === fresh ? 'cur' : p === 0 && root ? root : 'fr' })),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  heap = [];
  push(1, view(), `The heap will keep the ${K} largest numbers read so far`, `В куче будут ${K} самых больших из прочитанных чисел`);
  for (const [i, v] of NUMS.entries()) {
    at = i;
    x = v;
    push(2, view(), `Next number: ${v}`, `Следующее число: ${v}`);
    const repeat = NUMS.slice(0, i).includes(v) && heap.some((j) => num(j) === v);
    heapPush(heap, i, before);
    push(
      3,
      view({ fresh: i }),
      repeat
        ? `Push the second ${v}: a repeat is not merged with the first, it takes a place of its own`
        : heap[0] === i && heap.length > 1
          ? `Push ${v}: it is the smallest in the heap, so it rises to the root`
          : `Push ${v} into the heap`,
      repeat
        ? `Кладём вторую ${v}: повтор не сливается с первой, у него своё место`
        : heap[0] === i && heap.length > 1
          ? `Кладём ${v}: оно меньше всех в куче и поднимается в корень`
          : `Кладём ${v} в кучу`,
    );
    if (heap.length <= K) {
      push(4, view(), `Size ${heap.length} ≤ ${K}: keep everything`, `Размер ${heap.length} ≤ ${K}: оставляем всё`);
      continue;
    }
    const rootAt = heap[0] ?? 0;
    const r = num(rootAt);
    push(
      4,
      view({ root: 'alt' }),
      `Size ${heap.length} > ${K}: the root ${r} is the smallest of ${heap.length}, it cannot be the ${KTH} largest`,
      `Размер ${heap.length} > ${K}: корень ${r} — меньшее из ${heap.length}, третьим по величине оно не будет`,
    );
    heapPop(heap, before);
    popped.add(rootAt);
    push(
      5,
      view(),
      rootAt === i ? `Pop ${r}: it came in and left at once, it is below all ${K} kept` : `Pop ${r}: the new root is ${num(heap[0] ?? 0)}`,
      rootAt === i ? `Убираем ${r}: оно пришло и сразу ушло, оно меньше всех ${K} оставленных` : `Убираем ${r}: новый корень ${num(heap[0] ?? 0)}`,
    );
  }
  const answer = num(heap[0] ?? 0);
  const kept = heap.map(num).sort((a, b) => b - a);
  const distinct = [...new Set(NUMS)].sort((a, b) => b - a)[K - 1];
  push(
    6,
    view({ root: 'done' }),
    `The heap holds ${kept.slice(0, -1).join(', ')} and ${kept.at(-1)}: both 9s count, so the ${KTH} largest is ${answer}, not ${distinct}. Return ${answer}`,
    `В куче ${kept.slice(0, -1).join(', ')} и ${kept.at(-1)}: обе 9 считаются, поэтому третье по величине — ${answer}, а не ${distinct}. Возвращаем ${answer}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'kth-largest-element-in-an-array',
  pattern: 'heap',
  titleRu: 'Поиск k-го наибольшего элемента в массиве',
  hook: T('Push each number into a min-heap and pop the root past size k, so the k largest stay: O(n log k).', 'Кладём числа в min-кучу и снимаем корень, когда их k + 1, — остаются k наибольших, O(n log k).'),
  retold: T(
    `You get an array of integers and a number k. Return the k-th largest number: the one that would stand k-th if the array were sorted from largest to smallest. Repeats count, so it is not the k-th distinct value. Our example: [${NUMS.join(', ')}] and k = ${K} — the answer is 7, since the two 9s take first and second place.`,
    `Дан массив целых чисел и число k. Нужно вернуть k-е по величине число — то, что стояло бы k-м, если отсортировать массив от большего к меньшему. Повторы считаются, так что это не k-е из разных значений. Наш пример: [${NUMS.join(', ')}] и k = ${K} — ответ 7, ведь две 9 занимают первое и второе места.`,
  ),
  example: T(
    `[${NUMS.join(', ')}], k = ${K}. Top row: the numbers; below, the min-heap that keeps the ${K} largest read so far.`,
    `[${NUMS.join(', ')}], k = ${K}. Сверху — числа; ниже — мин-куча, в которой ${K} самых больших из прочитанных.`,
  ),
  why: {
    en: [
      'After each step the heap holds the k largest numbers read so far: whenever there are k + 1, the smallest of them is popped, and it cannot be among the k largest.',
      'At the end the heap holds the k largest of the whole array. The smallest of them, the root, is the k-th largest.',
      'Each copy of a number is pushed on its own, so the two 9s take two places, and the answer is 7, as sorting would give.',
    ],
    ru: [
      'После каждого шага в куче k самых больших из прочитанных чисел: как только их k + 1, уходит меньшее, а оно в k самых больших не входит.',
      'В конце в куче k самых больших чисел всего массива. Меньшее из них, корень, и есть k-е по величине.',
      'Каждая копия числа кладётся отдельно, поэтому две 9 занимают два места, и ответ 7 — как дала бы сортировка.',
    ],
  },
  complexity: T(
    'Time O(n log k): n pushes and at most n pops, each on a heap of at most k + 1 numbers. Memory O(k) for the heap.',
    'Время O(n log k): n добавлений и не больше n удалений, каждое в куче не больше чем из k + 1 чисел. Память O(k) на кучу.',
  ),
  code: [
    'function findKthLargest(nums, k):',
    '    heap = empty min-heap',
    '    for each x in nums:',
    '        push x into heap',
    '        if size of heap > k:',
    '            pop min from heap',
    '    return min of heap',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитано')],
    ['cur', T('x, just pushed', 'x, только что положили')],
    ['fr', T('in the heap', 'в куче')],
    ['alt', T('root, popped next', 'корень, сейчас уйдёт')],
    ['out', T('popped', 'убрано')],
    ['done', T('k-th largest', 'k-е по величине')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = array({ values: NUMS, states: view.nums, y: 10, h: 36, index: false, ptrs: view.at === null ? [] : [[view.at, 'x']] }).svg;
    s += text(8, ROOT_Y, ru ? 'мин-куча' : 'min-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, `k = ${K}`, 'ts', 'start');
    s += tree(view.heap, ROOT_Y);
    if (view.heap.length) s += text(treePos(0, ROOT_Y)[0] + R + 8, ROOT_Y, ru ? '← наименьшее в куче' : '← smallest in the heap', 'ts', 'start');
    return svg(treeBottom(K + 1, ROOT_Y) + 8, s, `[${NUMS.join(', ')}], k = ${K}`);
  },
  check(fs) {
    const got = fs.at(-1)?.view.heap[0]?.label;
    const want = [...NUMS].sort((a, b) => b - a)[K - 1];
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
