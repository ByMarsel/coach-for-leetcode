// 373. Find K Pairs with Smallest Sums, on our own example: each number of nums1 makes a row of sums with nums2, and
// each row is sorted, so the rows are the card's k sorted lists. The heap holds one candidate per row and the run
// stops after k pops: when row 0 moves on to 10, the next pair comes from row 1, and most pairs are never looked at.
import { T, edge, node, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const NUMS1 = [1, 4, 6];
const NUMS2 = [2, 3, 9];
const K = 4;
const R = 13;
const X0 = 128;
const GAP = 52;
const rowY = (i: number): number => 40 + i * 40;
const colX = (j: number): number => X0 + R + j * GAP;
const HEAP_Y = 150;
const RESULT_Y = 196;

const a = (i: number): number => NUMS1[i] ?? 0;
const b = (j: number): number => NUMS2[j] ?? 0;
const sum = (i: number, j: number): number => a(i) + b(j);
const pair = (i: number, j: number): string => `[${a(i)}, ${b(j)}]`;

type Entry = { s: number; i: number; j: number };
type View = { grid: CellState[][]; edge: [number, number] | null; heap: number[]; result: [string, CellState][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let heap: Entry[] | null = null;
  let result: string[] | null = null;
  let s: number | null = null;
  let i: number | null = null;
  let j: number | null = null;
  const taken = new Set<string>();
  let lastRow: number | null = null;
  const vars = (): [string, string][] => [
    ['heap', show(heap?.map((e) => e.s))],
    ['result', show(result)],
    ['s', show(s)],
    ['i', show(i)],
    ['j', show(j)],
  ];
  // The heap is kept sorted here; a real heap only promises its top, which is all the run reads.
  const heapPush = (h: Entry[], e: Entry): void => {
    const at = h.findIndex((x) => x.s > e.s || (x.s === e.s && x.i > e.i));
    h.splice(at < 0 ? h.length : at, 0, e);
  };
  const view = ({ live = false, look = false, fresh = false }: { live?: boolean; look?: boolean; fresh?: boolean } = {}): View => {
    const inHeap = new Set((heap ?? []).map((e) => `${e.i},${e.j}`));
    return {
      grid: NUMS1.map((_, r) =>
        NUMS2.map((_, c): CellState => {
          const key = `${r},${c}`;
          if (live && r === i && c === j) return 'cur';
          if (taken.has(key)) return 'done';
          return inHeap.has(key) ? 'fr' : 'new';
        }),
      ),
      edge: look && i !== null && j !== null ? [i, j] : null,
      heap: (heap ?? []).map((e) => e.s),
      result: (result ?? []).map((p, n): [string, CellState] => [p.slice(1, -1).replace(' ', ''), fresh && n === (result?.length ?? 0) - 1 ? 'cur' : 'done']),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };

  heap = [];
  for (let r = 0; r < NUMS1.length; r++) heapPush(heap, { s: sum(r, 0), i: r, j: 0 });
  const firsts = heap.map((e) => e.s);
  push(
    1,
    view(),
    `Each row starts with its first pair, nums2[0] = ${b(0)}: the sums ${firsts.slice(0, -1).join(', ')} and ${firsts.at(-1)} go into the heap`,
    `Каждая строка начинается с первой пары, nums2[0] = ${b(0)}: суммы ${firsts.slice(0, -1).join(', ')} и ${firsts.at(-1)} идут в кучу`,
  );
  result = [];
  push(2, view(), 'No pairs yet: result = []', 'Пар пока нет: result = []');
  for (;;) {
    if (result.length >= K || !heap.length) break;
    push(
      3,
      view(),
      `${result.length} of ${K} pairs found: keep going`,
      `Найдено ${result.length} из ${K} пар: продолжаем`,
    );
    const sums = heap.map((e) => e.s);
    const top = heap.shift();
    if (!top) break;
    ({ s, i, j } = top);
    // The first time the pop moves to another row, while the row it left still waits in the heap.
    const waiting = lastRow !== null && lastRow !== top.i ? heap.find((e) => e.i === lastRow) : undefined;
    lastRow = top.i;
    push(
      4,
      view({ live: true }),
      waiting
        ? `Pop the smallest of ${sums.join(', ')}: ${s} from row ${i}. Row ${waiting.i}'s next sum, ${waiting.s}, is larger, so it waits`
        : `Pop the smallest of ${sums.join(', ')}: ${s} = ${a(i)} + ${b(j)}, row ${i}`,
      waiting
        ? `Достаём наименьшую из ${sums.join(', ')}: ${s} из строки ${i}. Следующая сумма строки ${waiting.i}, ${waiting.s}, больше — она ждёт`
        : `Достаём наименьшую из ${sums.join(', ')}: ${s} = ${a(i)} + ${b(j)}, строка ${i}`,
    );
    taken.add(`${i},${j}`);
    result.push(pair(i, j));
    push(5, view({ fresh: true }), `Add ${pair(i, j)} to the result`, `Добавляем ${pair(i, j)} в result`);
    if (j + 1 < NUMS2.length) {
      push(
        6,
        view({ look: true }),
        `Row ${i} has a next pair: ${a(i)} + ${b(j + 1)} = ${sum(i, j + 1)}`,
        `В строке ${i} есть следующая пара: ${a(i)} + ${b(j + 1)} = ${sum(i, j + 1)}`,
      );
      heapPush(heap, { s: sum(i, j + 1), i, j: j + 1 });
      push(
        7,
        view({ look: true }),
        `Push ${sum(i, j + 1)}: it now stands for row ${i}`,
        `Кладём ${sum(i, j + 1)} в кучу: теперь она представляет строку ${i}`,
      );
    } else
      push(6, view(), `Row ${i} has no more pairs: nothing to push`, `В строке ${i} пар больше нет: класть нечего`);
  }
  const seen = taken.size + heap.length;
  const all = NUMS1.length * NUMS2.length;
  push(
    3,
    view(),
    `${K} pairs found: stop. Only ${seen} of the ${all} pairs ever reached the heap`,
    `Найдено ${K} пары: стоп. До кучи дошли только ${seen} из ${all} пар`,
  );
  push(8, view(), `Return ${show(result)}`, `Возвращаем ${show(result)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-k-pairs-with-smallest-sums',
  pattern: 'heap',
  titleRu: 'Поиск k пар с наименьшими суммами',
  hook: T('A min-heap holds the next unused pair of each row; k pops give the answer: O(n + k log n).', 'Мин-куча хранит первую неиспользованную пару каждой строки; k извлечений, O(n + k log n).'),
  retold: T(
    `You get two arrays sorted in ascending order and a number k. A pair takes one number from each array. Return the k pairs with the smallest sums. Our example: [${NUMS1.join(', ')}], [${NUMS2.join(', ')}] and k = ${K} — the answer is [1, 2], [1, 3], [4, 2] and [4, 3], with sums 3, 4, 6 and 7.`,
    `Даны два массива, отсортированные по возрастанию, и число k. Пара — это по одному числу из каждого массива. Нужно вернуть k пар с наименьшими суммами. Наш пример: [${NUMS1.join(', ')}], [${NUMS2.join(', ')}] и k = ${K} — ответ [1, 2], [1, 3], [4, 2] и [4, 3], их суммы 3, 4, 6 и 7.`,
  ),
  example: T(
    `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}], k = ${K}. Row i holds the sums nums1[i] + nums2[j]; each row grows to the right, like a sorted list.`,
    `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}], k = ${K}. В строке i — суммы nums1[i] + nums2[j]; каждая строка растёт вправо, как отсортированный список.`,
  ),
  why: {
    en: [
      'nums2 is sorted, so each row of sums grows to the right. The pairs are k sorted lists, one per row, and the next smallest sum is always the first unused pair of some row.',
      'The heap holds exactly that first unused pair of every row, so its top is the next smallest sum. After a pop, the row moves on by one pair.',
      'The run stops after k pops: pairs further right in each row are never built, like the 9s here.',
    ],
    ru: [
      'nums2 отсортирован, поэтому каждая строка сумм растёт вправо. Пары — это k отсортированных списков, по одному на строку, и следующая наименьшая сумма — всегда первая неиспользованная пара какой-то строки.',
      'В куче лежит как раз первая неиспользованная пара каждой строки, поэтому наверху следующая наименьшая сумма. После того как пару достали, строка сдвигается на одну пару.',
      'Прогон кончается после k извлечений: пары правее в строках даже не строятся, как пары с 9 здесь.',
    ],
  },
  complexity: T(
    'Time O(n + k log n), where n is the length of nums1: a heap of one pair per row, then k pops and at most k pushes. Memory O(n + k) for the heap and the answer.',
    'Время O(n + k log n), где n — длина nums1: куча из одной пары на строку, затем k извлечений и не больше k добавлений. Память O(n + k) на кучу и ответ.',
  ),
  code: [
    'function kSmallestPairs(nums1, nums2, k):',
    '    heap = min-heap of (nums1[i] + nums2[0], i, 0) for each i',
    '    result = []',
    '    while size of result < k and heap is not empty:',
    '        (s, i, j) = pop min from heap',
    '        add [nums1[i], nums2[j]] to result',
    '        if j + 1 < len(nums2):',
    '            push (nums1[i] + nums2[j + 1], i, j + 1) into heap',
    '    return result',
  ],
  legend: [
    ['new', T('not in the heap yet', 'ещё не в куче')],
    ['fr', T('in the heap', 'в куче')],
    ['cur', T('just popped or added', 'только что достали или добавили')],
    ['done', T('in the result', 'уже в result')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = text(8, 12, 'nums2', 'ts', 'start');
    NUMS2.forEach((v, j) => (s += text(colX(j), 12, v, 'th')));
    view.grid.forEach((states, r) => {
      const y = rowY(r);
      s += text(8, y, `nums1[${r}] = ${a(r)}`, 'th', 'start');
      states.forEach((_, c) => {
        if (c === states.length - 1) return;
        const kind: EdgeKind = view.edge?.[0] === r && view.edge[1] === c ? 'cur' : 'new';
        s += edge(colX(c), y, colX(c + 1), y, kind, { r1: R, r2: R, arrow: true });
      });
      states.forEach((st, c) => (s += node(colX(c), y, R, st, sum(r, c))));
    });
    s += row(ru ? 'куча' : 'heap', view.heap, HEAP_Y, { x0: 150, w: 24, gap: 4, sub: ru ? 'меньшее слева' : 'smallest on the left' });
    s += row('result', view.result, RESULT_Y, { x0: X0, w: 40, gap: 6 });
    return svg(RESULT_Y + 38, s, `nums1 = [${NUMS1.join(', ')}], nums2 = [${NUMS2.join(', ')}], k = ${K}`);
  },
  check(fs) {
    const all = NUMS1.flatMap((_, i) => NUMS2.map((_, j) => [i, j] as const)).sort((p, q) => sum(...p) - sum(...q));
    const want = show(all.slice(0, K).map(([i, j]) => pair(i, j)));
    const got = fs.at(-1)?.vars.find(([k]) => k === 'result')?.[1];
    return got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
