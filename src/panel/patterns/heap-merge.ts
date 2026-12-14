import { T, svg, text, node, edge, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

type ListNode = { val: number; next: ListNode | null };
type View = { lists: CellState[][]; edge: [number, number] | null; heap: number[]; result: number[]; fresh: boolean };

const LISTS: readonly (readonly number[])[] = [
  [1, 4, 7],
  [2, 5],
  [3, 6, 8],
];
const K = LISTS.length;
const R = 13;
const X0 = 128;
const GAP = 44;
const ROW_Y = (i: number): number => 22 + i * 40;
const HEAP_Y = 134;
const RESULT_Y = 180;

const build = (vals: readonly number[]): ListNode | null => {
  let head: ListNode | null = null;
  for (const v of [...vals].reverse()) head = { val: v, next: head };
  return head;
};
const name = (i: number): string => `lists[${i}]`;
const joinEn = (xs: readonly unknown[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const joinRu = (xs: readonly unknown[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs.at(-1)}`);
const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const lists = LISTS.map(build);
  const where = new Map<ListNode, [number, number]>();
  lists.forEach((head, i) => {
    let col = 0;
    for (let n = head; n; n = n.next) where.set(n, [i, col++]);
  });
  const taken = new Set<ListNode>();
  let heap: ListNode[] | null = null;
  let result: number[] | null = null;
  let cur: ListNode | null = null;
  let looking = false;
  const vars = (): [string, string][] => [
    ['heap', show(heap?.map((n) => n.val))],
    ['result', show(result)],
    ['node', show(cur?.val)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    const inHeap = new Set(heap ?? []);
    const live = line >= 4 && line <= 7 ? cur : null;
    const at = live ? where.get(live) : undefined;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lists: lists.map((head) => {
          const st: CellState[] = [];
          for (let n = head; n; n = n.next) st.push(n === live ? 'cur' : taken.has(n) ? 'done' : inHeap.has(n) ? 'fr' : 'new');
          return st;
        }),
        edge: looking && at ? at : null,
        heap: (heap ?? []).map((n) => n.val),
        result: [...(result ?? [])],
        fresh: live !== null && line >= 5,
      },
    });
  };
  const heapPush = (h: ListNode[], n: ListNode): void => {
    const i = h.findIndex((x) => x.val > n.val);
    h.splice(i < 0 ? h.length : i, 0, n);
  };
  const listOf = (n: ListNode): string => name(where.get(n)?.[0] ?? -1);
  const tails = lists.map((head) => {
    let n = head;
    while (n?.next) n = n.next;
    return n;
  });
  const runOut = (): number[] => tails.flatMap((n, i) => (n && taken.has(n) ? [i] : []));

  heap = [];
  for (const head of lists) if (head) heapPush(heap, head);
  const firsts = heap.map((n) => n.val);
  push(
    1,
    `Put each list's first node in the heap: ${joinEn(firsts)} (an empty list would add nothing)`,
    `Кладём в кучу первый узел каждого списка: ${joinRu(firsts)} (пустой список ничего бы не добавил)`,
  );
  result = [];
  push(2, 'Nothing merged yet: result = []', 'Пока ничего не слито: result = []');
  for (;;) {
    if (!heap.length) {
      push(3, 'The heap is empty: every node is merged', 'Куча пуста: все узлы слиты');
      break;
    }
    const out = runOut().map(name);
    if (!out.length)
      push(
        3,
        `The heap holds ${nodesEn(heap.length)}, one per list: keep going`,
        `В куче ${nodesRu(heap.length)}, по одному из каждого списка: продолжаем`,
      );
    else
      push(
        3,
        `The heap holds ${nodesEn(heap.length)}: ${joinEn(out)} ${out.length === 1 ? 'has' : 'have'} run out`,
        `В куче ${nodesRu(heap.length)}: ${joinRu(out)} ${out.length === 1 ? 'закончился' : 'закончились'}`,
      );
    const vals = heap.map((n) => n.val);
    const popped = heap.shift();
    if (!popped) break;
    cur = popped;
    const from = listOf(popped);
    if (vals.length === 1) push(4, `Pop the only node left: ${popped.val} from ${from}`, `Достаём единственный оставшийся узел: ${popped.val} из ${from}`);
    else
      push(
        4,
        `Pop the ${vals.length === 2 ? 'smaller' : 'smallest'} of ${joinEn(vals)}: node ${popped.val} from ${from}`,
        `Достаём ${vals.length === 2 ? 'меньший' : 'наименьший'} из ${joinRu(vals)}: узел ${popped.val} из ${from}`,
      );
    taken.add(popped);
    result.push(popped.val);
    push(5, `Append ${popped.val} to the result`, `Добавляем ${popped.val} в result`);
    looking = true;
    const nxt = popped.next;
    if (!nxt) {
      push(6, `${popped.val} is the last node of ${from}: its next is none`, `${popped.val} — последний узел ${from}: его next равен none`);
      looking = false;
      continue;
    }
    push(6, `${popped.val} has a next node: ${nxt.val}`, `У ${popped.val} есть следующий узел: ${nxt.val}`);
    heapPush(heap, nxt);
    push(7, `Push ${nxt.val} into the heap: it now stands for ${from}`, `Кладём ${nxt.val} в кучу: теперь ${from} представлен в ней узлом ${nxt.val}`);
    looking = false;
  }
  push(8, `Return the merged list: ${show(result)}`, `Возвращаем слитый список: ${show(result)}`);
  return f;
}

const variant: Variant<View> = {
  id: 'merge-k',
  label: T('Merge k lists', 'Слияние k списков'),
  example: T(
    `merge ${K} sorted linked lists, ${joinEn(LISTS.map((l) => l.join(' → ')))}, into one sorted list. Answer: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8.`,
    `слить ${K} отсортированных связных списка, ${joinRu(LISTS.map((l) => l.join(' → ')))}, в один отсортированный. Ответ: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8.`,
  ),
  idea: T(
    'The same, but the heap holds the first item of each of k sorted lists. The next item of the merged answer is always on top, so the k lists are not compared every time.',
    'То же, но в куче лежат первые элементы k отсортированных списков. Наверху всегда следующий элемент общего ответа, поэтому не нужно каждый раз сравнивать все k списков.',
  ),
  how: {
    en: [
      'Put one candidate per list in the heap: its first node, skipping empty lists. The heap compares nodes by node.val.',
      'Pop the smallest node and append it to the result.',
      "If the popped node has a next, push node.next: it becomes that list's candidate.",
      'The same shape finds the k-th smallest in a matrix with sorted rows (pop k times) and the smallest range that covers every list (also track the largest candidate).',
    ],
    ru: [
      'Положи в кучу по одному кандидату от каждого списка — его первый узел, пустые списки пропусти. Куча сравнивает узлы по node.val.',
      'Достань наименьший узел и добавь его в ответ.',
      'Если у него есть следующий, положи node.next в кучу: теперь он кандидат от этого списка.',
      'Так же решаются k-й наименьший в матрице с отсортированными строками (достать k раз) и наименьший диапазон, покрывающий все списки (ещё следи за наибольшим кандидатом).',
    ],
  },
  code: [
    'function mergeLists(lists):',
    "    heap = min-heap of each list's head",
    '    result = []',
    '    while heap is not empty:',
    '        node = heap.popMin()',
    '        result.add(node.val)',
    '        if node.next is not none:',
    '            heap.push(node.next)',
    '    return result',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('in the heap', 'в куче')],
    ['cur', T('node, just popped', 'node, только что достали')],
    ['done', T('in the result', 'уже в result')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = '';
    view.lists.forEach((states, i) => {
      const y = ROW_Y(i);
      s += text(8, y, name(i), 'th', 'start');
      states.forEach((_, j) => {
        const kind: EdgeKind = view.edge?.[0] === i && view.edge[1] === j ? 'cur' : 'new';
        const x = X0 + R + j * GAP;
        s += j === states.length - 1 ? edge(x, y, x + GAP - 18, y, kind, { r1: R, arrow: true }) : edge(x, y, x + GAP, y, kind, { r1: R, r2: R, arrow: true });
      });
      const nx = X0 + R + states.length * GAP;
      s += `<g class="st-new nil"><rect x="${nx - 18}" y="${y - 9}" width="36" height="18" rx="5"/><text x="${nx}" y="${y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
      states.forEach((st, j) => (s += node(X0 + R + j * GAP, y, R, st, LISTS[i]?.[j])));
    });
    const opts = { x0: X0, w: 24, gap: 4 };
    s += row(ru ? 'куча' : 'heap', view.heap, HEAP_Y, { ...opts, sub: ru ? 'меньшее слева' : 'smallest on the left' });
    s += row(
      ru ? 'результат' : 'result',
      view.result.map((v, i): [number, CellState] => [v, view.fresh && i === view.result.length - 1 ? 'cur' : 'done']),
      RESULT_Y,
      opts,
    );
    return svg(RESULT_Y + 40, s);
  },
  check(fs) {
    const want = LISTS.flat().sort((a, b) => a - b);
    const got = fs.at(-1)?.vars.find(([k]) => k === 'result')?.[1];
    return got === show(want) ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${show(want)}` };
  },
};

export default variant;
