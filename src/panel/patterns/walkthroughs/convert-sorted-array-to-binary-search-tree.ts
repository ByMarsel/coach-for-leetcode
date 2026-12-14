// 108. Convert Sorted Array to Binary Search Tree, on our own array of six values: the middle becomes the root and
// the halves become its subtrees. Six values have two middles; the run takes the left one, 0, so the left half gets
// two values and the right half three, and the tree still comes out balanced.
import { T, array, callStack, edge, node, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const NUMS = [-7, -2, 0, 3, 8, 11];
const R = 16;
const ARR_Y = 24;
const ARR_H = 32;
const TREE_Y = 124;
const LEVEL = 46;

// A node is named by its index in nums; left and right stay undefined until the call that builds them returns.
type Built = { depth: number; parent: number | null; left?: number | null; right?: number | null; status: 'cur' | 'wait' | 'done' };
type View = { nodes: Record<number, Built>; lo: number | null; hi: number | null; mid: number | null };

// The answer by brute force: the level order of the tree the run builds, with none for an empty child inside it.
const levelOrder = (nodes: Record<number, Built>, root: number): string => {
  const out: string[] = [];
  const queue: (number | null)[] = [root];
  while (queue.length) {
    const k = queue.shift();
    if (k === null || k === undefined) {
      out.push('none');
      continue;
    }
    out.push(String(NUMS[k]));
    queue.push(nodes[k]?.left ?? null, nodes[k]?.right ?? null);
  }
  while (out.at(-1) === 'none') out.pop();
  return `[${out.join(', ')}]`;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: Record<number, Built> = {};
  const open: { lo: number; hi: number; mid: number | null }[] = [];
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const c = open.at(-1);
    const copy: Record<number, Built> = {};
    for (const [k, b] of Object.entries(nodes)) copy[Number(k)] = { ...b };
    const mid = c?.mid ?? null;
    f.push({
      line,
      vars: [
        ['nums', show(NUMS)],
        ['lo', show(c?.lo)],
        ['hi', show(c?.hi)],
        ['mid', show(mid)],
        ['node', mid === null || !nodes[mid] ? '–' : String(NUMS[mid])],
      ],
      cap: T(en, ru),
      view: { nodes: copy, lo: c?.lo ?? null, hi: c?.hi ?? null, mid },
      calls: calls.snapshot(),
    });
  };
  const range = (lo: number, hi: number): string => show(NUMS.slice(lo, hi + 1));
  const name = (k: number | null): string => (k === null ? 'none' : String(NUMS[k]));

  const build = (lo: number, hi: number, depth: number, parent: number | null): number | null => {
    const me = { lo, hi, mid: null as number | null };
    open.push(me);
    const record = calls.enter('build', `${lo}, ${hi}`);
    if (lo > hi) {
      // The call starts on its check, like every call (MAR-267), then returns.
      push(4, `lo = ${lo} > hi = ${hi}: no values here`, `lo = ${lo} > hi = ${hi}: значений нет`);
      record.ret = 'none';
      push(5, 'Return none', 'Возвращаем none');
      open.pop();
      calls.leave();
      return null;
    }
    push(4, `build(${lo}, ${hi}): the range ${range(lo, hi)} is not empty`, `build(${lo}, ${hi}): диапазон ${range(lo, hi)} не пуст`);
    const mid = Math.floor((lo + hi) / 2);
    me.mid = mid;
    const n = hi - lo + 1;
    if (n % 2 === 0)
      push(
        6,
        `mid = (${lo} + ${hi}) / 2 = ${mid}: ${n} values have two middles, ${NUMS[mid]} and ${NUMS[mid + 1]}; rounding down takes the left one`,
        `mid = (${lo} + ${hi}) / 2 = ${mid}: у ${n} значений две середины, ${NUMS[mid]} и ${NUMS[mid + 1]}; округление вниз берёт левую`,
      );
    else push(6, `mid = (${lo} + ${hi}) / 2 = ${mid}: the middle value is ${NUMS[mid]}`, `mid = (${lo} + ${hi}) / 2 = ${mid}: в середине стоит ${NUMS[mid]}`);
    nodes[mid] = { depth, parent, status: 'cur' };
    const smaller = mid - lo;
    const larger = hi - mid;
    const en = (k: number): string => `${k} ${k === 1 ? 'value goes' : 'values go'}`;
    const ru = (k: number): string => `${k} ${k === 1 ? 'значение уйдёт' : 'значения уйдут'}`;
    push(
      7,
      n === 1
        ? `${NUMS[mid]} becomes a node: nothing is left on either side, so both its children will be none`
        : smaller === 0
          ? `${NUMS[mid]} becomes a node: nothing here is smaller, ${en(larger)} right`
          : smaller === larger
            ? `${NUMS[mid]} becomes a node: ${en(smaller)} left, ${larger} larger right`
            : `${NUMS[mid]} becomes a node: ${en(smaller)} left, ${larger} larger go right. The halves differ by one value, so their trees will differ in height by at most one`,
      n === 1
        ? `${NUMS[mid]} становится узлом: по бокам ничего не осталось, оба потомка будут none`
        : smaller === 0
          ? `${NUMS[mid]} становится узлом: меньших здесь нет, ${ru(larger)} вправо`
          : smaller === larger
            ? `${NUMS[mid]} становится узлом: ${ru(smaller)} влево, столько же — вправо`
            : `${NUMS[mid]} становится узлом: ${ru(smaller)} влево, ${larger} — вправо. Половины отличаются на одно значение, значит, высоты их деревьев — не больше чем на один`,
    );
    const me2 = nodes[mid] as Built;
    // Every call is made on its own line first (MAR-267), an empty side too: its call then says there is nothing there.
    if (lo <= mid - 1) push(8, `Build the left subtree from ${range(lo, mid - 1)}`, `Строим левое поддерево из ${range(lo, mid - 1)}`);
    else push(8, `Left subtree: build(${lo}, ${mid - 1}), an empty range`, `Левое поддерево: build(${lo}, ${mid - 1}), пустой диапазон`);
    me2.status = 'wait';
    const left = build(lo, mid - 1, depth + 1, mid);
    me2.left = left;
    me2.status = 'cur';
    calls.back(`node.left = ${name(left)}`);
    push(8, `Back at ${NUMS[mid]}: node.left = ${name(left)}`, `Снова в ${NUMS[mid]}: node.left = ${name(left)}`);
    if (mid + 1 <= hi) push(9, `Build the right subtree from ${range(mid + 1, hi)}`, `Строим правое поддерево из ${range(mid + 1, hi)}`);
    else push(9, `Right subtree: build(${mid + 1}, ${hi}), an empty range`, `Правое поддерево: build(${mid + 1}, ${hi}), пустой диапазон`);
    me2.status = 'wait';
    const right = build(mid + 1, hi, depth + 1, mid);
    me2.right = right;
    me2.status = 'cur';
    calls.back(`node.right = ${name(right)}`);
    push(9, `Back at ${NUMS[mid]}: node.right = ${name(right)}`, `Снова в ${NUMS[mid]}: node.right = ${name(right)}`);
    me2.status = 'done';
    record.ret = `node(${NUMS[mid]})`;
    push(
      10,
      parent === null ? `Return ${NUMS[mid]}: the root of the whole tree` : `Return the subtree of ${NUMS[mid]}, built from ${range(lo, hi)}`,
      parent === null ? `Возвращаем ${NUMS[mid]}: корень всего дерева` : `Возвращаем поддерево ${NUMS[mid]}, собранное из ${range(lo, hi)}`,
    );
    open.pop();
    calls.leave();
    return mid;
  };

  const top = calls.enter('sortedArrayToBST', show(NUMS));
  push(1, `Build the tree from the whole array: build(0, ${NUMS.length - 1})`, `Строим дерево из всего массива: build(0, ${NUMS.length - 1})`);
  const root = build(0, NUMS.length - 1, 0, null);
  calls.back(`node(${name(root)})`);
  top.ret = `node(${name(root)})`;
  push(
    1,
    `Return the tree: level by level ${root === null ? '[]' : levelOrder(nodes, root)}. Both subtrees of ${name(root)} have height 2: balanced`,
    `Возвращаем дерево: по уровням ${root === null ? '[]' : levelOrder(nodes, root)}. Оба поддерева ${name(root)} высоты 2: сбалансировано`,
  );
  return f;
}

const nodeState = (b: Built): CellState => (b.status === 'cur' ? 'cur' : b.status === 'wait' ? 'fr' : 'done');

function render(view: View): string {
  const states = NUMS.map((_, k): CellState => {
    const b = view.nodes[k];
    if (b) return nodeState(b);
    return view.lo !== null && view.hi !== null && k >= view.lo && k <= view.hi ? 'alt' : 'new';
  });
  const a = array({ values: NUMS, states, y: ARR_Y, h: ARR_H, ptrs: [[view.lo, 'lo'], [view.mid, 'mid'], [view.hi, 'hi']] });
  // A node sits under its own cell: read left to right, the tree gives the array back in order.
  const at = (k: number): [number, number] => [a.X(k) + a.w / 2, TREE_Y + (view.nodes[k]?.depth ?? 0) * LEVEL];
  let s = '';
  for (const [k, b] of Object.entries(view.nodes)) {
    const c = Number(k);
    const p = b.parent === null ? undefined : view.nodes[b.parent];
    if (b.parent === null || !p) continue;
    // The child exists once its call has made it; the parent links to it when that call returns.
    const kind: EdgeKind = p.left === c || p.right === c ? 'tree' : 'new';
    s += edge(...at(b.parent), ...at(c), kind, { r1: R, r2: R });
  }
  for (const [k, b] of Object.entries(view.nodes)) s += node(...at(Number(k)), R, nodeState(b), NUMS[Number(k)]);
  return svg(TREE_Y + 2 * LEVEL + R + 8, a.svg + s, `tree from ${show(NUMS)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'convert-sorted-array-to-binary-search-tree',
  pattern: 'divide-conquer',
  titleRu: 'Отсортированный массив в бинарное дерево поиска',
  hook: T('The middle value becomes the root and each half builds a subtree the same way: O(n) time.', 'Середина массива становится корнем, а половины так же строят поддеревья, — O(n).'),
  retold: T(
    'You get an array of numbers sorted in increasing order. Build a binary search tree from all of them that is height-balanced: at every node, the heights of the two subtrees differ by at most one. Any such tree will do. Our array: [-7, -2, 0, 3, 8, 11] — one answer, level by level, is [0, -7, 8, none, -2, 3, 11].',
    'Дан массив чисел, отсортированный по возрастанию. Нужно построить из всех них двоичное дерево поиска, сбалансированное по высоте: в каждом узле высоты двух поддеревьев отличаются не больше чем на один. Подойдёт любое такое дерево. Наш массив: [-7, -2, 0, 3, 8, 11] — один из ответов по уровням: [0, -7, 8, none, -2, 3, 11].',
  ),
  example: T(
    'build a balanced binary search tree from the sorted array [-7, -2, 0, 3, 8, 11]: the middle is the root, the halves are the subtrees.',
    'построить сбалансированное дерево поиска из отсортированного массива [-7, -2, 0, 3, 8, 11]: середина — корень, половины — поддеревья.',
  ),
  why: {
    en: [
      'Everything left of the middle is smaller and everything right of it is larger, so the middle as the root with the halves below it is a search tree, and the same holds inside each half.',
      'The two halves differ in size by at most one value, so their trees differ in height by at most one: the whole tree is balanced.',
      'With an even count either middle works; rounding down just puts the extra value on the right, as with -7 and -2.',
    ],
    ru: [
      'Всё левее середины меньше неё, а всё правее — больше, поэтому середина в корне и половины под ней дают дерево поиска; то же верно внутри каждой половины.',
      'Половины отличаются по размеру не больше чем на одно значение, поэтому и высоты их деревьев — не больше чем на один: всё дерево сбалансировано.',
      'При чётном количестве подходит любая из двух середин; округление вниз просто отдаёт лишнее значение правой стороне, как у -7 и -2.',
    ],
  },
  complexity: T(
    'Time O(n): each value becomes a node once, and a call does O(1) work besides its two calls. Memory O(log n) besides the tree: the call stack is as deep as the balanced tree is tall.',
    'Время O(n): каждое значение один раз становится узлом, а вызов кроме двух вызовов делает O(1) работы. Память O(log n) сверх самого дерева: стек вызовов глубиной в высоту сбалансированного дерева.',
  ),
  code: [
    'function sortedArrayToBST(nums):',
    '    return build(0, len(nums) - 1)',
    '',
    'function build(lo, hi):',
    '    if lo > hi:',
    '        return none',
    '    mid = (lo + hi) / 2  // rounded down',
    '    node = new node(nums[mid])',
    '    node.left = build(lo, mid - 1)',
    '    node.right = build(mid + 1, hi)',
    '    return node',
  ],
  legend: [
    ['new', T('not in the tree yet', 'ещё не в дереве')],
    ['alt', T('range of the current call', 'диапазон текущего вызова')],
    ['cur', T('middle: the current node', 'середина: текущий узел')],
    ['fr', T('waiting for a subtree', 'ждёт поддерево')],
    ['done', T('subtree built', 'поддерево готово')],
  ],
  // A stack of ranges, each with the node it hangs under, without recursion (MAR-285): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/convert-sorted-array-to-binary-search-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? {};
    const root = Object.keys(nodes)
      .map(Number)
      .find((k) => nodes[k]?.depth === 0);
    if (root === undefined) return { ok: false, msg: 'no root' };
    // A search tree read in order gives the sorted array back, and every value is used once; heights are checked node by node.
    const order: number[] = [];
    let balanced = true;
    const walk = (k: number | null | undefined): number => {
      if (k === null || k === undefined) return 0;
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
    return levelOrder(nodes, root) === want && last?.calls?.stack[0]?.ret === 'node(0)'
      ? { ok: true }
      : { ok: false, msg: `level order ${levelOrder(nodes, root)}, retold ${want}` };
  },
};

export default walkthrough;
