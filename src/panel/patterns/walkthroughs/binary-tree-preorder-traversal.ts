// 144. Binary Tree Preorder Traversal, on our own tree and with a stack instead of recursion. A node is added as
// soon as it comes off the stack; its right child goes on before the left one, so the left one comes off first.
import { T, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Side, Tree } from './tree-drawing.ts';

//        5
//      /   \
//     8     1
//    /     / \
//   3     6   2
const TREE: Tree = {
  vals: [5, 8, 1, 3, 6, 2],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: null },
    { left: 4, right: 5 },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
const ANSWER = order(TREE, 'pre');

type View = { node: number | null; checking: Nil | null; stack: number[]; out: number[]; seenNil: Nil[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const out: number[] = [];
  const seenNil: Nil[] = [];
  let node: number | null = null;
  let checking: Nil | null = null;
  let started = false;
  // Once the stack runs out, node still holds the last node popped, but the drawing has nothing current.
  let end = false;
  const vals = (ids: number[]): string => show(ids.map((i) => TREE.vals[i]));
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [['node', node === null ? '–' : valOf(TREE, node)], ['stack', started ? vals(stack) : '–'], ['out', vals(out)]],
      cap: T(en, ru),
      view: { node: end ? null : node, checking, stack: [...stack], out: [...out], seenNil: [...seenNil] },
    });
  };

  push(1, 'out = []: nothing is visited yet', 'out = []: пока ничего не посетили');
  push(2, `root is ${valOf(TREE, 0)}, not none: the tree is not empty`, `root — ${valOf(TREE, 0)}, не none: дерево не пустое`);
  started = true;
  stack.push(0);
  push(4, `stack = [${valOf(TREE, 0)}]: the root goes first`, `stack = [${valOf(TREE, 0)}]: первым идёт корень`);
  for (;;) {
    if (!stack.length) {
      end = true;
      push(5, 'The stack is empty: every node is in out', 'Стек пуст: все узлы уже в out');
      break;
    }
    push(5, `The stack is not empty: ${vals(stack)}`, `Стек не пуст: ${vals(stack)}`);
    const c = stack.pop() as number;
    node = c;
    const waits = stack.length ? vals(stack) : '';
    push(
      6,
      c === 2
        ? `Pop ${valOf(TREE, c)}: it went on the stack before 8, under it, and waited while the whole left subtree of the root went out`
        : `Pop ${valOf(TREE, c)}${waits ? `; ${waits} still wait` : ''}`,
      c === 2
        ? `Достаём ${valOf(TREE, c)}: он лёг в стек раньше 8, под него, и ждал, пока выйдет всё левое поддерево корня`
        : `Достаём ${valOf(TREE, c)}${waits ? `; ещё ждут ${waits}` : ''}`,
    );
    out.push(c);
    push(7, `Add ${valOf(TREE, c)} before anything under it: out = ${vals(out)}`, `Добавляем ${valOf(TREE, c)} раньше всего, что под ним: out = ${vals(out)}`);
    const sides: [Side, number, number][] = [
      ['right', 8, 9],
      ['left', 10, 11],
    ];
    for (const [side, check, put] of sides) {
      const child = TREE.kids[c]?.[side] ?? null;
      const word = side === 'right' ? ['right', 'правого'] : ['left', 'левого'];
      if (child === null) {
        checking = nilOf(c, side);
        push(check, `${valOf(TREE, c)} has no ${word[0]} child: nothing to push`, `У ${valOf(TREE, c)} нет ${word[1]} потомка: класть нечего`);
        seenNil.push(checking);
        checking = null;
        continue;
      }
      push(check, `${valOf(TREE, c)}.${side} is ${valOf(TREE, child)}`, `${valOf(TREE, c)}.${side} — ${valOf(TREE, child)}`);
      stack.push(child);
      push(
        put,
        side === 'right'
          ? `Push ${valOf(TREE, child)} first: the right child goes under, so it comes off after the whole left subtree`
          : `Push ${valOf(TREE, child)} last: it is on top, so the left subtree comes next`,
        side === 'right'
          ? `Сначала кладём ${valOf(TREE, child)}: правый потомок ложится ниже и выйдет после всего левого поддерева`
          : `Кладём ${valOf(TREE, child)} последним: он сверху, значит, следующим идёт левое поддерево`,
      );
    }
  }
  push(12, `Return out = ${vals(out)}`, `Возвращаем out = ${vals(out)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawVisit(TREE, L, {
    cur: view.node,
    curNil: view.checking,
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
  return svg(L.bottom + 84, s, `pre-order ${show(ANSWER)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-preorder-traversal',
  pattern: 'tree-traversal',
  titleRu: 'Прямой обход двоичного дерева',
  hook: T('Pop a node, record it, push right then left so the left subtree comes out first: O(n).', 'Снимаем узел, записываем, кладём правого сына, потом левого, чтобы левый шёл первым, — O(n).'),
  retold: T(
    `You get the root of a binary tree. Return its values in pre-order: the node first, then its left subtree, then its right subtree. Our tree: 5 with children 8 and 1; 8 has only a left child, 3; 1 has children 6 and 2 — the answer is ${show(ANSWER)}.`,
    `Дан корень двоичного дерева. Нужно вернуть его значения в прямом порядке: сначала узел, потом его левое поддерево, потом правое. Наше дерево: 5 с потомками 8 и 1; у 8 только левый потомок 3; у 1 потомки 6 и 2 — ответ ${show(ANSWER)}.`,
  ),
  example: T(
    'the pre-order of a binary tree, with a stack of our own instead of recursion. Each node has val, left and right.',
    'прямой обход двоичного дерева со своим стеком вместо рекурсии. У каждого узла есть val, left и right.',
  ),
  why: {
    en: [
      'A node is added the moment it comes off the stack, before any node under it has even been popped.',
      'The stack gives back the last thing put on it, so pushing right before left makes the whole left subtree come out before the right child.',
      'Every node is pushed once, the root at the start and the rest by their parent, and popped once, so the loop ends after n pops.',
    ],
    ru: [
      'Узел добавляем в тот момент, когда достаём его из стека, раньше, чем достанем любой узел под ним.',
      'Стек отдаёт то, что положили последним, поэтому если класть правого раньше левого, всё левое поддерево выйдет раньше правого потомка.',
      'Каждый узел кладём в стек один раз — корень в начале, остальных кладёт их родитель — и один раз достаём, поэтому цикл кончается после n извлечений.',
    ],
  },
  complexity: T(
    'Time O(n): every node is pushed and popped once. Memory O(h), where h is the height of the tree: the stack holds the right children waiting along one path.',
    'Время O(n): каждый узел один раз кладём в стек и один раз достаём. Память O(h), где h — высота дерева: в стеке ждут правые потомки вдоль одного пути.',
  ),
  code: [
    'function preorderTraversal(root):',
    '    out = []',
    '    if root is none:',
    '        return out',
    '    stack = [root]',
    '    while stack is not empty:',
    '        node = stack.pop()',
    '        out.add(node.val)',
    '        if node.right is not none:',
    '            stack.push(node.right)',
    '        if node.left is not none:',
    '            stack.push(node.left)',
    '    return out',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('node', 'node')],
    ['done', T('in out, #n is its place', 'в out, #n — его место')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.out.map((i) => TREE.vals[i]) ?? [];
    return last?.line === 12 && show(got) === show(ANSWER) ? { ok: true } : { ok: false, msg: `out ${show(got)}, brute force ${show(ANSWER)}` };
  },
};

export default walkthrough;
