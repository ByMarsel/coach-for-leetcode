// 114. Flatten Binary Tree to Linked List, on our own tree and in O(1) memory: at each node with a left subtree, the
// right subtree is hung on the last node of the left one in pre-order, and the left subtree moves to the right.
// The key step: 2, the whole right half of the tree, ends up under 6.
import { T, row, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { at, circle, layout, link, order, under, valOf } from './tree-drawing.ts';
import type { Kids, Side, Tree } from './tree-drawing.ts';

//         4
//       /   \
//      8     2
//     / \   /
//    1   6 5
const TREE: Tree = {
  vals: [4, 8, 2, 1, 6, 5],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: 4 },
    { left: 5, right: null },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
const ANSWER = order(TREE, 'pre');

type View = {
  kids: Kids[];
  node: number | null;
  last: number | null;
  // Nodes node has moved past: everything from the root down to them is already one list.
  passed: number[];
  // The link this step changed, or the left link it is about to drop.
  hot: { from: number; side: Side; kind: EdgeKind } | null;
};

// The list as it runs along the right links from the root, as far as it goes.
const chain = (kids: readonly Kids[]): number[] => {
  const out: number[] = [];
  for (let i: number | null = 0; i !== null && out.length <= kids.length; i = kids[i]?.right ?? null) out.push(i);
  return out;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const kids: Kids[] = TREE.kids.map((k) => ({ ...k }));
  const passed: number[] = [];
  let node: number | null = null;
  let last: number | null = null;
  let hot: View['hot'] = null;
  const v = (i: number | null): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [['node', f.length ? v(node) : '–'], ['last', last === null ? '–' : v(last)]],
      cap: T(en, ru),
      view: { kids: kids.map((k) => ({ ...k })), node, last, passed: [...passed], hot },
    });
    hot = null;
  };

  node = 0;
  push(1, `node = root, ${v(node)}`, `node = root, ${v(node)}`);
  for (;;) {
    if (node === null) {
      push(2, `node is none: the tree is one list, ${chain(kids).map(v).join(' → ')}`, `node — none: дерево стало одним списком: ${chain(kids).map(v).join(' → ')}`);
      break;
    }
    const n: number = node;
    push(2, `node is ${v(n)}, not none`, `node — ${v(n)}, не none`);
    const left = kids[n]?.left ?? null;
    if (left === null) {
      push(3, `${v(n)} has no left subtree: it is already in place`, `У ${v(n)} нет левого поддерева: он уже на месте`);
    } else {
      push(3, `${v(n)} has a left subtree, ${v(left)}: it has to move to the right`, `У ${v(n)} есть левое поддерево ${v(left)}: его надо перенести вправо`);
      last = left;
      push(4, `last = ${v(left)}: look for the last node of the left subtree in pre-order`, `last = ${v(left)}: ищем последний узел левого поддерева в прямом порядке`);
      for (;;) {
        const r: number | null = kids[last]?.right ?? null;
        if (r === null) {
          push(5, `${v(last)} has no right child: it is the last one`, `У ${v(last)} нет правого потомка: он последний`);
          break;
        }
        push(5, `${v(last)}.right is ${v(r)}: go further right`, `${v(last)}.right — ${v(r)}: идём дальше вправо`);
        last = r;
        push(6, `last = ${v(r)}`, `last = ${v(r)}`);
      }
      const lastNode: number = last;
      const right = kids[n]?.right ?? null;
      (kids[lastNode] as Kids).right = right;
      hot = { from: lastNode, side: 'right', kind: 'cur' };
      push(
        7,
        right === null
          ? `${v(lastNode)}.right = ${v(n)}.right, none: ${v(n)} has nothing on its right to save`
          : n === 0
            ? `${v(lastNode)}.right = ${v(right)}: the whole right half of the tree hangs under ${v(lastNode)}, the last node before it in pre-order`
            : `${v(lastNode)}.right = ${v(right)}: ${v(n)}'s right subtree comes right after ${v(lastNode)} in pre-order`,
        right === null
          ? `${v(lastNode)}.right = ${v(n)}.right, none: справа у ${v(n)} нечего сохранять`
          : n === 0
            ? `${v(lastNode)}.right = ${v(right)}: вся правая половина дерева повисает на ${v(lastNode)}, последнем узле перед ней в прямом порядке`
            : `${v(lastNode)}.right = ${v(right)}: правое поддерево ${v(n)} идёт в прямом порядке сразу за ${v(lastNode)}`,
      );
      (kids[n] as Kids).right = left;
      hot = { from: n, side: 'right', kind: 'cur' };
      push(8, `${v(n)}.right = ${v(left)}: the left subtree moves to the right`, `${v(n)}.right = ${v(left)}: левое поддерево переезжает направо`);
      (kids[n] as Kids).left = null;
      push(9, `${v(n)}.left = none: ${v(n)} keeps only its right link`, `${v(n)}.left = none: у ${v(n)} остаётся только правая ссылка`);
      last = null;
    }
    passed.push(n);
    node = kids[n]?.right ?? null;
    push(
      10,
      node === null ? `node = ${v(n)}.right, none: that was the last node` : `node = ${v(n)}.right, ${v(node)}`,
      node === null ? `node = ${v(n)}.right, none: это был последний узел` : `node = ${v(n)}.right, ${v(node)}`,
    );
  }
  push(11, `Done: ${chain(kids).map(v).join(' → ')}, the pre-order of the tree along right links`, `Готово: ${chain(kids).map(v).join(' → ')} — прямой порядок дерева по правым ссылкам`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const listed = chain(view.kids);
  const inList = new Set(view.passed);
  let s = '';
  view.kids.forEach((k, i) => {
    for (const side of ['left', 'right'] as Side[]) {
      const j = k[side];
      if (j === null) continue;
      const isHot = view.hot?.from === i && view.hot.side === side;
      const kind: EdgeKind = isHot ? 'cur' : side === 'right' && inList.has(i) ? 'tree' : 'new';
      // A right link the tree did not have bends up, so it stays apart from a left link to the same node
      // and clears the nodes it passes.
      const moved = side === 'right' && TREE.kids[i]?.right !== j;
      const [x1] = at(L, i);
      const [x2] = at(L, j);
      s += link(L, i, j, kind, moved ? (x2 < x1 ? 16 : -16) : 0);
    }
  });
  TREE.vals.forEach((val, i) => {
    const st: CellState = i === view.node ? 'cur' : i === view.last ? 'alt' : inList.has(i) ? 'done' : 'new';
    s += circle(L, i, st, val);
    if (i === view.last) s += under(L, i, 'last');
  });
  s += row(
    lang === 'ru' ? 'по right' : 'via right',
    listed.map((i): [number, CellState] => [TREE.vals[i] as number, i === view.node ? 'cur' : inList.has(i) ? 'done' : 'new']),
    L.nodesBottom + 22,
    { sub: lang === 'ru' ? 'от корня' : 'from the root', x0: 124 },
  );
  return svg(L.nodesBottom + 62, s, `pre-order ${show(ANSWER)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'flatten-binary-tree-to-linked-list',
  pattern: 'tree-traversal',
  titleRu: 'Разворачивание бинарного дерева в связный список',
  hook: T('Hang the right subtree under the last node of the left one, then move left to right: O(n).', 'Правое поддерево цепляем к последнему узлу левого, а левое переносим вправо, O(n) и O(1) памяти.'),
  retold: T(
    `You get the root of a binary tree. Turn it, in place, into a list along the right links: every left link becomes none, and following right from the root gives the nodes in pre-order. Our tree: 4 with children 8 and 2; 8 has children 1 and 6; 2 has a left child, 5 — the answer is ${ANSWER.join(' → ')}.`,
    `Дан корень двоичного дерева. Нужно на месте превратить его в список по правым ссылкам: все левые ссылки — none, а если идти от корня по right, узлы идут в прямом порядке. Наше дерево: 4 с потомками 8 и 2; у 8 потомки 1 и 6; у 2 левый потомок 5 — ответ ${ANSWER.join(' → ')}.`,
  ),
  example: T(
    'flatten a binary tree into a list along its right links, in pre-order and without extra memory.',
    'вытянуть двоичное дерево в список по правым ссылкам, в прямом порядке и без лишней памяти.',
  ),
  why: {
    en: [
      'In pre-order, a node\'s right subtree comes right after the last node of its left subtree. That node is found by going right from node.left until there is no right child.',
      'Hanging the right subtree there and moving the left subtree to the right keeps the pre-order and leaves node with no left link.',
      'node then steps right, so every node gets the same treatment, and the parts above node are already one list.',
    ],
    ru: [
      'В прямом порядке правое поддерево узла идёт сразу за последним узлом его левого поддерева. Этот узел находим, если от node.left идти вправо, пока есть правый потомок.',
      'Если повесить туда правое поддерево, а левое перенести направо, прямой порядок сохраняется, а у node не остаётся левой ссылки.',
      'Потом node шагает вправо, и так обрабатываем каждый узел; всё выше node уже стало одним списком.',
    ],
  },
  complexity: T(
    'Time O(n): node visits each node once, and last walks each right link at most once more. Memory O(1): two pointers, no stack, no recursion.',
    'Время O(n): node проходит каждый узел один раз, а last проходит каждую правую ссылку не больше одного раза. Память O(1): два указателя, без стека и рекурсии.',
  ),
  code: [
    'function flatten(root):',
    '    node = root',
    '    while node is not none:',
    '        if node.left is not none:',
    '            last = node.left',
    '            while last.right is not none:',
    '                last = last.right',
    '            last.right = node.right',
    '            node.right = node.left',
    '            node.left = none',
    '        node = node.right',
    '    return',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('node, and the link just changed', 'node и ссылка, которую только что поменяли')],
    ['alt', T('last: the last node of the left subtree', 'last: последний узел левого поддерева')],
    ['done', T('already in the list', 'уже в списке')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1)?.view;
    if (!last) return { ok: false, msg: 'no steps' };
    const got = chain(last.kids).map((i) => TREE.vals[i]);
    if (last.kids.some((k) => k.left !== null)) return { ok: false, msg: 'a left link is left' };
    return show(got) === show(ANSWER) ? { ok: true } : { ok: false, msg: `list ${show(got)}, brute force ${show(ANSWER)}` };
  },
};

export default walkthrough;
