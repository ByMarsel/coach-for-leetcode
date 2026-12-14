// 108. Convert Sorted Array to Binary Search Tree without recursion (MAR-285), on the same six values as the recursive
// walkthrough. A stack holds the ranges still to build, each with the node it hangs under and on which side. The left
// range is pushed last, so it comes off first: the nodes are made in the same order as the recursion makes them, and
// the tree is the same, [0, -7, 8, none, -2, 3, 11].
import { T, array, cell, edge, node, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';

const NUMS = [-7, -2, 0, 3, 8, 11];
const R = 16;
const ARR_Y = 24;
const ARR_H = 32;
const TREE_Y = 124;
const LEVEL = 46;
const STACK_Y = TREE_Y + 2 * LEVEL + R + 34;
const STACK_X = 110;
const STACK_W = 76;

// A node is named by its index in nums. linked: its parent already points at it.
type Built = { depth: number; parent: number | null; linked: boolean; left?: number; right?: number };
// A range on the stack: build nums[lo..hi] and hang it on parent's side; parent null is dummy.
type Range = { lo: number; hi: number; parent: number | null; side: 'left' | 'right' };
type View = { nodes: Record<number, Built>; stack: Range[]; pushed: number; lo: number | null; hi: number | null; mid: number | null; made: number | null };

const name = (k: number | null): string => (k === null ? 'dummy' : String(NUMS[k]));
const range = (lo: number, hi: number): string => show(NUMS.slice(lo, hi + 1));
const entry = (e: Range): string => `(${e.lo}, ${e.hi}, ${name(e.parent)}, ${e.side})`;

// The answer by brute force: the level order of the tree, with none for an empty child inside it.
const levelOrder = (nodes: Record<number, Built>, root: number | undefined): string => {
  const out: string[] = [];
  const queue: (number | undefined)[] = root === undefined ? [] : [root];
  while (queue.length) {
    const k = queue.shift();
    if (k === undefined) {
      out.push('none');
      continue;
    }
    out.push(String(NUMS[k]));
    queue.push(nodes[k]?.left, nodes[k]?.right);
  }
  while (out.at(-1) === 'none') out.pop();
  return `[${out.join(', ')}]`;
};
const rootOf = (nodes: Record<number, Built>): number | undefined =>
  Object.keys(nodes)
    .map(Number)
    .find((k) => nodes[k]?.parent === null && nodes[k]?.linked);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: Record<number, Built> = {};
  const stack: Range[] = [];
  let pushed = 0;
  let cur: Range | null = null;
  let mid: number | null = null;
  let made: number | null = null;
  // The variables keep their last values between turns; the drawing lights the range and its node only within a turn.
  let lit = false;
  // What the variables panel shows: mid and node keep their values until the next turn assigns them again.
  let shownMid: number | null = null;
  let shownNode: number | null = null;
  const push = (line: number, en: string, ru: string): void => {
    const copy: Record<number, Built> = {};
    for (const [k, b] of Object.entries(nodes)) copy[Number(k)] = { ...b };
    f.push({
      line,
      vars: [
        ['nums', show(NUMS)],
        ['stack', stack.length ? `[${stack.map(entry).join(', ')}]` : '[]'],
        ['lo', show(cur?.lo)],
        ['hi', show(cur?.hi)],
        ['parent', cur ? name(cur.parent) : '–'],
        ['side', cur?.side ?? '–'],
        ['mid', show(shownMid)],
        ['node', shownNode === null ? '–' : name(shownNode)],
      ],
      cap: T(en, ru),
      view: {
        nodes: copy,
        stack: stack.map((e) => ({ ...e })),
        pushed,
        lo: lit ? (cur?.lo ?? null) : null,
        hi: lit ? (cur?.hi ?? null) : null,
        mid: lit ? mid : null,
        made: lit ? made : null,
      },
    });
    pushed = 0;
  };

  push(1, 'dummy: a spare node, the root will hang as its left child', 'dummy: запасной узел, корень повиснет его левым ребёнком');
  stack.push({ lo: 0, hi: NUMS.length - 1, parent: null, side: 'left' });
  pushed = 1;
  push(
    2,
    `stack = [(0, ${NUMS.length - 1}, dummy, left)]: the whole array is still to build, under dummy`,
    `stack = [(0, ${NUMS.length - 1}, dummy, left)]: весь массив ещё предстоит построить, под dummy`,
  );
  for (;;) {
    lit = false;
    push(
      3,
      stack.length ? `The stack holds ${stack.length === 1 ? 'one range' : `${stack.length} ranges`}: go on` : 'The stack is empty: every range is built',
      stack.length ? `В стеке ${stack.length === 1 ? 'один диапазон' : `${stack.length} диапазона`}: продолжаем` : 'Стек пуст: все диапазоны построены',
    );
    const top = stack.pop();
    if (!top) break;
    cur = top;
    mid = null;
    made = null;
    lit = true;
    const { lo, hi, parent, side } = top;
    push(
      4,
      `Pop ${entry(top)}: build ${range(lo, hi)} and hang it as ${name(parent)}.${side}`,
      `Снимаем ${entry(top)}: строим ${range(lo, hi)} и вешаем как ${name(parent)}.${side}`,
    );
    mid = Math.floor((lo + hi) / 2);
    shownMid = mid;
    const n = hi - lo + 1;
    if (n % 2 === 0)
      push(
        5,
        `mid = (${lo} + ${hi}) / 2 = ${mid}: ${n} values have two middles, ${NUMS[mid]} and ${NUMS[mid + 1]}; rounding down takes the left one`,
        `mid = (${lo} + ${hi}) / 2 = ${mid}: у ${n} значений две середины, ${NUMS[mid]} и ${NUMS[mid + 1]}; округление вниз берёт левую`,
      );
    else push(5, `mid = (${lo} + ${hi}) / 2 = ${mid}: the middle value is ${NUMS[mid]}`, `mid = (${lo} + ${hi}) / 2 = ${mid}: в середине стоит ${NUMS[mid]}`);
    const depth = parent === null ? 0 : (nodes[parent]?.depth ?? 0) + 1;
    nodes[mid] = { depth, parent, linked: false };
    made = mid;
    shownNode = mid;
    push(6, `${NUMS[mid]} becomes a node`, `${NUMS[mid]} становится узлом`);
    const me = nodes[mid] as Built;
    me.linked = true;
    const p = parent === null ? undefined : nodes[parent];
    if (p) p[side] = mid;
    push(
      7,
      parent === null ? `dummy.left = ${NUMS[mid]}: it is the root of the tree` : `${name(parent)}.${side} = ${NUMS[mid]}`,
      parent === null ? `dummy.left = ${NUMS[mid]}: это корень дерева` : `${name(parent)}.${side} = ${NUMS[mid]}`,
    );
    if (mid < hi) {
      stack.push({ lo: mid + 1, hi, parent: mid, side: 'right' });
      pushed = 1;
      push(
        8,
        `${range(mid + 1, hi)} is right of ${NUMS[mid]}: push (${mid + 1}, ${hi}, ${NUMS[mid]}, right), it waits below the left half`,
        `${range(mid + 1, hi)} правее ${NUMS[mid]}: кладём (${mid + 1}, ${hi}, ${NUMS[mid]}, right), он подождёт под левой половиной`,
      );
    } else push(8, `mid = hi: nothing is right of ${NUMS[mid]}, its right child stays none`, `mid = hi: правее ${NUMS[mid]} ничего, правый ребёнок остаётся none`);
    if (lo < mid) {
      stack.push({ lo, hi: mid - 1, parent: mid, side: 'left' });
      pushed = 1;
      push(
        9,
        `${range(lo, mid - 1)} is left of ${NUMS[mid]}: push (${lo}, ${mid - 1}, ${NUMS[mid]}, left). It is on top, so it is built next, as the recursion would`,
        `${range(lo, mid - 1)} левее ${NUMS[mid]}: кладём (${lo}, ${mid - 1}, ${NUMS[mid]}, left). Он сверху, его строим следующим, как и рекурсия`,
      );
    } else push(9, `mid = lo: nothing is left of ${NUMS[mid]}, its left child stays none`, `mid = lo: левее ${NUMS[mid]} ничего, левый ребёнок остаётся none`);
  }
  const root = rootOf(nodes);
  push(
    10,
    `Return dummy.left, ${name(root ?? null)}: level by level ${levelOrder(nodes, root)}, the same tree as the recursion builds, without a call stack`,
    `Возвращаем dummy.left, ${name(root ?? null)}: по уровням ${levelOrder(nodes, root)} — то же дерево, что строит рекурсия, без стека вызовов`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  // A node waits while a range under it is still on the stack.
  const waiting = new Set(view.stack.map((e) => e.parent));
  const nodeState = (k: number): CellState => (k === view.made ? 'cur' : waiting.has(k) ? 'fr' : 'done');
  const states = NUMS.map((_, k): CellState => {
    if (view.nodes[k]) return nodeState(k);
    return view.lo !== null && view.hi !== null && k >= view.lo && k <= view.hi ? 'alt' : 'new';
  });
  const a = array({ values: NUMS, states, y: ARR_Y, h: ARR_H, ptrs: [[view.lo, 'lo'], [view.mid, 'mid'], [view.hi, 'hi']] });
  // A node sits under its own cell: read left to right, the tree gives the array back in order.
  const at = (k: number): [number, number] => [a.X(k) + a.w / 2, TREE_Y + (view.nodes[k]?.depth ?? 0) * LEVEL];
  let s = '';
  for (const [k, b] of Object.entries(view.nodes)) {
    if (b.parent === null) continue;
    const kind: EdgeKind = b.linked ? 'tree' : 'new';
    s += edge(...at(b.parent), ...at(Number(k)), kind, { r1: R, r2: R });
  }
  for (const k of Object.keys(view.nodes).map(Number)) s += node(...at(k), R, nodeState(k), NUMS[k]);
  // The stack, its top on the right: what is left to build, and where each piece hangs.
  s += text(8, STACK_Y + 8, lang === 'ru' ? 'стек' : 'stack', 'th', 'start');
  s += text(8, STACK_Y + 24, lang === 'ru' ? 'верх справа' : 'top: right', 'ts', 'start');
  if (!view.stack.length) s += text(STACK_X, STACK_Y + 15, '—', 'ts', 'start');
  // Each range as lo..hi, with where it hangs over it.
  view.stack.forEach((e, i) => {
    const fresh = i >= view.stack.length - view.pushed;
    const x = STACK_X + i * (STACK_W + 8);
    s += text(x + STACK_W / 2, STACK_Y - 9, `→ ${name(e.parent)}.${e.side}`, 'ts');
    s += cell(x, STACK_Y, STACK_W, 30, fresh ? 'cur' : 'fr', `${e.lo}..${e.hi}`);
  });
  return svg(STACK_Y + 38, a.svg + s, `tree from ${show(NUMS)} without recursion`);
}

const alt: AltRun<View> = {
  example: T(
    'build a balanced binary search tree from [-7, -2, 0, 3, 8, 11] without recursion: a stack keeps the ranges still to build and where each one hangs.',
    'построить сбалансированное дерево поиска из [-7, -2, 0, 3, 8, 11] без рекурсии: стек хранит диапазоны, которые ещё строить, и куда каждый вешать.',
  ),
  why: {
    en: [
      'Each range on the stack is the same piece of work as one call of the recursion: its middle becomes a node, and the halves become its subtrees, so the tree is a balanced search tree for the same reasons.',
      'A range carries its parent and side, so its node is hung in place the moment it is made: nothing has to wait for a value to come back.',
      'The left half is pushed last, so it comes off first: the nodes are made in the same order as the recursion makes them.',
    ],
    ru: [
      'Каждый диапазон в стеке — та же работа, что один вызов рекурсии: его середина становится узлом, а половины — его поддеревьями, поэтому дерево — сбалансированное дерево поиска по тем же причинам.',
      'Диапазон несёт своего родителя и сторону, поэтому узел вешается на место сразу, как появился: ждать, пока вернётся значение, не нужно.',
      'Левую половину кладём последней, поэтому снимаем её первой: узлы появляются в том же порядке, что и в рекурсии.',
    ],
  },
  complexity: T(
    'Time O(n): each value comes off the stack once and becomes a node, with O(1) work. Memory O(log n) besides the tree: the stack holds at most one waiting right range per level of the balanced tree.',
    'Время O(n): каждое значение один раз снимается со стека и становится узлом, за O(1). Память O(log n) сверх самого дерева: в стеке не больше одного ждущего правого диапазона на уровень сбалансированного дерева.',
  ),
  code: [
    'function sortedArrayToBST(nums):',
    '    dummy = new node()  // the root hangs as dummy.left',
    '    stack = [(0, len(nums) - 1, dummy, left)]',
    '    while stack is not empty:',
    '        lo, hi, parent, side = stack.pop()',
    '        mid = (lo + hi) / 2  // rounded down',
    '        node = new node(nums[mid])',
    '        parent.side = node',
    '        if mid < hi: stack.push(mid + 1, hi, node, right)',
    '        if lo < mid: stack.push(lo, mid - 1, node, left)',
    '    return dummy.left',
  ],
  legend: [
    ['new', T('not in the tree yet', 'ещё не в дереве')],
    ['alt', T('range just taken off the stack', 'диапазон, только что снятый со стека')],
    ['cur', T('the node just made, a range just pushed', 'только что созданный узел, только что положенный диапазон')],
    ['fr', T('waiting: a range under it is on the stack', 'ждёт: диапазон под ним ещё в стеке')],
    ['done', T('in the tree, nothing left to hang under it', 'в дереве, под ним вешать больше нечего')],
  ],
  frames,
  render,
  answer: (fs) => `node(${name(rootOf(fs.at(-1)?.view.nodes ?? {}) ?? null)})`,
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? {};
    const root = rootOf(nodes);
    if (root === undefined) return { ok: false, msg: 'no root' };
    // A search tree read in order gives the sorted array back, and every value is used once; heights are checked node by node.
    const order: number[] = [];
    let balanced = true;
    const walk = (k: number | undefined): number => {
      if (k === undefined) return 0;
      const hl = walk(nodes[k]?.left);
      order.push(NUMS[k] ?? 0);
      const hr = walk(nodes[k]?.right);
      if (Math.abs(hl - hr) > 1) balanced = false;
      return Math.max(hl, hr) + 1;
    };
    walk(root);
    if (show(order) !== show(NUMS)) return { ok: false, msg: `in order ${show(order)}, want ${show(NUMS)}` };
    if (!balanced) return { ok: false, msg: 'not height-balanced' };
    const want = '[0, -7, 8, none, -2, 3, 11]';
    return levelOrder(nodes, root) === want && last?.view.stack.length === 0 ? { ok: true } : { ok: false, msg: `level order ${levelOrder(nodes, root)}, retold ${want}` };
  },
};

export default alt;
