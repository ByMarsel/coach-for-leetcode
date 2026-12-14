// 145. Binary Tree Postorder Traversal, on our own tree and with one stack instead of recursion. A node on top of the
// stack is added only when its right subtree is done; last tells that apart from not started. Back at 9 from 5,
// 9.right is last, so 9 goes to out instead of going right again; the root 4 is the same, back from 2.
import { T, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Tree } from './tree-drawing.ts';

//       4
//     /   \
//    9     2
//     \   /
//      5 8
const TREE: Tree = {
  vals: [4, 9, 2, 5, 8],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: 3 },
    { left: 4, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
const ANSWER = order(TREE, 'post');

type View = {
  cur: number | null;
  curNil: Nil | null;
  node: number | null;
  last: number | null;
  stack: number[];
  out: number[];
  seenNil: Nil[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const out: number[] = [];
  const seenNil: Nil[] = [];
  let cur: number | null = null;
  let curNil: Nil | null = null;
  let node: number | null = null;
  let last: number | null = null;
  // node keeps the last node it looked at; the drawing marks it only while it is still on top of the stack.
  let onTop = false;
  let set = 0;
  const vals = (ids: number[]): string => show(ids.map((i) => TREE.vals[i]));
  const v = (i: number | null): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['cur', set > 2 ? v(cur) : '–'],
        ['node', node === null ? '–' : v(node)],
        ['last', set > 3 ? v(last) : '–'],
        ['stack', set > 1 ? vals(stack) : '–'],
        ['out', vals(out)],
      ],
      cap: T(en, ru),
      view: { cur, curNil, node: onTop ? node : null, last, stack: [...stack], out: [...out], seenNil: [...seenNil] },
    });
  };
  const seeNil = (): void => {
    if (curNil) seenNil.push(curNil);
    curNil = null;
  };

  set = 1;
  push(1, 'out = []: nothing is visited yet', 'out = []: пока ничего не посетили');
  set = 2;
  push(2, 'stack = []: it will hold the path from the root to where we are', 'stack = []: в нём будет путь от корня до места, где мы сейчас');
  set = 3;
  cur = 0;
  push(3, `cur = root, ${v(cur)}`, `cur = root, ${v(cur)}`);
  set = 4;
  push(4, 'last = none: no node has gone to out yet', 'last = none: в out ещё никто не попал');
  for (;;) {
    if (cur === null && !stack.length) {
      push(5, 'cur is none and the stack is empty: every node is in out', 'cur — none, стек пуст: все узлы уже в out');
      break;
    }
    push(
      5,
      cur !== null ? `cur is ${v(cur)}: keep going` : `cur is none, but ${vals(stack)} still wait on the stack`,
      cur !== null ? `cur — ${v(cur)}: продолжаем` : `cur — none, но в стеке ещё ждут ${vals(stack)}`,
    );
    if (cur !== null) {
      const c: number = cur;
      push(6, `cur is ${v(c)}, not none: go down`, `cur — ${v(c)}, не none: спускаемся`);
      stack.push(c);
      push(7, `Push ${v(c)}: it goes to out only after both of its subtrees`, `Кладём ${v(c)} в стек: в out он попадёт только после обоих своих поддеревьев`);
      const to: number | null = TREE.kids[c]?.left ?? null;
      cur = to;
      curNil = to === null ? nilOf(c, 'left') : null;
      push(
        8,
        to === null ? `cur = ${v(c)}.left, none: ${v(c)} has no left child` : `cur = ${v(c)}.left, ${v(to)}`,
        to === null ? `cur = ${v(c)}.left, none: у ${v(c)} нет левого потомка` : `cur = ${v(c)}.left, ${v(to)}`,
      );
      continue;
    }
    push(6, 'cur is none: look at the node on top of the stack', 'cur — none: смотрим на узел на вершине стека');
    seeNil();
    const n = stack.at(-1) as number;
    node = n;
    onTop = true;
    push(10, `node = ${v(n)}, on top of the stack; it stays there for now`, `node = ${v(n)}, вершина стека; пока он остаётся в стеке`);
    const right = TREE.kids[n]?.right ?? null;
    if (right !== null && right !== last) {
      push(
        11,
        `${v(n)}.right is ${v(right)}, and last is ${v(last)}: the right subtree is not done yet`,
        `${v(n)}.right — ${v(right)}, а last — ${v(last)}: правое поддерево ещё не пройдено`,
      );
      cur = right;
      onTop = false;
      push(12, `cur = ${v(n)}.right, ${v(right)}: ${v(n)} waits while its right subtree goes`, `cur = ${v(n)}.right, ${v(right)}: ${v(n)} ждёт, пока пройдём его правое поддерево`);
      continue;
    }
    if (right === null) {
      curNil = nilOf(n, 'right');
      push(11, `${v(n)} has no right child: both of its sides are done`, `У ${v(n)} нет правого потомка: обе его стороны пройдены`);
      seeNil();
    } else
      push(
        11,
        `${v(n)}.right is ${v(right)}, and last is ${v(last)} too: we are back from the right subtree, not about to start it`,
        `${v(n)}.right — ${v(right)}, и last — тоже ${v(last)}: мы вернулись из правого поддерева, а не собираемся в него`,
      );
    out.push(n);
    push(14, `Add ${v(n)}: out = ${vals(out)}`, `Добавляем ${v(n)}: out = ${vals(out)}`);
    last = stack.pop() as number;
    onTop = false;
    push(
      15,
      `last = ${v(last)}, off the stack: when its parent is on top again, it will know this side is done`,
      `last = ${v(last)}, снимаем со стека: когда наверху снова окажется его родитель, он поймёт, что эта сторона пройдена`,
    );
  }
  push(16, `Return out = ${vals(out)}: the root comes last`, `Возвращаем out = ${vals(out)}: корень — последним`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.node;
  let s = drawVisit(TREE, L, {
    cur: view.cur ?? top,
    curNil: view.curNil,
    waiting: view.stack,
    done: view.out,
    seenNil: view.seenNil,
    badge: (i) => {
      const k = view.out.indexOf(i);
      const tag = i === view.last ? 'last' : '';
      return k < 0 ? tag || null : `#${k + 1}${tag ? ` ${tag}` : ''}`;
    },
  });
  s += row('out', view.out.map((i) => TREE.vals[i]), L.bottom + 8, { x0: 124, state: 'done' });
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i, k): [number, CellState] => [TREE.vals[i] as number, k === view.stack.length - 1 && i === top ? 'cur' : 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124 },
  );
  return svg(L.bottom + 84, s, `post-order ${show(ANSWER)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-postorder-traversal',
  pattern: 'tree-traversal',
  titleRu: 'Обратный обход двоичного дерева',
  hook: T('One stack and a last pointer tell a return from the right subtree from a first visit: O(n) time.', 'Один стек и указатель last отличают возврат из правого поддерева от первого захода — O(n).'),
  retold: T(
    `You get the root of a binary tree. Return its values in post-order: the left subtree, then the right subtree, then the node itself. Our tree: 4 with children 9 and 2; 9 has only a right child, 5; 2 has only a left child, 8 — the answer is ${show(ANSWER)}.`,
    `Дан корень двоичного дерева. Нужно вернуть его значения в обратном порядке: левое поддерево, потом правое, потом сам узел. Наше дерево: 4 с потомками 9 и 2; у 9 только правый потомок 5; у 2 только левый потомок 8 — ответ ${show(ANSWER)}.`,
  ),
  example: T(
    'the post-order of a binary tree, with one stack of our own instead of recursion. Each node has val, left and right.',
    'обратный обход двоичного дерева с одним своим стеком вместо рекурсии. У каждого узла есть val, left и right.',
  ),
  why: {
    en: [
      'The stack holds the path from the root down to cur, like the calls of the recursive walk. A node leaves it only once both of its subtrees are in out.',
      'A node reaches the top of the stack twice when it has a right child: before its right subtree and after it. last is the node that went to out just before, so node.right is last means we are coming back.',
      'Without last, the second time would go right again and loop forever.',
    ],
    ru: [
      'В стеке лежит путь от корня до cur, как вызовы в рекурсивном обходе. Узел уходит из него, только когда оба его поддерева уже в out.',
      'Узел с правым потомком оказывается на вершине стека дважды: до своего правого поддерева и после него. last — узел, который только что попал в out, поэтому если node.right — это last, мы возвращаемся.',
      'Без last во второй раз мы снова ушли бы вправо и зациклились.',
    ],
  },
  complexity: T(
    'Time O(n): every node is pushed and popped once, and seen on top at most twice. Memory O(h), where h is the height of the tree: the stack holds one path from the root down.',
    'Время O(n): каждый узел один раз кладём в стек и один раз снимаем, а на вершине видим не больше двух раз. Память O(h), где h — высота дерева: в стеке лежит один путь от корня вниз.',
  ),
  code: [
    'function postorderTraversal(root):',
    '    out = []',
    '    stack = []',
    '    cur = root',
    '    last = none',
    '    while cur is not none or stack is not empty:',
    '        if cur is not none:',
    '            stack.push(cur)',
    '            cur = cur.left',
    '        else:',
    '            node = stack.top()',
    '            if node.right is not none and node.right is not last:',
    '                cur = node.right',
    '            else:',
    '                out.add(node.val)',
    '                last = stack.pop()',
    '    return out',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('cur, or node on top of the stack', 'cur или node на вершине стека')],
    ['done', T('in out, #n is its place', 'в out, #n — его место')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.out.map((i) => TREE.vals[i]) ?? [];
    return last?.line === 16 && show(got) === show(ANSWER) ? { ok: true } : { ok: false, msg: `out ${show(got)}, brute force ${show(ANSWER)}` };
  },
};

export default walkthrough;
