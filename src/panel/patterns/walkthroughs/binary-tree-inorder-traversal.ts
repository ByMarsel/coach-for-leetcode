// 94. Binary Tree Inorder Traversal, on our own tree and without recursion: the card walks the tree with calls,
// here a stack of our own does the waiting. The root 6 goes on the stack first and comes off only after 7, 2 and 4.
import { T, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Tree } from './tree-drawing.ts';

//       6
//     /   \
//    2     9
//   / \     \
//  7   4     3
const TREE: Tree = {
  vals: [6, 2, 9, 7, 4, 3],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: 4 },
    { left: null, right: 5 },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
const ANSWER = order(TREE, 'in');

type View = { cur: number | null; curNil: Nil | null; stack: number[]; out: number[]; seenNil: Nil[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const out: number[] = [];
  const seenNil: Nil[] = [];
  let cur: number | null = null;
  let curNil: Nil | null = null;
  let started = false;
  const vals = (ids: number[]): string => show(ids.map((i) => TREE.vals[i]));
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [['cur', started ? valOf(TREE, cur) : '–'], ['stack', started ? vals(stack) : '–'], ['out', vals(out)]],
      cap: T(en, ru),
      view: { cur, curNil, stack: [...stack], out: [...out], seenNil: [...seenNil] },
    });
  };
  // cur steps to a child: a node, or the empty pointer it finds there.
  const step = (from: number, side: 'left' | 'right'): void => {
    const to = TREE.kids[from]?.[side] ?? null;
    if (curNil) seenNil.push(curNil);
    cur = to;
    curNil = to === null ? nilOf(from, side) : null;
  };

  push(1, 'out = []: nothing is visited yet', 'out = []: пока ничего не посетили');
  started = true;
  push(2, 'stack = []: it will hold the nodes that wait for their left subtree', 'stack = []: в нём будут ждать узлы, у которых не пройдено левое поддерево');
  cur = 0;
  push(3, `cur = root, ${valOf(TREE, cur)}`, `cur = root, ${valOf(TREE, cur)}`);
  for (;;) {
    if (cur === null && !stack.length) {
      push(4, 'cur is none and the stack is empty: every node is in out', 'cur — none, стек пуст: все узлы уже в out');
      break;
    }
    push(
      4,
      cur !== null ? `cur is ${valOf(TREE, cur)}: keep going` : `cur is none, but ${vals(stack)} still wait on the stack`,
      cur !== null ? `cur — ${valOf(TREE, cur)}: продолжаем` : `cur — none, но в стеке ещё ждут ${vals(stack)}`,
    );
    for (;;) {
      if (cur === null) {
        push(5, 'cur is none: there is nothing further left', 'cur — none: левее идти некуда');
        break;
      }
      const c: number = cur;
      push(5, `cur is ${valOf(TREE, c)}, not none: go down its left side`, `cur — ${valOf(TREE, c)}, не none: спускаемся по левой стороне`);
      stack.push(c);
      push(
        6,
        c === 0
          ? `Push ${valOf(TREE, c)}: the root waits until its whole left subtree is in out`
          : `Push ${valOf(TREE, c)}: it waits until its left subtree is done`,
        c === 0
          ? `Кладём ${valOf(TREE, c)} в стек: корень ждёт, пока в out не попадёт всё его левое поддерево`
          : `Кладём ${valOf(TREE, c)} в стек: он ждёт, пока не пройдём его левое поддерево`,
      );
      step(c, 'left');
      push(
        7,
        cur === null ? `cur = ${valOf(TREE, c)}.left, none: ${valOf(TREE, c)} has no left child` : `cur = ${valOf(TREE, c)}.left, ${valOf(TREE, cur)}`,
        cur === null ? `cur = ${valOf(TREE, c)}.left, none: у ${valOf(TREE, c)} нет левого потомка` : `cur = ${valOf(TREE, c)}.left, ${valOf(TREE, cur)}`,
      );
    }
    if (curNil) seenNil.push(curNil);
    curNil = null;
    const c = stack.pop() as number;
    cur = c;
    const before = vals(out);
    push(
      8,
      c === 0
        ? `Pop ${valOf(TREE, c)}: the root comes off only now, after ${before}, its whole left subtree`
        : out.length
          ? `Pop ${valOf(TREE, c)}: its left subtree is done`
          : `Pop ${valOf(TREE, c)}: nothing is left of it, so it is the first value`,
      c === 0
        ? `Достаём ${valOf(TREE, c)}: корень выходит из стека только теперь, после ${before} — всего его левого поддерева`
        : out.length
          ? `Достаём ${valOf(TREE, c)}: его левое поддерево пройдено`
          : `Достаём ${valOf(TREE, c)}: левее него ничего нет, это первое значение`,
    );
    out.push(c);
    push(9, `Add ${valOf(TREE, c)}: out = ${vals(out)}`, `Добавляем ${valOf(TREE, c)}: out = ${vals(out)}`);
    step(c, 'right');
    push(
      10,
      cur === null ? `cur = ${valOf(TREE, c)}.right, none: ${valOf(TREE, c)} has no right subtree` : `cur = ${valOf(TREE, c)}.right, ${valOf(TREE, cur)}: now its right subtree`,
      cur === null ? `cur = ${valOf(TREE, c)}.right, none: правого поддерева у ${valOf(TREE, c)} нет` : `cur = ${valOf(TREE, c)}.right, ${valOf(TREE, cur)}: теперь его правое поддерево`,
    );
  }
  if (curNil) seenNil.push(curNil);
  curNil = null;
  push(11, `Return out = ${vals(out)}`, `Возвращаем out = ${vals(out)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawVisit(TREE, L, {
    cur: view.cur,
    curNil: view.curNil,
    waiting: view.stack,
    done: view.out,
    seenNil: view.seenNil,
    badge: (i) => {
      const k = view.out.indexOf(i);
      return k < 0 ? null : `#${k + 1}`;
    },
  });
  s += row('out', view.out.map((i) => TREE.vals[i]), L.bottom + 8, { x0: 124, state: 'done' });
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124 },
  );
  return svg(L.bottom + 84, s, `in-order ${show(ANSWER)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-inorder-traversal',
  pattern: 'tree-traversal',
  titleRu: 'Симметричный обход двоичного дерева',
  hook: T('Our own stack replaces recursion: go left pushing nodes, pop one, then go right. O(n) time.', 'Свой стек вместо рекурсии: идём влево, кладя узлы, снимаем один и уходим вправо, — O(n).'),
  retold: T(
    `You get the root of a binary tree. Return its values in in-order: the left subtree, then the node, then the right subtree. Our tree: 6 with children 2 and 9; 2 has children 7 and 4; 9 has only a right child, 3 — the answer is ${show(ANSWER)}.`,
    `Дан корень двоичного дерева. Нужно вернуть его значения в симметричном порядке: левое поддерево, потом сам узел, потом правое поддерево. Наше дерево: 6 с потомками 2 и 9; у 2 потомки 7 и 4; у 9 только правый потомок 3 — ответ ${show(ANSWER)}.`,
  ),
  example: T(
    'the in-order of a binary tree, with a stack of our own instead of recursion. Each node has val, left and right.',
    'симметричный обход двоичного дерева со своим стеком вместо рекурсии. У каждого узла есть val, left и right.',
  ),
  why: {
    en: [
      'A node goes on the stack on the way down and comes off only when everything left of it is done: the stack waits exactly like the calls of the recursive walk.',
      'After a node is added, cur moves to its right subtree, so the order is always left subtree, node, right subtree.',
      'Every node is pushed and popped once, so the loop ends when cur is none and nothing is waiting.',
    ],
    ru: [
      'Узел попадает в стек по пути вниз и выходит из него, только когда всё левее него пройдено: стек ждёт так же, как вызовы в рекурсивном обходе.',
      'После того как узел добавлен, cur уходит в его правое поддерево, поэтому порядок всегда такой: левое поддерево, узел, правое поддерево.',
      'Каждый узел кладём в стек и достаём из него один раз, поэтому цикл кончается, когда cur — none и никто не ждёт.',
    ],
  },
  complexity: T(
    'Time O(n): every node is pushed and popped once. Memory O(h), where h is the height of the tree: the stack holds one path from the root down.',
    'Время O(n): каждый узел один раз кладём в стек и один раз достаём. Память O(h), где h — высота дерева: в стеке лежит один путь от корня вниз.',
  ),
  code: [
    'function inorderTraversal(root):',
    '    out = []',
    '    stack = []',
    '    cur = root',
    '    while cur is not none or stack is not empty:',
    '        while cur is not none:',
    '            stack.push(cur)',
    '            cur = cur.left',
    '        cur = stack.pop()',
    '        out.add(cur.val)',
    '        cur = cur.right',
    '    return out',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack, waits for its left subtree', 'в стеке, ждёт своё левое поддерево')],
    ['cur', T('cur', 'cur')],
    ['done', T('in out, #n is its place', 'в out, #n — его место')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.out.map((i) => TREE.vals[i]) ?? [];
    return last?.line === 11 && show(got) === show(ANSWER) ? { ok: true } : { ok: false, msg: `out ${show(got)}, brute force ${show(ANSWER)}` };
  },
};

export default walkthrough;
