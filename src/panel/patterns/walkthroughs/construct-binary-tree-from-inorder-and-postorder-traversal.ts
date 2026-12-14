// 106. Construct Binary Tree from Inorder and Postorder Traversal, on our own tree of six nodes. Postorder ends with
// the root, so it is read from the end; read so, it gives the root, then the whole right subtree, then the left one.
// The key step: right after the root 4, next lands on 2, the root of the right side, so the right subtree has to be
// built first; built left first, the range [9, 8] would get 2, which is not even in it.
import { T, callStack, show } from '../core.ts';
import type { Frame, Walkthrough } from '../core.ts';
import { drawOrders, levelOrder, readBack } from './orders-drawing.ts';
import type { Built, OrdersView } from './orders-drawing.ts';

//         4
//       /   \
//      9     2
//       \   / \
//        8 7   5
const IN = [9, 8, 4, 7, 2, 5];
const POST = [8, 9, 7, 5, 2, 4];
const ANSWER = '[4, 9, 2, none, 8, 7, 5]';

// The values of the subtree under node k in the order they come off the end of postorder: node, right, left.
const backwards = (nodes: Record<number, Built>, k: number | null | undefined): number[] =>
  k === null || k === undefined ? [] : [IN[k] ?? 0, ...backwards(nodes, nodes[k]?.right), ...backwards(nodes, nodes[k]?.left)];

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
        ['inorder', show(IN)],
        ['postorder', show(POST)],
        ['next', show(next)],
        ['lo', show(c?.lo)],
        ['hi', show(c?.hi)],
        ['val', show(c?.val)],
        ['mid', show(c?.mid)],
      ],
      cap: T(en, ru),
      view: { nodes: copy, taken: [...taken], root: c?.val === null || c?.val === undefined ? null : POST.indexOf(c.val), next: next !== null && next >= 0 ? next : null, lo: c?.lo ?? null, hi: c?.hi ?? null, mid: c?.mid ?? null },
      calls: calls.snapshot(),
    });
  };
  const range = (lo: number, hi: number): string => show(IN.slice(lo, hi + 1));
  const name = (k: number | null): string => (k === null ? 'none' : String(IN[k]));

  // side: which child of its parent this call builds; the left one starts after the whole right side is built.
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
    const val = POST[at] ?? 0;
    me.val = val;
    taken.push(at);
    const rightSide = side === 'left' ? backwards(nodes, parent === null ? null : (nodes[parent]?.right ?? null)) : [];
    push(
      8,
      side === 'right' && parent !== null && nodes[parent]?.depth === 0
        ? `build(${lo}, ${hi}): val = postorder[${at}] = ${val}. Right after the root comes ${val}, the root of the right side ${range(lo, hi)}. Built left first, the range ${range(0, (parent ?? 0) - 1)} would have taken ${val}, which is not even in it`
        : rightSide.length
          ? `build(${lo}, ${hi}): val = postorder[${at}] = ${val}. ${name(parent)}'s right side ${show(rightSide)} came off the end first and is used up, so ${val} is the root of the left side`
          : `build(${lo}, ${hi}) over ${range(lo, hi)}: the next value from the end of postorder is its root, val = postorder[${at}] = ${val}`,
      side === 'right' && parent !== null && nodes[parent]?.depth === 0
        ? `build(${lo}, ${hi}): val = postorder[${at}] = ${val}. Сразу за корнем идёт ${val} — корень правой стороны ${range(lo, hi)}. Если бы первой строили левую сторону, диапазону ${range(0, (parent ?? 0) - 1)} достался бы ${val}, которого в нём даже нет`
        : rightSide.length
          ? `build(${lo}, ${hi}): val = postorder[${at}] = ${val}. Правая сторона ${show(rightSide)} узла ${name(parent)} снята с конца раньше и уже разобрана, поэтому ${val} — корень левой стороны`
          : `build(${lo}, ${hi}) по ${range(lo, hi)}: следующее значение с конца обратного обхода — его корень, val = postorder[${at}] = ${val}`,
    );
    next = at - 1;
    if (at === POST.length - 1)
      push(9, `next = ${next}: postorder is read once, from right to left`, `next = ${next}: обратный обход читаем один раз, справа налево`);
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
          ? `mid = pos[${val}] = ${mid} = lo: nothing is left of ${val}, ${right} is right of it`
          : mid === hi
            ? `mid = pos[${val}] = ${mid} = hi: ${left} is left of ${val}, nothing is right of it`
            : `mid = pos[${val}] = ${mid}: in inorder, ${left} is left of ${val} and ${right} is right of it`,
      mid === lo && mid === hi
        ? `mid = pos[${val}] = ${mid}: ${val} в диапазоне один, по бокам ничего`
        : mid === lo
          ? `mid = pos[${val}] = ${mid} = lo: левее ${val} ничего нет, правее — ${right}`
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
    if (mid + 1 > hi) push(12, `Right subtree: build(${mid + 1}, ${hi}), an empty range`, `Правое поддерево: build(${mid + 1}, ${hi}), пустой диапазон`);
    else
      push(
        12,
        parent === null
          ? `Right first: from the end, postorder gives the root, then the whole right subtree, then the left. Build the right subtree from ${right}`
          : `Build the right subtree from ${right}`,
        parent === null
          ? `Сначала правое: с конца обратный обход даёт корень, потом всё правое поддерево, потом левое. Строим правое поддерево из ${right}`
          : `Строим правое поддерево из ${right}`,
      );
    me2.status = 'wait';
    const r = build(mid + 1, hi, depth + 1, mid, 'right');
    me2.right = r;
    me2.status = 'cur';
    calls.back(`node.right = ${name(r)}`);
    push(12, `Back at ${val}: node.right = ${name(r)}`, `Снова в ${val}: node.right = ${name(r)}`);
    if (lo <= mid - 1) push(13, `Build the left subtree from ${left}`, `Строим левое поддерево из ${left}`);
    else push(13, `Left subtree: build(${lo}, ${mid - 1}), an empty range`, `Левое поддерево: build(${lo}, ${mid - 1}), пустой диапазон`);
    me2.status = 'wait';
    const l = build(lo, mid - 1, depth + 1, mid, 'left');
    me2.left = l;
    me2.status = 'cur';
    calls.back(`node.left = ${name(l)}`);
    push(13, `Back at ${val}: node.left = ${name(l)}`, `Снова в ${val}: node.left = ${name(l)}`);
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

  const top = calls.enter('buildTree', `${show(IN)}, ${show(POST)}`);
  push(
    1,
    `pos = {${IN.map((v, k) => `${v}: ${k}`).join(', ')}}: where each value sits in inorder, found in O(1)`,
    `pos = {${IN.map((v, k) => `${v}: ${k}`).join(', ')}}: где стоит каждое значение в симметричном обходе, за O(1)`,
  );
  next = POST.length - 1;
  push(
    2,
    `next = ${next}: postorder ends with the root of the whole tree`,
    `next = ${next}: обратный обход заканчивается корнем всего дерева`,
  );
  push(3, `Build the tree from the whole inorder: build(0, ${IN.length - 1})`, `Строим дерево по всему симметричному обходу: build(0, ${IN.length - 1})`);
  const root = build(0, IN.length - 1, 0, null, null);
  calls.back(`node(${name(root)})`);
  top.ret = `node(${name(root)})`;
  push(
    3,
    `Return the tree, level by level ${levelOrder(nodes, IN)}: next went through postorder once, from ${POST.length - 1} down to ${next}`,
    `Возвращаем дерево, по уровням ${levelOrder(nodes, IN)}: next прошёл обратный обход один раз, от ${POST.length - 1} до ${next}`,
  );
  return f;
}

const walkthrough: Walkthrough<OrdersView> = {
  slug: 'construct-binary-tree-from-inorder-and-postorder-traversal',
  pattern: 'divide-conquer',
  titleRu: 'Построение двоичного дерева по симметричному и обратному обходам',
  hook: T('Take roots from the end of postorder, split inorder at them via a map, build right first: O(n).', 'Корни берём с конца postorder, делим inorder по ним через словарь и строим сначала правое — O(n).'),
  retold: T(
    `You get two traversals of the same binary tree with distinct values: inorder (left subtree, node, right subtree) and postorder (left subtree, right subtree, node). Rebuild the tree. Our traversals: inorder [${IN.join(', ')}], postorder [${POST.join(', ')}] — the tree, level by level, is ${ANSWER}.`,
    `Даны два обхода одного двоичного дерева с разными значениями: симметричный (левое поддерево, узел, правое) и обратный (левое поддерево, правое, узел). Нужно восстановить дерево. Наши обходы: симметричный [${IN.join(', ')}], обратный [${POST.join(', ')}] — дерево по уровням: ${ANSWER}.`,
  ),
  example: T(
    `rebuild a binary tree from its inorder [${IN.join(', ')}] and postorder [${POST.join(', ')}].`,
    `восстановить двоичное дерево по симметричному обходу [${IN.join(', ')}] и обратному [${POST.join(', ')}].`,
  ),
  why: {
    en: [
      'Postorder ends with the root, and in inorder the root stands between its left and right subtrees: one look-up in pos splits the range into the two subtrees.',
      'Read from the end, postorder is node, right subtree, left subtree. So the right side is built first: then next, moving only backwards, always points at the root of the range being built.',
      'Each half is the same problem on a smaller range, so the same function builds it; an empty range is an empty subtree.',
    ],
    ru: [
      'Обратный обход заканчивается корнем, а в симметричном корень стоит между левым и правым поддеревьями: один взгляд в pos делит диапазон на два поддерева.',
      'С конца обратный обход читается как узел, правое поддерево, левое. Поэтому правую сторону строим первой: тогда next, двигаясь только назад, всегда указывает на корень строящегося диапазона.',
      'Каждая половина — та же задача на меньшем диапазоне, её строит та же функция; пустой диапазон — пустое поддерево.',
    ],
  },
  complexity: T(
    'Time O(n): every value becomes a node once, and pos finds its place in O(1). Memory O(n): pos holds every value, and the call stack is as deep as the tree is tall.',
    'Время O(n): каждое значение один раз становится узлом, а pos находит его место за O(1). Память O(n): в pos все значения, а стек вызовов глубиной в высоту дерева.',
  ),
  code: [
    'function buildTree(inorder, postorder):',
    '    pos = map from each value to its index in inorder',
    '    next = len(postorder) - 1  // roots from the end',
    '    return build(0, len(inorder) - 1)',
    '',
    'function build(lo, hi):',
    '    if lo > hi:',
    '        return none',
    '    val = postorder[next]',
    '    next = next - 1',
    '    mid = pos[val]',
    '    node = new node(val)',
    '    node.right = build(mid + 1, hi)  // right first',
    '    node.left = build(lo, mid - 1)',
    '    return node',
  ],
  legend: [
    ['new', T('not used yet', 'ещё не использовано')],
    ['alt', T('inorder range of the current call', 'диапазон текущего вызова в симметричном обходе')],
    ['cur', T('val: the current node', 'val: текущий узел')],
    ['fr', T('waiting for a subtree', 'ждёт поддерево')],
    ['done', T('used, subtree built', 'использовано, поддерево готово')],
  ],
  // One pass over postorder from its end with a stack, without recursion (MAR-285): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/construct-binary-tree-from-inorder-and-postorder-traversal.ts') },
  frames,
  render: (view) => drawOrders('postorder', POST, IN, view, 3),
  check(fs) {
    const last = fs.at(-1);
    const nodes = last?.view.nodes ?? {};
    // The tree is right exactly when it gives both traversals back.
    const ino = readBack(nodes, IN, 'in');
    const post = readBack(nodes, IN, 'post');
    if (show(ino) !== show(IN) || show(post) !== show(POST)) return { ok: false, msg: `read back ${show(ino)} and ${show(post)}` };
    return levelOrder(nodes, IN) === ANSWER && last?.calls?.stack[0]?.ret === 'node(4)'
      ? { ok: true }
      : { ok: false, msg: `level order ${levelOrder(nodes, IN)}, retold ${ANSWER}` };
  },
};

export default walkthrough;
