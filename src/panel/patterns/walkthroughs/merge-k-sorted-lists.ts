// 23. Merge k Sorted Lists, on our own example: the card's merge of k lists, but on real linked lists. An empty list
// has no head and adds nothing to the heap; each popped node is linked after tail as it is, no copies, and when a
// list runs out the heap simply gets smaller.
import { T, cell, edge, node, pointer, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

type ListNode = { val: number; next: ListNode | null };

const LISTS: readonly (readonly number[])[] = [[2, 6], [], [1, 4, 7], [3, 5]];
const R = 13;
const X0 = 96;
const GAP = 44;
const rowY = (i: number): number => 20 + i * 36;
const HEAP_Y = 158;
const CHAIN_Y = 222;
const CHAIN_X = 84;
const CHAIN_GAP = 38;

const build = (vals: readonly number[]): ListNode | null => {
  let head: ListNode | null = null;
  for (const v of [...vals].reverse()) head = { val: v, next: head };
  return head;
};
const name = (i: number): string => `lists[${i}]`;
const joinEn = (xs: readonly unknown[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const joinRu = (xs: readonly unknown[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs.at(-1)}`);
const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'узел' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'узла' : 'узлов'}`;

type View = {
  lists: CellState[][];
  // The link from a list node to its next, lit while the run looks at node.next.
  edge: [number, number] | null;
  heap: number[];
  // The answer after the dummy: the linked values, and whether the last one was just linked.
  chain: number[];
  linked: boolean;
  // Where tail stands: -1 is the dummy, n the n-th node of the answer; null before tail exists.
  tail: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const lists = LISTS.map(build);
  // The nodes of each list as given: tail.next relinks them as the run goes, the drawing keeps them in their rows.
  const rows = lists.map((h) => {
    const r: ListNode[] = [];
    for (let n = h; n; n = n.next) r.push(n);
    return r;
  });
  const where = new Map<ListNode, [number, number]>();
  rows.forEach((r, i) => r.forEach((n, col) => where.set(n, [i, col])));
  let heap: ListNode[] | null = null;
  let head: ListNode | null | undefined;
  let cur: ListNode | null | undefined;
  let tail: ListNode | null = null;
  let dummy: ListNode | null = null;
  const chain: ListNode[] = [];
  const vars = (): [string, string][] => [
    ['heap', show(heap?.map((n) => n.val))],
    ['head', head === undefined ? show(null) : head === null ? 'none' : String(head.val)],
    ['node', show(cur?.val)],
    ['tail', tail === null ? show(null) : tail === dummy ? 'dummy' : String(tail.val)],
  ];
  const view = ({ live = null, look = false, linked = false }: { live?: ListNode | null; look?: boolean; linked?: boolean } = {}): View => {
    const inHeap = new Set(heap ?? []);
    const done = new Set(chain);
    const at = live ? where.get(live) : undefined;
    return {
      lists: rows.map((r) => r.map((n): CellState => (n === live ? 'cur' : done.has(n) ? 'done' : inHeap.has(n) ? 'fr' : 'new'))),
      edge: look && at ? at : null,
      heap: (heap ?? []).map((n) => n.val),
      chain: chain.map((n) => n.val),
      linked,
      tail: tail === null ? null : tail === dummy ? -1 : chain.indexOf(tail),
    };
  };
  const push = (line: number, v: View, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: v });
  };
  // The heap is kept sorted here; a real heap only promises its top, which is all the run reads.
  const heapPush = (h: ListNode[], n: ListNode): void => {
    const i = h.findIndex((x) => x.val > n.val);
    h.splice(i < 0 ? h.length : i, 0, n);
  };
  const listOf = (n: ListNode): string => name(where.get(n)?.[0] ?? -1);
  const tails = rows.map((r) => r.at(-1));

  heap = [];
  push(1, view(), 'The heap will hold one node per list, ordered by node.val', 'В куче будет по одному узлу от каждого списка, по node.val');
  lists.forEach((h, i) => {
    head = h;
    push(
      2,
      view(),
      h ? `${name(i)}: head = ${h.val}` : `${name(i)} is empty: head = none`,
      h ? `${name(i)}: head = ${h.val}` : `${name(i)} пуст: head = none`,
    );
    if (!h) {
      push(3, view(), 'head is none: the empty list adds nothing to the heap', 'head равен none: пустой список ничего не кладёт в кучу');
      return;
    }
    push(3, view(), `head ${h.val} is a node`, `head ${h.val} — это узел`);
    heapPush(heap ?? [], h);
    push(4, view(), `Push ${h.val} into the heap`, `Кладём ${h.val} в кучу`);
  });
  dummy = { val: 0, next: null };
  push(
    5,
    view(),
    'A dummy node before the answer: the first real node is linked after it like any other',
    'Фиктивный узел dummy перед ответом: первый настоящий узел привяжется к нему, как и все остальные',
  );
  tail = dummy;
  push(6, view(), 'tail is the last node of the answer: the dummy for now', 'tail — последний узел ответа: пока это dummy');
  for (;;) {
    if (!heap.length) {
      push(7, view(), 'The heap is empty: every node is linked', 'Куча пуста: все узлы привязаны');
      break;
    }
    const out = tails.flatMap((n, i) => (n && chain.includes(n) ? [name(i)] : []));
    push(
      7,
      view(),
      out.length
        ? `The heap holds ${nodesEn(heap.length)}: ${joinEn(out)} ${out.length === 1 ? 'has' : 'have'} run out`
        : `The heap holds ${nodesEn(heap.length)}, one per non-empty list`,
      out.length
        ? `В куче ${nodesRu(heap.length)}: ${joinRu(out)} ${out.length === 1 ? 'закончился' : 'закончились'}`
        : `В куче ${nodesRu(heap.length)}, по одному от каждого непустого списка`,
    );
    const vals = heap.map((n) => n.val);
    const popped = heap.shift();
    if (!popped) break;
    cur = popped;
    push(
      8,
      view({ live: popped }),
      vals.length === 1
        ? `Pop the only node left: ${popped.val} from ${listOf(popped)}`
        : `Pop the smallest of ${joinEn(vals)}: node ${popped.val} from ${listOf(popped)}`,
      vals.length === 1
        ? `Достаём единственный оставшийся узел: ${popped.val} из ${listOf(popped)}`
        : `Достаём наименьший из ${joinRu(vals)}: узел ${popped.val} из ${listOf(popped)}`,
    );
    const prev = tail === dummy ? 'dummy' : String(tail?.val);
    if (tail) tail.next = popped;
    chain.push(popped);
    push(
      9,
      view({ live: popped, linked: true }),
      chain.length === 1 ? `Link ${popped.val} after dummy: the node itself, not a copy` : `Link ${popped.val} after ${prev}`,
      chain.length === 1 ? `Привязываем ${popped.val} после dummy: сам узел, а не копию` : `Привязываем ${popped.val} после ${prev}`,
    );
    tail = popped;
    push(10, view({ live: popped }), `tail moves to ${popped.val}`, `tail переходит на ${popped.val}`);
    const nxt = popped.next;
    if (!nxt) {
      push(
        11,
        view({ live: popped, look: true }),
        `${popped.val} is the last node of ${listOf(popped)}: nothing to push, the heap gets smaller`,
        `${popped.val} — последний узел ${listOf(popped)}: класть нечего, куча уменьшается`,
      );
      continue;
    }
    push(11, view({ live: popped, look: true }), `${popped.val} has a next node: ${nxt.val}`, `У ${popped.val} есть следующий узел: ${nxt.val}`);
    heapPush(heap, nxt);
    push(
      12,
      view({ live: popped, look: true }),
      `Push ${nxt.val}: it now stands for ${listOf(nxt)}`,
      `Кладём ${nxt.val} в кучу: теперь он представляет ${listOf(nxt)}`,
    );
  }
  const merged: number[] = [];
  for (let n = dummy.next; n; n = n.next) merged.push(n.val);
  push(13, view(), `Return dummy.next, the merged list: ${merged.join(' → ')}`, `Возвращаем dummy.next — слитый список: ${merged.join(' → ')}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'merge-k-sorted-lists',
  pattern: 'heap',
  titleRu: 'Слияние k отсортированных списков',
  hook: T('A min-heap holds the head of each list, so its top is always the next node: O(N log k).', 'В куче лежит по голове каждого списка, и её вершина — следующий узел ответа, O(N log k).'),
  retold: T(
    `You get k linked lists, each sorted in ascending order; some may be empty. Join all their nodes into one sorted linked list and return its head. Our example: ${LISTS.map((l) => (l.length ? l.join(' → ') : 'an empty list')).join(', ')} — the answer is 1 → 2 → 3 → 4 → 5 → 6 → 7.`,
    `Даны k связных списков, каждый отсортирован по возрастанию; какие-то могут быть пустыми. Нужно соединить все их узлы в один отсортированный связный список и вернуть его голову. Наш пример: ${LISTS.map((l) => (l.length ? l.join(' → ') : 'пустой список')).join(', ')} — ответ 1 → 2 → 3 → 4 → 5 → 6 → 7.`,
  ),
  example: T(
    `${LISTS.map((l) => (l.length ? l.join(' → ') : 'an empty list')).join(', ')}. On the left the lists, below the heap and the answer growing after the dummy node.`,
    `${LISTS.map((l) => (l.length ? l.join(' → ') : 'пустой список')).join(', ')}. Слева — списки, ниже — куча и ответ, который растёт после узла dummy.`,
  ),
  why: {
    en: [
      'Each list is sorted, so the smallest node not yet linked is always the first unused node of some list. The heap holds exactly those, one per list, so its top is the next node of the answer.',
      'An empty list has no head and never enters the heap; a list that runs out pushes nothing, and the heap just gets smaller. Neither needs a special case later.',
      'The dummy node lets the first node be linked like every other one, so tail.next = node is the same line every time; the nodes are relinked, never copied.',
    ],
    ru: [
      'Каждый список отсортирован, поэтому наименьший ещё не привязанный узел — всегда первый неиспользованный узел какого-то списка. В куче лежат ровно такие, по одному на список, поэтому наверху следующий узел ответа.',
      'У пустого списка нет головы, и он не попадает в кучу; закончившийся список ничего не кладёт, и куча просто уменьшается. Ни то ни другое не требует особого случая дальше.',
      'Фиктивный узел dummy позволяет привязать первый узел так же, как остальные, поэтому tail.next = node — одна строка на все случаи; узлы перевязываются, а не копируются.',
    ],
  },
  complexity: T(
    'Time O(N log k) for N nodes in k lists: each node is pushed and popped once on a heap of at most k. Memory O(k) for the heap: the answer reuses the nodes.',
    'Время O(N log k) для N узлов в k списках: каждый узел один раз попадает в кучу не больше чем из k и один раз её покидает. Память O(k) на кучу: ответ собран из тех же узлов.',
  ),
  code: [
    'function mergeKLists(lists):',
    '    heap = empty min-heap  // ordered by node.val',
    '    for each head in lists:',
    '        if head is not none:',
    '            push head into heap',
    '    dummy = new node',
    '    tail = dummy',
    '    while heap is not empty:',
    '        node = pop min from heap',
    '        tail.next = node',
    '        tail = node',
    '        if node.next is not none:',
    '            push node.next into heap',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('in the heap', 'в куче')],
    ['cur', T('node, just popped', 'node, только что достали')],
    ['done', T('linked into the answer', 'уже в ответе')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = '';
    view.lists.forEach((states, i) => {
      const y = rowY(i);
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
    s += row(ru ? 'куча' : 'heap', view.heap, HEAP_Y, { x0: 150, w: 24, gap: 4, sub: ru ? 'меньшее слева' : 'smallest on the left' });
    if (view.tail !== null) {
      s += cell(8, CHAIN_Y - 12, 52, 24, 'new', 'dummy');
      const cx = (n: number): number => CHAIN_X + R + n * CHAIN_GAP;
      view.chain.forEach((_, n) => {
        const kind: EdgeKind = view.linked && n === view.chain.length - 1 ? 'cur' : 'new';
        s += edge(n ? cx(n - 1) : 60, CHAIN_Y, cx(n), CHAIN_Y, kind, { r1: n ? R : 0, r2: R, arrow: true });
      });
      view.chain.forEach((v, n) => (s += node(cx(n), CHAIN_Y, R, view.linked && n === view.chain.length - 1 ? 'cur' : 'done', v)));
      s += pointer(view.tail < 0 ? 34 : cx(view.tail), CHAIN_Y + (view.tail < 0 ? 14 : R + 2), 'tail');
    }
    return svg(CHAIN_Y + 48, s, LISTS.map((l) => (l.length ? l.join(' → ') : 'none')).join(', '));
  },
  check(fs) {
    const want = LISTS.flat().sort((a, b) => a - b);
    const got = fs.at(-1)?.view.chain ?? [];
    return show(got) === show(want) ? { ok: true } : { ok: false, msg: `merged ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
