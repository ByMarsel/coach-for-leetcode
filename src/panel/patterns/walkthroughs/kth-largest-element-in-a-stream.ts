// 703. Kth Largest Element in a Stream, on our own example: init leaves only the k largest numbers in a min-heap,
// and each add pushes the new number, then pops the root if there are k + 1. The root is always the k-th largest,
// so a number below it goes in and comes straight back out, and the answer does not change.
import { T, array, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { R, heapPop, heapPush, tree, treeBottom, treePos } from './heap-tree.ts';
import type { Slot } from './heap-tree.ts';

const K = 3;
const NUMS = [6, 2, 9, 4, 1];
const ADDS = [5, 3, 10];
// The numbers in the order the class sees them: nums in init, then one per add.
const ALL = [...NUMS, ...ADDS];
// K is 3: the English captions name the k-th largest as «3rd».
const KTH = '3rd';
const ROOT_Y = 128;
const ANSWER_Y = 258;

const val = (i: number): number => ALL[i] ?? 0;
const before = (a: number, b: number): boolean => val(a) < val(b);

type View = {
  stream: CellState[];
  // The index in ALL of the number add is working on.
  at: number | null;
  heap: Slot[];
  answers: [number, CellState][];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let heap: number[] | null = null;
  let added: number | null = null;
  let at: number | null = null;
  const popped = new Set<number>();
  const answers: number[] = [];
  const vars = (): [string, string][] => [
    ['k', show(K)],
    ['val', show(added)],
    ['heap', show(heap && heap.map(val))],
  ];
  // root: how the root is marked; fresh: the number just pushed.
  const view = ({ root = null, fresh = null }: { root?: 'alt' | 'done' | null; fresh?: number | null } = {}): View => {
    const h = heap ?? [];
    return {
      stream: ALL.map((_, i): CellState => {
        if (h[0] === i && root === 'done') return 'done';
        if (h.includes(i)) return i === fresh ? 'cur' : 'fr';
        if (popped.has(i)) return 'out';
        return i === at ? 'cur' : 'new';
      }),
      at,
      heap: h.map((i, p): Slot => ({ label: val(i), state: i === fresh ? 'cur' : p === 0 && root ? root : 'fr' })),
      answers: answers.map((a): [number, CellState] => [a, 'done']),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  push(
    1,
    view(),
    `KthLargest(${K}, [${NUMS.join(', ')}]) is created: init runs once`,
    `Создаём KthLargest(${K}, [${NUMS.join(', ')}]): init выполняется один раз`,
  );
  heap = [];
  for (let i = 0; i < NUMS.length; i++) heapPush(heap, i, before);
  push(
    2,
    view(),
    `All ${NUMS.length} numbers go into a min-heap: the smallest, ${val(heap[0] ?? 0)}, is on top`,
    `Все ${NUMS.length} чисел кладём в мин-кучу: наверху самое маленькое, ${val(heap[0] ?? 0)}`,
  );
  while (heap.length > K) {
    const r = val(heap[0] ?? 0);
    push(
      3,
      view({ root: 'alt' }),
      `Size ${heap.length} > ${K}: the root ${r} is not among the ${K} largest`,
      `Размер ${heap.length} > ${K}: корень ${r} не входит в ${K} самых больших`,
    );
    const out = heapPop(heap, before);
    if (out !== undefined) popped.add(out);
    push(4, view(), `Pop ${r}: the new root is ${val(heap[0] ?? 0)}`, `Убираем ${r}: новый корень ${val(heap[0] ?? 0)}`);
  }
  const kept = heap.map(val).sort((a, b) => a - b);
  push(
    3,
    view(),
    `Size ${K}, no more than ${K}: the heap holds the ${K} largest, ${kept.slice(0, -1).join(', ')} and ${kept.at(-1)}. The root ${kept[0]} is the ${KTH} largest`,
    `Размер ${K}, не больше ${K}: в куче ${K} самых больших — ${kept.slice(0, -1).join(', ')} и ${kept.at(-1)}. Корень ${kept[0]} — третье по величине`,
  );

  ADDS.forEach((v, n) => {
    if (!heap) return;
    at = NUMS.length + n;
    added = v;
    push(5, view(), `add(${v}): a new number arrives`, `add(${v}): пришло новое число`);
    heapPush(heap, at, before);
    push(
      6,
      view({ fresh: at }),
      heap[0] === at ? `Push ${v}: it is the smallest in the heap, so it rises to the root` : `Push ${v} into the heap`,
      heap[0] === at ? `Кладём ${v}: оно меньше всех в куче и поднимается в корень` : `Кладём ${v} в кучу`,
    );
    const rootAt = heap[0] ?? 0;
    const r = val(rootAt);
    if (heap.length > K) {
      push(
        7,
        view({ root: 'alt' }),
        rootAt === at ? `Size ${heap.length} > ${K}: one too many, and the root is ${v} itself` : `Size ${heap.length} > ${K}: one too many, the root ${r} has to go`,
        rootAt === at ? `Размер ${heap.length} > ${K}: одно лишнее, и в корне само ${v}` : `Размер ${heap.length} > ${K}: одно лишнее, корень ${r} уходит`,
      );
      const out = heapPop(heap, before);
      if (out !== undefined) popped.add(out);
      push(
        8,
        view(),
        out === at
          ? `Pop ${v}: the number just added leaves at once, it is below the ${KTH} largest`
          : `Pop ${r}: it is no longer among the ${K} largest; the new root is ${val(heap[0] ?? 0)}`,
        out === at
          ? `Убираем ${v}: только что добавленное число сразу уходит, оно меньше третьего по величине`
          : `Убираем ${r}: оно больше не входит в ${K} самых больших; новый корень ${val(heap[0] ?? 0)}`,
      );
    } else
      push(7, view(), `Size ${heap.length} ≤ ${K}: nothing to pop`, `Размер ${heap.length} ≤ ${K}: убирать нечего`);
    const answer = val(heap[0] ?? 0);
    const same = answers.at(-1) === answer;
    answers.push(answer);
    push(
      9,
      view({ root: 'done' }),
      same ? `Return ${answer}: the root is the same, so the answer has not changed` : `Return ${answer}: the root is the ${KTH} largest of all ${at + 1} numbers`,
      same ? `Возвращаем ${answer}: корень тот же, ответ не изменился` : `Возвращаем ${answer}: корень — третье по величине из всех ${at + 1} чисел`,
    );
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'kth-largest-element-in-a-stream',
  pattern: 'heap',
  titleRu: 'Поиск k-го наибольшего элемента в потоке',
  hook: T('A min-heap keeps the k largest numbers, so its root is the answer after each add: O(log k).', 'Min-куча хранит k наибольших чисел, и её корень — ответ после каждого add, за O(log k).'),
  retold: T(
    `Build a class that gets a number k and a starting list of numbers, and then gets more numbers one at a time. After each new number it returns the k-th largest of all the numbers it has seen, repeats counted. Our example: k = ${K}, the list [${NUMS.join(', ')}], then add(${ADDS.join('), add(')}) — they return 5, 5 and 6.`,
    `Нужно написать класс: он получает число k и начальный список чисел, а потом новые числа по одному. После каждого нового числа он возвращает k-е по величине среди всех чисел, что видел, повторы считаются. Наш пример: k = ${K}, список [${NUMS.join(', ')}], затем add(${ADDS.join('), add(')}) — они возвращают 5, 5 и 6.`,
  ),
  example: T(
    `k = ${K}, nums = [${NUMS.join(', ')}], then add(${ADDS.join('), add(')}). Top row: the numbers in the order the class gets them; below, the min-heap.`,
    `k = ${K}, nums = [${NUMS.join(', ')}], затем add(${ADDS.join('), add(')}). Сверху — числа в том порядке, в каком их получает класс; ниже — мин-куча.`,
  ),
  why: {
    en: [
      'The heap always holds the k largest numbers seen so far. The smallest of them is on top, and that is exactly the k-th largest.',
      'A number below the root cannot be among the k largest, now or later: numbers only arrive and never leave. So it goes in and is popped at once, as 3 is here.',
      'The heap never grows past k + 1, so each add costs O(log k) however many numbers came before.',
    ],
    ru: [
      'В куче всегда k самых больших из уже пришедших чисел. Наверху — меньшее из них, а это и есть k-е по величине.',
      'Число меньше корня не попадёт в k самых больших ни сейчас, ни потом: числа только приходят и никуда не деваются. Поэтому оно входит в кучу и тут же уходит, как 3 здесь.',
      'Куча не вырастает больше k + 1, поэтому каждый add стоит O(log k), сколько бы чисел ни пришло до него.',
    ],
  },
  complexity: T(
    'init: time O(n log n) for n numbers. Each add: time O(log k), one push and at most one pop. Memory O(k) after init: the heap keeps k numbers.',
    'init: время O(n log n) для n чисел. Каждый add: время O(log k), одно добавление и не больше одного удаления. Память O(k) после init: в куче k чисел.',
  ),
  code: [
    'class KthLargest:',
    '    function init(k, nums):',
    '        heap = min-heap of nums',
    '        while size of heap > k:',
    '            pop min from heap',
    '    function add(val):',
    '        push val into heap',
    '        if size of heap > k:',
    '            pop min from heap',
    '        return min of heap',
  ],
  legend: [
    ['new', T('not arrived yet', 'ещё не пришло')],
    ['cur', T('val, just pushed', 'val, только что положили')],
    ['fr', T('in the heap', 'в куче')],
    ['alt', T('root, popped next', 'корень, сейчас уйдёт')],
    ['out', T('popped', 'убрано')],
    ['done', T('k-th largest, returned', 'k-е по величине, возвращаем')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: ALL, states: view.stream, y: 24, h: 34, index: false, ptrs: view.at === null ? [] : [[view.at, 'val']] });
    let s = text(a.X(0), 10, 'nums', 'ts', 'start') + text(a.X(NUMS.length), 10, 'add(val)', 'ts', 'start') + a.svg;
    s += text(8, ROOT_Y, ru ? 'мин-куча' : 'min-heap', 'th', 'start');
    s += text(8, ROOT_Y + 16, `k = ${K}`, 'ts', 'start');
    s += tree(view.heap, ROOT_Y);
    if (view.heap.length) s += text(treePos(0, ROOT_Y)[0] + R + 8, ROOT_Y, ru ? '← наименьшее в куче' : '← smallest in the heap', 'ts', 'start');
    s += row(ru ? 'add вернул' : 'add returned', view.answers, ANSWER_Y, { x0: 120 });
    return svg(Math.max(ANSWER_Y + 36, treeBottom(NUMS.length, ROOT_Y)), s, `k = ${K}, [${NUMS.join(', ')}], add ${ADDS.join(', ')}`);
  },
  check(fs) {
    const got = (fs.at(-1)?.view.answers ?? []).map(([a]) => a);
    const want = ADDS.map((_, n) => [...ALL.slice(0, NUMS.length + n + 1)].sort((a, b) => b - a)[K - 1]);
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `add returned ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
