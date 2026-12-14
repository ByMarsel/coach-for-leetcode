// 98. Validate Binary Search Tree, on our own tree: every parent and child pair looks right, yet 6 sits in the right
// subtree of 10. In-order catches it the moment 6 comes right after 10, and false travels back up without visiting 20.
import { T, callStack, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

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
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  done: number[];
  comparing: number | null;
  returned: Record<number, boolean>;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const done: number[] = [];
  const seenNil: Nil[] = [];
  const returned: Record<number, boolean> = {};
  let curNil: Nil | null = null;
  let comparing: number | null = null;
  let prev: number | null = null;
  let started = false;
  const calls = callStack();
  const v = (i: number): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    const top = stack.at(-1);
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['node', curNil ? 'none' : top === undefined ? '–' : v(top)],
        ['prev', started ? show(prev) : '–'],
      ],
      cap: T(en, ru),
      view: { stack: [...stack], curNil, seenNil: [...seenNil], done: [...done], comparing, returned: { ...returned } },
      calls: calls.snapshot(),
    });
  };

  // Returns what the call returns; the caller shows where it lands.
  const call = (i: number | null, from: number, side: Side): boolean => {
    if (i === null) {
      curNil = nilOf(from, side);
      const c = calls.enter('inorder', 'none');
      // The call starts on its check, like every call (MAR-267), then returns.
      push(5, 'node is none: an empty tree is a valid BST', 'node — none: пустое дерево — правильное BST');
      c.ret = 'true';
      push(6, 'Return true', 'Возвращаем true');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return true;
    }
    stack.push(i);
    const me = calls.enter('inorder', v(i));
    const leave = (ok: boolean): boolean => {
      returned[i] = ok;
      stack.pop();
      calls.leave();
      return ok;
    };
    push(5, `${v(i)} is a node, not none`, `${v(i)} — узел, а не none`);
    const left = TREE.kids[i]?.left ?? null;
    push(
      7,
      left === null ? `${v(i)} has no left child: inorder(none)` : `Check the left subtree first: inorder(${v(left)})`,
      left === null ? `У ${v(i)} нет левого потомка: inorder(none)` : `Сначала проверяем левое поддерево: inorder(${v(left)})`,
    );
    const okLeft = call(left, i, 'left');
    calls.back(String(okLeft));
    if (!okLeft) {
      push(
        7,
        `Back in inorder(${v(i)}): inorder(${left === null ? 'none' : v(left)}) returned false, so not inorder(…) is true`,
        `Снова в inorder(${v(i)}): inorder(${left === null ? 'none' : v(left)}) вернул false, значит, not inorder(…) — true`,
      );
      me.ret = 'false';
      push(8, `Return false: no need to look at ${v(i)} or its right subtree`, `Возвращаем false: на ${v(i)} и его правое поддерево можно не смотреть`);
      return leave(false);
    }
    push(
      7,
      left === null ? `Back in inorder(${v(i)}): true, nothing on its left` : `Back in inorder(${v(i)}): its left subtree is fine`,
      left === null ? `Снова в inorder(${v(i)}): true, слева ничего нет` : `Снова в inorder(${v(i)}): левое поддерево в порядке`,
    );
    comparing = i;
    const x = TREE.vals[i] as number;
    if (prev !== null && x <= prev) {
      push(
        9,
        `${v(i)} ≤ prev ${prev}: ${v(i)} comes right after ${prev} in order, but is smaller. Its parent 15 sees nothing wrong, 6 < 15; the trouble is 10, two levels up`,
        `${v(i)} ≤ prev ${prev}: ${v(i)} идёт по порядку сразу за ${prev}, но меньше. Родитель 15 ничего не замечает, 6 < 15; мешает 10 двумя уровнями выше`,
      );
      me.ret = 'false';
      push(10, `Return false: ${v(i)} sits in the right subtree of ${prev}, so the tree is not a BST`, `Возвращаем false: ${v(i)} лежит в правом поддереве ${prev}, значит, дерево — не BST`);
      return leave(false);
    }
    push(
      9,
      prev === null ? `prev is none: ${v(i)} is the first value in order` : `${v(i)} > prev ${prev}: still increasing`,
      prev === null ? `prev — none: ${v(i)} — первое значение по порядку` : `${v(i)} > prev ${prev}: всё ещё по возрастанию`,
    );
    comparing = null;
    prev = x;
    done.push(i);
    push(11, `prev = ${v(i)}`, `prev = ${v(i)}`);
    const right = TREE.kids[i]?.right ?? null;
    push(
      12,
      right === null ? `${v(i)} has no right child: return inorder(none)` : `Return what the right subtree says: inorder(${v(right)})`,
      right === null ? `У ${v(i)} нет правого потомка: возвращаем inorder(none)` : `Возвращаем то, что скажет правое поддерево: inorder(${v(right)})`,
    );
    const okRight = call(right, i, 'right');
    calls.back(String(okRight));
    me.ret = String(okRight);
    push(
      12,
      okRight
        ? `Back in inorder(${v(i)}): the right side returned true, so inorder(${v(i)}) returns true`
        : `Back in inorder(${v(i)}): the right subtree returned false, and inorder(${v(i)}) passes it up`,
      okRight
        ? `Снова в inorder(${v(i)}): справа пришло true, inorder(${v(i)}) возвращает true`
        : `Снова в inorder(${v(i)}): правое поддерево вернуло false, inorder(${v(i)}) передаёт его выше`,
    );
    return leave(okRight);
  };

  const root = calls.enter('isValidBST', v(0));
  push(1, 'prev = none: no value seen yet', 'prev = none: пока ни одного значения');
  started = true;
  push(2, `return inorder(${v(0)}): walk the tree in order, every value has to be larger than the one before`, `return inorder(${v(0)}): идём по порядку, каждое значение должно быть больше предыдущего`);
  const ok = call(0, 0, 'left');
  calls.back(String(ok));
  root.ret = String(ok);
  push(
    2,
    `Return ${ok}: the in-order run went 5, 10, 6 and stopped there; 20 was never visited`,
    `Возвращаем ${ok}: по порядку шли 5, 10, 6 и на этом остановились; до 20 не дошли`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const prev = view.done.at(-1);
  let s = drawVisit(TREE, L, {
    cur: top,
    curNil: view.curNil,
    waiting: view.stack,
    // A call that returned false is finished too, though its value never got in order.
    done: [...view.done, ...Object.keys(view.returned).map(Number)],
    seenNil: view.seenNil,
    alt: view.comparing !== null && prev !== undefined ? [prev] : [],
    badge: (i) => (view.returned[i] === undefined ? null : `↑${view.returned[i]}`),
  });
  const sorted: [unknown, CellState][] = view.done.map((i, k) => [
    TREE.vals[i] as number,
    view.comparing !== null && k === view.done.length - 1 ? 'alt' : 'done',
  ]);
  if (view.comparing !== null) sorted.push([TREE.vals[view.comparing] as number, 'cur']);
  s += row(lang === 'ru' ? 'по порядку' : 'in order', sorted, L.bottom + 8, { x0: 124 });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => TREE.vals[i] as number), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(L.bottom + 84, s, 'in-order 5, 10, 6');
}

const walkthrough: Walkthrough<View> = {
  slug: 'validate-binary-search-tree',
  pattern: 'tree-traversal',
  titleRu: 'Проверка двоичного дерева поиска',
  hook: T('Walk the tree in order and check that every value is larger than the previous one: O(n).', 'Обходим дерево in-order и проверяем, что каждое значение больше предыдущего, — O(n).'),
  retold: T(
    `You get the root of a binary tree. Say whether it is a binary search tree: at every node, all values in the left subtree are smaller than the node and all values in the right subtree are larger. Our tree: 10 with children 5 and 15; 15 has children 6 and 20 — the answer is ${ANSWER}: 6 is in the right subtree of 10 but smaller than 10.`,
    `Дан корень двоичного дерева. Нужно сказать, двоичное ли это дерево поиска: в каждом узле все значения левого поддерева меньше узла, а все значения правого — больше. Наше дерево: 10 с потомками 5 и 15; у 15 потомки 6 и 20 — ответ ${ANSWER}: 6 лежит в правом поддереве 10, но меньше 10.`,
  ),
  example: T(
    'check that a binary tree is a binary search tree: walk it in order and make sure every value is larger than the one before.',
    'проверить, что двоичное дерево — дерево поиска: обходим его по порядку и следим, чтобы каждое значение было больше предыдущего.',
  ),
  why: {
    en: [
      'A tree is a BST exactly when its in-order values go strictly up, so it is enough to compare each value with prev, the one right before it.',
      'Comparing a node with its children is not enough: 6 < 15 is fine for a left child, yet 6 sits right of 10. In order, 6 comes straight after 10, and that is where it fails.',
      'The first false goes straight back up through every call, so the rest of the tree is never visited.',
    ],
    ru: [
      'Дерево — BST ровно тогда, когда при симметричном обходе значения строго растут, поэтому достаточно сравнить каждое значение с prev — тем, что прямо перед ним.',
      'Сравнивать узел только с потомками мало: 6 < 15 — нормально для левого потомка, но 6 лежит справа от 10. По порядку 6 идёт сразу за 10, тут проверка и срабатывает.',
      'Первый false сразу поднимается через все вызовы, поэтому остаток дерева не посещаем.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited at most once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем не больше одного раза. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function isValidBST(root):',
    '    prev = none        // shared by every call of inorder',
    '    return inorder(root)',
    '',
    'function inorder(node):',
    '    if node is none:',
    '        return true',
    '    if not inorder(node.left):',
    '        return false',
    '    if prev is not none and node.val <= prev:',
    '        return false',
    '    prev = node.val',
    '    return inorder(node.right)',
  ],
  legend: [
    ['new', T('not visited', 'не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('prev, compared with the node', 'prev, сравниваем с узлом')],
    ['done', T('in order so far, ↑ what it returned', 'уже по порядку, ↑ что вернул')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  // An in-order walk with a stack of our own, without recursion (MAR-287): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/validate-binary-search-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 2 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
