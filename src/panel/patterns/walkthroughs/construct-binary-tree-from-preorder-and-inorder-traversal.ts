// 105. Construct Binary Tree from Preorder and Inorder Traversal, on our own tree of six nodes. The next value of the
// preorder is always the root of the current range, and its place in the inorder splits the range into the left and
// the right subtree. The key step: after 1 and its whole left side 7, 3, 4 are used up, next lands on 5, the root
// of the right side, without ever being moved back.
import { T, callStack, show } from '../core.ts';
import type { Frame, Walkthrough } from '../core.ts';
import { drawOrders, levelOrder, readBack } from './orders-drawing.ts';
import type { Built, OrdersView } from './orders-drawing.ts';

//         1
//       /   \
//      7     5
//     / \     \
//    3   4     6
const PRE = [1, 7, 3, 4, 5, 6];
const IN = [3, 7, 4, 1, 5, 6];
const ANSWER = '[1, 7, 5, 3, 4, none, 6]';

function frames(): Frame<OrdersView>[] {
  const f: Frame<OrdersView>[] = [];
  const nodes: Record<number, Built> = {};
  const taken: number[] = [];
  const pos = new Map(IN.map((v, k) => [v, k]));
  let next: number | null = null;
  const open: { lo: number; hi: number; val: number | null; mid: number | null }[] = [];
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const c = open.at(-1);
    const copy: Record<number, Built> = {};
    for (const [k, b] of Object.entries(nodes)) copy[Number(k)] = { ...b };
    f.push({
      line,
      vars: [
        ['preorder', show(PRE)],
        ['inorder', show(IN)],
        ['next', show(next)],
        ['lo', show(c?.lo)],
        ['hi', show(c?.hi)],
        ['val', show(c?.val)],
        ['mid', show(c?.mid)],
      ],
      cap: T(en, ru),
      view: { nodes: copy, taken: [...taken], root: c?.val === null || c?.val === undefined ? null : PRE.indexOf(c.val), next: next !== null && next < PRE.length ? next : null, lo: c?.lo ?? null, hi: c?.hi ?? null, mid: c?.mid ?? null },
      calls: calls.snapshot(),
    });
  };
  const range = (lo: number, hi: number): string => show(IN.slice(lo, hi + 1));
  const name = (k: number | null): string => (k === null ? 'none' : String(IN[k]));

  // side: which child of its parent this call builds; the right one starts after the whole left side is built.
  const build = (lo: number, hi: number, depth: number, parent: number | null, side: 'left' | 'right' | null): number | null => {
    const me = { lo, hi, val: null as number | null, mid: null as number | null };
    open.push(me);
    const record = calls.enter('build', `${lo}, ${hi}`);
    // The call starts on its check, like every call (MAR-267).
    if (lo > hi) {
      push(6, `lo = ${lo} > hi = ${hi}: no values here`, `lo = ${lo} > hi = ${hi}: значений нет`);
      record.ret = 'none';
      push(7, 'Return none', 'Возвращаем none');
      open.pop();
      calls.leave();
      return null;
    }
    push(6, `build(${lo}, ${hi}) over ${range(lo, hi)}: lo ≤ hi, the range is not empty`, `build(${lo}, ${hi}) по ${range(lo, hi)}: lo ≤ hi, диапазон не пуст`);
    const at = next ?? 0;
    const val = PRE[at] ?? 0;
    me.val = val;
    taken.push(at);
    const sibling = parent === null ? null : (nodes[parent]?.left ?? null);
    const leftSide = side === 'right' ? subtreeOf(nodes, sibling) : [];
    push(
      8,
      leftSide.length
        ? `build(${lo}, ${hi}): val = preorder[${at}] = ${val}. ${name(parent)}'s left side ${show(leftSide)} came first in preorder and is used up, so ${val} is the root of the right side`
        : `build(${lo}, ${hi}) over ${range(lo, hi)}: the next value in preorder is its root, val = preorder[${at}] = ${val}`,
      leftSide.length
        ? `build(${lo}, ${hi}): val = preorder[${at}] = ${val}. Левая сторона ${show(leftSide)} узла ${name(parent)} шла в прямом обходе раньше и уже разобрана, поэтому ${val} — корень правой стороны`
        : `build(${lo}, ${hi}) по ${range(lo, hi)}: следующее значение прямого обхода — его корень, val = preorder[${at}] = ${val}`,
    );
    next = at + 1;
    if (at === 0) push(9, `next = ${next}: preorder is read once, from left to right`, `next = ${next}: прямой обход читаем один раз, слева направо`);
    else push(9, `next = ${next}`, `next = ${next}`);
    const mid = pos.get(val) ?? 0;
    me.mid = mid;
    const left = range(lo, mid - 1);
    const right = range(mid + 1, hi);
    push(
      10,
      mid === lo && mid === hi
        ? `mid = pos[${val}] = ${mid}: ${val} is alone in its range, nothing on either side`
        : mid === lo
          ? `mid = pos[${val}] = ${mid} = lo: nothing in the range is left of ${val}, so its left subtree is empty; ${right} goes right`
          : mid === hi
            ? `mid = pos[${val}] = ${mid} = hi: ${left} is left of ${val}, nothing is right of it`
            : `mid = pos[${val}] = ${mid}: in inorder, ${left} is left of ${val} and ${right} is right of it`,
      mid === lo && mid === hi
        ? `mid = pos[${val}] = ${mid}: ${val} в диапазоне один, по бокам ничего`
        : mid === lo
          ? `mid = pos[${val}] = ${mid} = lo: левее ${val} в диапазоне ничего нет, левое поддерево пусто; ${right} — вправо`
          : mid === hi
            ? `mid = pos[${val}] = ${mid} = hi: левее ${val} стоят ${left}, правее — ничего`
            : `mid = pos[${val}] = ${mid}: в симметричном обходе левее ${val} стоят ${left}, правее — ${right}`,
    );
    nodes[mid] = { depth, parent, status: 'cur' };
    push(
      11,
      parent === null ? `${val} becomes the root, right above its place in inorder` : `${val} becomes a node, right under ${name(parent)}`,
      parent === null ? `${val} становится корнем — прямо над своим местом в симметричном обходе` : `${val} становится узлом под ${name(parent)}`,
    );
    const me2 = nodes[mid] as Built;
    // Every call is made on its own line first (MAR-267), an empty side too: its call then says there is nothing there.
    if (lo <= mid - 1) push(12, `Build the left subtree from ${left}`, `Строим левое поддерево из ${left}`);
    else push(12, `Left subtree: build(${lo}, ${mid - 1}), an empty range`, `Левое поддерево: build(${lo}, ${mid - 1}), пустой диапазон`);
    me2.status = 'wait';
    const l = build(lo, mid - 1, depth + 1, mid, 'left');
    me2.left = l;
    me2.status = 'cur';
    calls.back(`node.left = ${name(l)}`);
    push(12, `Back at ${val}: node.left = ${name(l)}`, `Снова в ${val}: node.left = ${name(l)}`);
    if (mid + 1 <= hi) push(13, `Build the right subtree from ${right}`, `Строим правое поддерево из ${right}`);
    else push(13, `Right subtree: build(${mid + 1}, ${hi}), an empty range`, `Правое поддерево: build(${mid + 1}, ${hi}), пустой диапазон`);
    me2.status = 'wait';
    const r = build(mid + 1, hi, depth + 1, mid, 'right');
    me2.right = r;
    me2.status = 'cur';
    calls.back(`node.right = ${name(r)}`);
    push(13, `Back at ${val}: node.right = ${name(r)}`, `Снова в ${val}: node.right = ${name(r)}`);
    me2.status = 'done';
    record.ret = `node(${val})`;
    push(
      14,
      parent === null ? `Return ${val}: the root of the whole tree` : `Return the subtree of ${val}, built from ${range(lo, hi)}`,
      parent === null ? `Возвращаем ${val}: корень всего дерева` : `Возвращаем поддерево ${val}, собранное из ${range(lo, hi)}`,
    );
    open.pop();
    calls.leave();
    return mid;
  };

  const top = calls.enter('buildTree', `${show(PRE)}, ${show(IN)}`);
  push(
    1,
    `pos = {${IN.map((v, k) => `${v}: ${k}`).join(', ')}}: where each value sits in inorder, found in O(1)`,
    `pos = {${IN.map((v, k) => `${v}: ${k}`).join(', ')}}: где стоит каждое значение в симметричном обходе, за O(1)`,
  );
  next = 0;
  push(2, 'next = 0: the first value of preorder is the root of the whole tree', 'next = 0: первое значение прямого обхода — корень всего дерева');
  push(3, `Build the tree from the whole inorder: build(0, ${IN.length - 1})`, `Строим дерево по всему симметричному обходу: build(0, ${IN.length - 1})`);
  const root = build(0, IN.length - 1, 0, null, null);
  calls.back(`node(${name(root)})`);
  top.ret = `node(${name(root)})`;
  push(
    3,
    `Return the tree, level by level ${levelOrder(nodes, IN)}: next went through preorder once, from 0 to ${next}`,
    `Возвращаем дерево, по уровням ${levelOrder(nodes, IN)}: next прошёл прямой обход один раз, от 0 до ${next}`,
  );
  return f;
}

// The values of the subtree under node k in preorder, in the tree built so far.
const subtreeOf = (nodes: Record<number, Built>, k: number | null | undefined): number[] =>
  k === null || k === undefined ? [] : [IN[k] ?? 0, ...subtreeOf(nodes, nodes[k]?.left), ...subtreeOf(nodes, nodes[k]?.right)];

const walkthrough: Walkthrough<OrdersView> = {
  slug: 'construct-binary-tree-from-preorder-and-inorder-traversal',
  pattern: 'divide-conquer',
  titleRu: 'Построение двоичного дерева по прямому и симметричному обходам',
  hook: T('Take roots from the front of preorder and split inorder at them via a map of indices: O(n).', 'Корни берём из начала preorder и делим inorder по ним через словарь индексов — O(n).'),
  retold: T(
    `You get two traversals of the same binary tree with distinct values: preorder (node, left subtree, right subtree) and inorder (left subtree, node, right subtree). Rebuild the tree. Our traversals: preorder [${PRE.join(', ')}], inorder [${IN.join(', ')}] — the tree, level by level, is ${ANSWER}.`,
    `Даны два обхода одного двоичного дерева с разными значениями: прямой (узел, левое поддерево, правое) и симметричный (левое поддерево, узел, правое). Нужно восстановить дерево. Наши обходы: прямой [${PRE.join(', ')}], симметричный [${IN.join(', ')}] — дерево по уровням: ${ANSWER}.`,
  ),
  example: T(
    `rebuild a binary tree from its preorder [${PRE.join(', ')}] and inorder [${IN.join(', ')}].`,
    `восстановить двоичное дерево по прямому обходу [${PRE.join(', ')}] и симметричному [${IN.join(', ')}].`,
  ),
  why: {
    en: [
      'Preorder starts with the root, and in inorder the root stands between its left and right subtrees: one look-up in pos splits the range into the two subtrees.',
      'Preorder lists the whole left subtree before the right one, so building left first takes the values exactly in preorder: next only moves forward.',
      'Each half is the same problem on a smaller range, so the same function builds it; an empty range is an empty subtree.',
    ],
    ru: [
      'Прямой обход начинается с корня, а в симметричном корень стоит между левым и правым поддеревьями: один взгляд в pos делит диапазон на два поддерева.',
      'Прямой обход перечисляет всё левое поддерево раньше правого, поэтому, если строить сначала левое, значения берутся ровно по порядку: next идёт только вперёд.',
      'Каждая половина — та же задача на меньшем диапазоне, её строит та же функция; пустой диапазон — пустое поддерево.',
    ],
  },
  complexity: T(
    'Time O(n): every value becomes a node once, and pos finds its place in O(1). Memory O(n): pos holds every value, and the call stack is as deep as the tree is tall.',
    'Время O(n): каждое значение один раз становится узлом, а pos находит его место за O(1). Память O(n): в pos все значения, а стек вызовов глубиной в высоту дерева.',
  ),
  code: [
    'function buildTree(preorder, inorder):',
    '    pos = map from each value to its index in inorder',
    '    next = 0  // index of the next root in preorder',
    '    return build(0, len(inorder) - 1)',
    '',
    'function build(lo, hi):',
    '    if lo > hi:',
    '        return none',
    '    val = preorder[next]',
    '    next = next + 1',
    '    mid = pos[val]',
    '    node = new node(val)',
    '    node.left = build(lo, mid - 1)',
    '    node.right = build(mid + 1, hi)',
    '    return node',
  ],
  legend: [
    ['new', T('not used yet', 'ещё не использовано')],
    ['alt', T('inorder range of the current call', 'диапазон текущего вызова в симметричном обходе')],
    ['cur', T('val: the current node', 'val: текущий узел')],
    ['fr', T('waiting for a subtree', 'ждёт поддерево')],
    ['done', T('used, subtree built', 'использовано, поддерево готово')],
  ],
  // One pass over preorder with a stack, without recursion (MAR-285): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/construct-binary-tree-from-preorder-and-inorder-traversal.ts') },
  frames,
  render: (view) => drawOrders('preorder', PRE, IN, view, 3),
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? {};
    // The tree is right exactly when it gives both traversals back.
    const pre = readBack(nodes, IN, 'pre');
    const ino = readBack(nodes, IN, 'in');
    if (show(pre) !== show(PRE) || show(ino) !== show(IN)) return { ok: false, msg: `read back ${show(pre)} and ${show(ino)}` };
    return levelOrder(nodes, IN) === ANSWER && last?.calls?.stack[0]?.ret === 'node(1)'
      ? { ok: true }
      : { ok: false, msg: `level order ${levelOrder(nodes, IN)}, retold ${ANSWER}` };
  },
};

export default walkthrough;
