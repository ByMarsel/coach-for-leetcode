// 173. Binary Search Tree Iterator, on our own tree and calls: the in-order walk with a stack, cut into pieces.
// The stack holds the path of nodes still waiting; next() pops one and pushes the left side of its right subtree.
// The key step: next() returns 5 and pushes 9, which goes on top of 12, so 9 comes out before 12.
import { T, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Side, Tree } from './tree-drawing.ts';

//        12
//       /  \
//      5    17
//       \   /
//        9 14
const TREE: Tree = {
  vals: [12, 5, 17, 9, 14],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: 3 },
    { left: 4, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
type Call = 'next' | 'hasNext';
const CALLS: Call[] = ['next', 'next', 'next', 'hasNext', 'next', 'next', 'hasNext'];
const CALLS_TEXT = ['BSTIterator(root)', ...CALLS.map((c) => `${c}()`)].join(', ');

// What the calls must return, from a plain sorted list of the values.
const brute = (): string[] => {
  const sorted = [...TREE.vals].sort((a, b) => a - b);
  let at = 0;
  return CALLS.map((c) => (c === 'next' ? String(sorted[at++]) : String(at < sorted.length)));
};
const ANSWER = brute();

type View = {
  node: number | null;
  nodeNil: Nil | null;
  // The node next() popped and is about to return.
  popped: number | null;
  stack: number[];
  given: number[];
  seenNil: Nil[];
  // The value the step returns, shown beside the node it came from.
  returned: string[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const given: number[] = [];
  const seenNil: Nil[] = [];
  const returned: string[] = [];
  let node: number | null = null;
  let nodeNil: Nil | null = null;
  let popped: number | null = null;
  let started = false;
  let noNode = false;
  const vals = (ids: number[]): string => show(ids.map((i) => TREE.vals[i]));
  const v = (i: number | null): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      // hasNext() has no node of its own, and next() has none until it pops one.
      vars: [['node', started && !noNode ? (nodeNil ? 'none' : v(node)) : '–'], ['stack', vals(stack)]],
      cap: T(en, ru),
      view: { node, nodeNil, popped, stack: [...stack], given: [...given], seenNil: [...seenNil], returned: [...returned] },
    });
  };

  // pushLeft(start): start is a node, or the empty child it was given.
  const pushLeft = (start: number | null, from: number, side: Side, why: () => [string, string]): void => {
    node = start;
    nodeNil = start === null ? nilOf(from, side) : null;
    for (;;) {
      if (node === null) {
        const [en, ru] = why();
        push(11, `node is none: ${en}`, `node — none: ${ru}`);
        if (nodeNil) seenNil.push(nodeNil);
        nodeNil = null;
        return;
      }
      const n: number = node;
      push(11, `node is ${v(n)}, not none`, `node — ${v(n)}, не none`);
      stack.push(n);
      push(12, `Push ${v(n)}: stack = ${vals(stack)}`, `Кладём ${v(n)} в стек: stack = ${vals(stack)}`);
      const to = TREE.kids[n]?.left ?? null;
      node = to;
      nodeNil = to === null ? nilOf(n, 'left') : null;
      push(
        13,
        to === null ? `node = ${v(n)}.left, none: ${v(n)} is the smallest of what it leads to` : `node = ${v(n)}.left, ${v(to)}`,
        to === null ? `node = ${v(n)}.left, none: ${v(n)} — наименьший в своём поддереве` : `node = ${v(n)}.left, ${v(to)}`,
      );
    }
  };

  push(1, `BSTIterator(root), root = ${v(0)}`, `BSTIterator(root), root = ${v(0)}`);
  push(2, 'stack = []', 'stack = []');
  started = true;
  push(3, `pushLeft(${v(0)}): go down the left side, the smallest value ends up on top`, `pushLeft(${v(0)}): спускаемся по левой стороне, наименьшее значение окажется наверху`);
  pushLeft(0, 0, 'left', () => ['the stack has the path to the smallest value, it is on top', 'в стеке путь до наименьшего значения, оно наверху']);
  for (const c of CALLS) {
    if (c === 'hasNext') {
      const has = stack.length > 0;
      node = null;
      noNode = true;
      push(8, 'hasNext()', 'hasNext()');
      returned.push(String(has));
      push(
        9,
        has ? `The stack is ${vals(stack)}, not empty: return true` : 'The stack is empty: return false, every value has been given',
        has ? `Стек ${vals(stack)}, не пуст: возвращаем true` : 'Стек пуст: возвращаем false, все значения выданы',
      );
      noNode = false;
      continue;
    }
    noNode = true;
    node = null;
    push(4, 'next()', 'next()');
    noNode = false;
    const n = stack.pop() as number;
    node = n;
    popped = n;
    push(5, `Pop ${v(n)}, the smallest value not given yet`, `Достаём ${v(n)}, наименьшее из ещё не выданных`);
    const right = TREE.kids[n]?.right ?? null;
    push(
      6,
      right === null
        ? `pushLeft(${v(n)}.right): ${v(n)} has no right subtree, nothing to add`
        : `pushLeft(${v(right)}): the values right after ${v(n)} are in its right subtree`,
      right === null
        ? `pushLeft(${v(n)}.right): у ${v(n)} нет правого поддерева, добавлять нечего`
        : `pushLeft(${v(right)}): значения сразу после ${v(n)} — в его правом поддереве`,
    );
    const below = stack.at(-1);
    pushLeft(right, n, 'right', (): [string, string] => {
      const top = v(stack.at(-1) ?? null);
      if (right === null) return ['nothing pushed', 'ничего не положили'];
      if (below === undefined) return [`${top}, on top, is the next value`, `наверху ${top} — следующее значение`];
      return [`${top} went on top of ${v(below)}, so it comes out before ${v(below)}`, `${top} лёг поверх ${v(below)}, поэтому выйдет раньше ${v(below)}`];
    });
    node = n;
    given.push(n);
    popped = null;
    returned.push(v(n));
    push(7, `Return ${v(n)}`, `Возвращаем ${v(n)}`);
  }
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawVisit(TREE, L, {
    cur: view.node,
    curNil: view.nodeNil,
    waiting: view.stack,
    done: view.given,
    seenNil: view.seenNil,
    alt: view.popped === null || view.popped === view.node ? [] : [view.popped],
    badge: (i) => {
      const k = view.given.indexOf(i);
      return k < 0 ? null : `#${k + 1}`;
    },
  });
  s += row(
    'next()',
    view.given.map((i): [number, CellState] => [TREE.vals[i] as number, 'done']),
    L.bottom + 8,
    { sub: lang === 'ru' ? 'вернул' : 'returned', x0: 124 },
  );
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124 },
  );
  return svg(L.bottom + 84, s, CALLS_TEXT);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-search-tree-iterator',
  pattern: 'tree-traversal',
  titleRu: 'Итератор по двоичному дереву поиска',
  hook: T('next() pops the stack and pushes the left spine of the right child: O(1) on average, O(h) memory.', 'next() снимает узел со стека и кладёт левую ветку его правого сына — в среднем O(1), память O(h).'),
  retold: T(
    `Design an iterator over a binary search tree. It is built from the root; next() returns the next value in increasing order, and hasNext() says whether any value is left. Both should take O(1) time on average and O(h) memory, where h is the height of the tree. Our tree: 12 with children 5 and 17; 5 has a right child, 9; 17 has a left child, 14. Our calls: ${CALLS_TEXT} — they return ${ANSWER.join(', ')}.`,
    `Нужно сделать итератор по двоичному дереву поиска. Он создаётся по корню; next() возвращает следующее значение по возрастанию, а hasNext() говорит, остались ли ещё значения. Обе операции — в среднем за O(1) по времени и O(h) по памяти, где h — высота дерева. Наше дерево: 12 с потомками 5 и 17; у 5 правый потомок 9; у 17 левый потомок 14. Наши вызовы: ${CALLS_TEXT} — они вернут ${ANSWER.join(', ')}.`,
  ),
  example: T(
    `${CALLS_TEXT} on a binary search tree: in-order with a stack, one value per call.`,
    `${CALLS_TEXT} на двоичном дереве поиска: симметричный обход со стеком, по одному значению за вызов.`,
  ),
  why: {
    en: [
      'The stack holds exactly the nodes in-order still owes: each one waits below the nodes of its left subtree, so the top is always the smallest value not given yet.',
      'After next() pops a node, the values right after it are in its right subtree, smallest first down its left side; pushLeft puts them on top, above the node\'s ancestors that come later.',
      'Every node is pushed and popped once over all calls, so next() is O(1) on average even when one call pushes a whole path.',
    ],
    ru: [
      'В стеке лежат ровно те узлы, которые симметричный обход ещё должен выдать: каждый ждёт под узлами своего левого поддерева, поэтому наверху всегда наименьшее из ещё не выданных.',
      'Когда next() достал узел, следующие значения — в его правом поддереве, наименьшие по его левой стороне; pushLeft кладёт их наверх, поверх предков узла, которые идут позже.',
      'За все вызовы каждый узел кладём в стек и достаём один раз, поэтому next() в среднем O(1), даже если один вызов кладёт целый путь.',
    ],
  },
  complexity: T(
    'Time O(1) on average per call: n pushes and n pops spread over n calls of next(); hasNext() is O(1). Memory O(h): the stack holds at most one path from the root.',
    'Время в среднем O(1) на вызов: n добавлений и n извлечений делятся на n вызовов next(); hasNext() — O(1). Память O(h): в стеке не больше одного пути от корня.',
  ),
  code: [
    'class BSTIterator:',
    '    function init(root):',
    '        stack = []',
    '        pushLeft(root)',
    '    function next():',
    '        node = stack.pop()',
    '        pushLeft(node.right)',
    '        return node.val',
    '    function hasNext():',
    '        return stack is not empty',
    '    function pushLeft(node):',
    '        while node is not none:',
    '            stack.push(node)',
    '            node = node.left',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('node', 'node')],
    ['alt', T('popped, next() returns it', 'снят со стека, next() вернёт его')],
    ['done', T('given by next(), #n is its turn', 'выдан next(), #n — его очередь')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const sorted = order(TREE, 'in');
    if (sorted.join() !== [...sorted].sort((a, b) => a - b).join()) return { ok: false, msg: 'the tree is not a BST' };
    const got = last.view.returned;
    return got.join() === ANSWER.join() ? { ok: true } : { ok: false, msg: `returned ${got.join(', ')}, brute force ${ANSWER.join(', ')}` };
  },
};

export default walkthrough;
