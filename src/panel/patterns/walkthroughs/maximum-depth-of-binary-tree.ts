// 104. Maximum Depth of Binary Tree, on our own lopsided tree: the first leaf, 4, is one level below the root, but
// the deepest leaf, 6, hides under the right child. The root waits for both sides and takes max(1, 3) + 1 = 4.
import { T, callStack, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, valOf } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

//        11
//      /    \
//     4      8
//           / \
//          2   13
//         /
//        6
const TREE: Tree = {
  vals: [11, 4, 8, 2, 13, 6],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: null },
    { left: 3, right: 4 },
    { left: 5, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);

// Brute force: the number of nodes on every root-to-leaf path, the longest of them.
const paths = (i: number, above: number): number[] => {
  const k = TREE.kids[i] as Kids;
  const kids = [k.left, k.right].filter((j): j is number => j !== null);
  return kids.length ? kids.flatMap((j) => paths(j, above + 1)) : [above + 1];
};
const ANSWER = Math.max(...paths(0, 0));

type View = {
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  returned: Record<number, number>;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: { i: number; left: number | null; right: number | null }[] = [];
  const seenNil: Nil[] = [];
  const returned: Record<number, number> = {};
  let curNil: Nil | null = null;
  const calls = callStack();
  const v = (i: number): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    const top = stack.at(-1);
    f.push({
      line,
      vars: [
        ['node', curNil ? 'none' : top === undefined ? '–' : v(top.i)],
        ['left', curNil ? '–' : show(top?.left)],
        ['right', curNil ? '–' : show(top?.right)],
      ],
      cap: T(en, ru),
      view: { stack: stack.map((c) => c.i), curNil, seenNil: [...seenNil], returned: { ...returned } },
      calls: calls.snapshot(),
    });
  };

  const call = (i: number | null, from: number, side: Side): number => {
    if (i === null) {
      curNil = nilOf(from, side);
      const c = calls.enter('maxDepth', 'none');
      // The call starts on its check, like every call (MAR-267), then returns.
      push(1, `node is none: below ${v(from)} there are no levels`, `node — none: под ${v(from)} уровней нет`);
      c.ret = '0';
      push(2, 'Return 0', 'Возвращаем 0');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return 0;
    }
    const me = { i, left: null as number | null, right: null as number | null };
    stack.push(me);
    const record = calls.enter('maxDepth', v(i));
    push(1, `${v(i)} is a node, not none`, `${v(i)} — узел, а не none`);
    const k = TREE.kids[i] as Kids;
    const leaf = k.left === null && k.right === null;
    for (const side of ['left', 'right'] as const) {
      const line = side === 'left' ? 3 : 4;
      const j = k[side];
      if (side === 'left')
        push(
          line,
          j === null ? `${v(i)} has no left child: maxDepth(none)` : `Ask the left subtree: maxDepth(${v(j)})`,
          j === null ? `У ${v(i)} нет левого потомка: maxDepth(none)` : `Спрашиваем левое поддерево: maxDepth(${v(j)})`,
        );
      else
        push(
          line,
          j === null ? `${v(i)} has no right child: maxDepth(none)` : `Now the right subtree: maxDepth(${v(j)})`,
          j === null ? `У ${v(i)} нет правого потомка: maxDepth(none)` : `Теперь правое поддерево: maxDepth(${v(j)})`,
        );
      const d = call(j, i, side);
      me[side] = d;
      calls.back(`${side} = ${d}`);
      if (i === 0 && side === 'left')
        push(
          line,
          `Back in maxDepth(${v(i)}): left = ${d}. The leaf 4 is the first one the walk reached, but that does not make it the deepest: the right side is still unknown`,
          `Снова в maxDepth(${v(i)}): left = ${d}. Лист 4 — первый, до которого дошёл обход, но это не значит, что он самый глубокий: правая сторона ещё неизвестна`,
        );
      else
        push(line, `Back in maxDepth(${v(i)}): ${side} = ${d}`, `Снова в maxDepth(${v(i)}): ${side} = ${d}`);
    }
    const d = 1 + Math.max(me.left ?? 0, me.right ?? 0);
    returned[i] = d;
    record.ret = String(d);
    if (i === 0)
      push(
        5,
        `Return 1 + max(${me.left}, ${me.right}) = ${d}: the right side is two levels deeper than the left one, and it decides. The tree is ${d} levels deep: 11 → 8 → 2 → 6`,
        `Возвращаем 1 + max(${me.left}, ${me.right}) = ${d}: правая сторона на два уровня глубже левой, и решает она. В дереве ${d} уровня: 11 → 8 → 2 → 6`,
      );
    else if (leaf)
      push(
        5,
        `Return 1 + max(0, 0) = 1: a leaf is one level on its own`,
        `Возвращаем 1 + max(0, 0) = 1: лист — это один уровень`,
      );
    else
      push(
        5,
        `Return 1 + max(${me.left}, ${me.right}) = ${d}: ${v(i)} itself plus its deeper side`,
        `Возвращаем 1 + max(${me.left}, ${me.right}) = ${d}: сам ${v(i)} плюс его более глубокая сторона`,
      );
    stack.pop();
    calls.leave();
    return d;
  };

  call(0, 0, 'left');
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const done = Object.keys(view.returned).map(Number);
  let s = drawVisit(TREE, L, {
    cur: top,
    curNil: view.curNil,
    waiting: view.stack,
    done,
    seenNil: view.seenNil,
    badge: (i) => (view.returned[i] === undefined ? null : `↑${view.returned[i]}`),
  });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => TREE.vals[i] as number), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    L.bottom + 8,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 116, w: 40 },
  );
  return svg(L.bottom + 46, s, 'max depth 4');
}

const walkthrough: Walkthrough<View> = {
  slug: 'maximum-depth-of-binary-tree',
  pattern: 'dfs',
  titleRu: 'Максимальная глубина бинарного дерева',
  hook: T('A node is one level plus the deeper of its two subtrees, found by recursion in O(n).', 'Глубина узла — единица плюс глубина более глубокого поддерева, рекурсией за O(n).'),
  retold: T(
    `You get the root of a binary tree. Find its depth: how many nodes lie on the longest path from the root down to a leaf. Our tree: 11 with children 4 and 8; 8 has children 2 and 13; 2 has a left child 6 — the answer is ${ANSWER}: the path 11 → 8 → 2 → 6.`,
    `Дан корень двоичного дерева. Нужно найти его глубину: сколько узлов на самом длинном пути от корня вниз до листа. Наше дерево: 11 с потомками 4 и 8; у 8 потомки 2 и 13; у 2 левый потомок 6 — ответ ${ANSWER}: путь 11 → 8 → 2 → 6.`,
  ),
  example: T(
    'find the depth of a lopsided binary tree: the first leaf is shallow, the deepest one is far to the right.',
    'найти глубину кривого двоичного дерева: первый лист неглубоко, а самый глубокий — далеко справа.',
  ),
  why: {
    en: [
      'The depth of a tree is its root plus the depth of its deeper subtree, and each subtree is a smaller tree of the same kind, so one call per node answers it.',
      'A node returns only after both of its sides have answered, so the first leaf found, 4, never decides alone: the root compares 1 with 3.',
      'An empty child returns 0, which makes a leaf 1 + max(0, 0) = 1 with no special case.',
    ],
    ru: [
      'Глубина дерева — это корень плюс глубина его более глубокого поддерева, а каждое поддерево — такое же дерево поменьше, поэтому хватает одного вызова на узел.',
      'Узел отвечает только после того, как ответили обе его стороны, поэтому первый найденный лист, 4, ничего не решает в одиночку: корень сравнивает 1 и 3.',
      'Пустой потомок возвращает 0, и лист получает 1 + max(0, 0) = 1 без отдельной проверки.',
    ],
  },
  complexity: T(
    'Time O(n): one call per node, plus one per empty child. Memory O(h), where h is the height of the tree: the call stack holds one path from the root.',
    'Время O(n): по одному вызову на узел и на каждого пустого потомка. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь от корня.',
  ),
  code: [
    'function maxDepth(node):',
    '    if node is none:',
    '        return 0',
    '    left = maxDepth(node.left)',
    '    right = maxDepth(node.right)',
    '    return 1 + max(left, right)',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['done', T('returned, ↑ its depth', 'вернул, ↑ его глубина')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  // Without recursion, a stack of our own (MAR-286): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/maximum-depth-of-binary-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 5 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
