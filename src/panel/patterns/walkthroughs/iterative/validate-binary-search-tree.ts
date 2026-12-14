// 98. Validate Binary Search Tree without recursion (MAR-287), on the same tree as the recursive walkthrough: an
// in-order walk with a stack of our own. Nodes wait on the stack for their left subtree instead of on the call stack;
// 6 comes off right after 10, is smaller, and the loop returns false with 15 still waiting and 20 never visited.
import { T, row, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from '../tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from '../tree-drawing.ts';

//        10
//      /    \
//     5      15
//           /  \
//          6    20
const TREE: Tree = {
  vals: [10, 5, 15, 6, 20],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: null },
    { left: 3, right: 4 },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);

// The definition itself, by brute force: every value in a left subtree is smaller than the node, every value in
// a right subtree larger, at every node.
const below = (i: number | null): number[] => (i === null ? [] : order(TREE, 'pre', i));
const ANSWER = TREE.vals.every((x, i) => {
  const k = TREE.kids[i] as Kids;
  return below(k.left).every((y) => y < x) && below(k.right).every((y) => y > x);
});

type View = {
  node: number | null;
  // The empty child node stepped to, drawn as the current none box.
  nodeNil: Nil | null;
  stack: number[];
  seenNil: Nil[];
  // Nodes whose value is already in order behind prev, the last of them is prev.
  done: number[];
  // The node compared with prev at this step.
  comparing: number | null;
  // What isValidBST returned, on its return step.
  ret: string | null;
};

const v = (i: number | null): string => valOf(TREE, i);
const vals = (ids: readonly number[]): string => show(ids.map((i) => TREE.vals[i]));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const done: number[] = [];
  const seenNil: Nil[] = [];
  let node: number | null = null;
  let nodeNil: Nil | null = null;
  let comparing: number | null = null;
  let prev: number | null = null;
  let ret: string | null = null;
  // Which variables the pseudocode has assigned so far.
  let set = 0;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['node', set >= 3 ? v(node) : '–'],
        ['stack', set >= 1 ? vals(stack) : '–'],
        ['prev', set >= 2 ? (prev === null ? 'none' : String(prev)) : '–'],
      ],
      cap: T(en, ru),
      view: { node, nodeNil, stack: [...stack], seenNil: [...seenNil], done: [...done], comparing, ret },
    });
  };
  // node steps to a child: a node, or the empty pointer it finds there.
  const step = (from: number, side: Side): void => {
    const to = TREE.kids[from]?.[side] ?? null;
    node = to;
    nodeNil = to === null ? nilOf(from, side) : null;
  };
  // The none box node stood on is behind it once node moves off it.
  const leaveNil = (): void => {
    if (nodeNil) seenNil.push(nodeNil);
    nodeNil = null;
  };

  set = 1;
  push(1, 'stack = []: nodes will wait here for their left subtree, as calls waited on the call stack', 'stack = []: здесь узлы будут ждать своё левое поддерево, как вызовы ждали в стеке вызовов');
  set = 2;
  push(2, 'prev = none: no value seen yet', 'prev = none: пока ни одного значения');
  set = 3;
  node = 0;
  push(3, `node = root, ${v(0)}`, `node = root, ${v(0)}`);
  for (;;) {
    if (node === null && !stack.length) {
      push(4, 'node is none and the stack is empty: every value went up', 'node — none, стек пуст: все значения шли по возрастанию');
      break;
    }
    push(
      4,
      node !== null
        ? `node is ${v(node)}: keep going`
        : `node is none, but ${stack.map(v).join(' and ')} still wait${stack.length === 1 ? 's' : ''} on the stack`,
      node !== null ? `node — ${v(node)}: продолжаем` : `node — none, но в стеке ещё ${stack.length === 1 ? 'ждёт' : 'ждут'} ${stack.map(v).join(' и ')}`,
    );
    for (;;) {
      if (node === null) {
        push(5, 'node is none: there is nothing further left', 'node — none: левее идти некуда');
        break;
      }
      const c: number = node;
      push(5, `node is ${v(c)}, not none: go down its left side`, `node — ${v(c)}, не none: спускаемся по левой стороне`);
      stack.push(c);
      push(
        6,
        c === 0
          ? `Push ${v(c)}: the root waits until its whole left subtree is checked`
          : `Push ${v(c)}: it waits until its left subtree is checked`,
        c === 0
          ? `Кладём ${v(c)} в стек: корень ждёт, пока не проверим всё его левое поддерево`
          : `Кладём ${v(c)} в стек: он ждёт, пока не проверим его левое поддерево`,
      );
      step(c, 'left');
      push(
        7,
        node === null ? `node = ${v(c)}.left, none: ${v(c)} has no left child` : `node = ${v(c)}.left, ${v(node)}`,
        node === null ? `node = ${v(c)}.left, none: у ${v(c)} нет левого потомка` : `node = ${v(c)}.left, ${v(node)}`,
      );
    }
    leaveNil();
    const c = stack.pop() as number;
    node = c;
    push(
      8,
      done.length
        ? `Pop ${v(c)}: everything left of it is checked, so it is next in order`
        : `Pop ${v(c)}: nothing is left of it, so it is the first value in order`,
      done.length
        ? `Достаём ${v(c)}: всё, что левее, проверено, значит, он следующий по порядку`
        : `Достаём ${v(c)}: левее него ничего нет, это первое значение по порядку`,
    );
    comparing = c;
    const x = TREE.vals[c] as number;
    if (prev !== null && x <= prev) {
      push(
        9,
        `${v(c)} ≤ prev ${prev}: ${v(c)} comes right after ${prev} in order, but is smaller. Its parent 15 sees nothing wrong, 6 < 15; the trouble is 10, two levels up`,
        `${v(c)} ≤ prev ${prev}: ${v(c)} идёт по порядку сразу за ${prev}, но меньше. Родитель 15 ничего не замечает, 6 < 15; мешает 10 двумя уровнями выше`,
      );
      ret = 'false';
      push(
        10,
        `Return false: ${v(c)} sits in the right subtree of ${prev}. ${stack.map(v).join(', ')} still waits on the stack, and 20 is never visited`,
        `Возвращаем false: ${v(c)} лежит в правом поддереве ${prev}. ${stack.map(v).join(', ')} так и остаётся в стеке, а до 20 не доходим`,
      );
      return f;
    }
    push(
      9,
      prev === null ? `prev is none: ${v(c)} is the first value in order` : `${v(c)} > prev ${prev}: still increasing`,
      prev === null ? `prev — none: ${v(c)} — первое значение по порядку` : `${v(c)} > prev ${prev}: всё ещё по возрастанию`,
    );
    comparing = null;
    prev = x;
    done.push(c);
    push(11, `prev = ${v(c)}`, `prev = ${v(c)}`);
    step(c, 'right');
    push(
      12,
      node === null ? `node = ${v(c)}.right, none: ${v(c)} has no right subtree` : `node = ${v(c)}.right, ${v(node)}: now its right subtree`,
      node === null ? `node = ${v(c)}.right, none: правого поддерева у ${v(c)} нет` : `node = ${v(c)}.right, ${v(node)}: теперь его правое поддерево`,
    );
  }
  leaveNil();
  ret = 'true';
  push(13, 'Return true: every value was larger than the one before', 'Возвращаем true: каждое значение было больше предыдущего');
  return f;
}

function render(view: View, lang: ContentLang): string {
  const prev = view.done.at(-1);
  let s = drawVisit(TREE, L, {
    cur: view.nodeNil ? null : view.node,
    curNil: view.nodeNil,
    waiting: view.stack,
    done: view.done,
    seenNil: view.seenNil,
    alt: view.comparing !== null && prev !== undefined ? [prev] : [],
  });
  const sorted: [unknown, CellState][] = view.done.map((i, k) => [
    TREE.vals[i] as number,
    view.comparing !== null && k === view.done.length - 1 ? 'alt' : 'done',
  ]);
  if (view.comparing !== null) sorted.push([TREE.vals[view.comparing] as number, 'cur']);
  s += row(lang === 'ru' ? 'по порядку' : 'in order', sorted, L.bottom + 8, { x0: 124 });
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(L.bottom + 84, s, 'in-order with a stack: 5, 10, 6');
}

const alt: AltRun<View> = {
  example: T(
    'check that a binary tree is a binary search tree without recursion: walk it in order with a stack of our own and make sure every value is larger than the one before.',
    'проверить, что двоичное дерево — дерево поиска, без рекурсии: обходим его по порядку со своим стеком и следим, чтобы каждое значение было больше предыдущего.',
  ),
  why: {
    en: [
      'The inner loop goes down the left side and pushes every node on the way: each one waits on the stack until its left subtree is checked, as its call waited in the recursive solution.',
      'So the nodes come off the stack in order, and prev is always the value right before the node. A tree is a BST exactly when these values go strictly up.',
      'The first value that is not larger than prev returns false at once: there are no calls to unwind, and the nodes left on the stack are simply never looked at.',
    ],
    ru: [
      'Внутренний цикл спускается по левой стороне и кладёт в стек каждый узел на пути: узел ждёт в стеке, пока не проверим его левое поддерево, как в рекурсии ждал его вызов.',
      'Поэтому узлы выходят из стека по порядку, и prev — всегда значение прямо перед узлом. Дерево — BST ровно тогда, когда эти значения строго растут.',
      'Первое значение, которое не больше prev, сразу возвращает false: сворачивать вызовы не нужно, узлы, оставшиеся в стеке, просто не смотрим.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed and popped at most once. Memory O(h), where h is the height of the tree: the stack holds one path down from the root. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел кладём в стек и достаём не больше одного раза. Память O(h), где h — высота дерева: в стеке лежит один путь от корня вниз. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function isValidBST(root):',
    '    stack = []',
    '    prev = none',
    '    node = root',
    '    while node is not none or stack is not empty:',
    '        while node is not none:     // down the left side',
    '            stack.push(node)',
    '            node = node.left',
    '        node = stack.pop()',
    '        if prev is not none and node.val <= prev:',
    '            return false',
    '        prev = node.val',
    '        node = node.right',
    '    return true',
  ],
  legend: [
    ['new', T('not visited', 'не посещён')],
    ['fr', T('on the stack, waits for its left subtree', 'в стеке, ждёт своё левое поддерево')],
    ['cur', T('node', 'node')],
    ['alt', T('prev, compared with the node', 'prev, сравниваем с узлом')],
    ['done', T('in order so far', 'уже по порядку')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    const line = ANSWER ? 13 : 10;
    return last?.line === line && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got} on line ${(last?.line ?? -1) + 1}, brute force ${ANSWER}` };
  },
};

export default alt;
