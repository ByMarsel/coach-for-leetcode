// 530. Minimum Absolute Difference in BST, on our own tree: in-order gives the values sorted, so the closest pair is
// always two neighbours in that order. The answer 4 is 24 against the root 20, two levels up, not against its parent 31.
import { T, callStack, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Side, Tree } from './tree-drawing.ts';

//         20
//       /    \
//      9      31
//     / \    /
//    4  15  24
const TREE: Tree = {
  vals: [20, 9, 31, 4, 15, 24],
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
const SORTED = order(TREE, 'in');
// Every pair, not just neighbours: the brute force the run is checked against.
const ANSWER = Math.min(...TREE.vals.flatMap((a, i) => TREE.vals.slice(i + 1).map((b) => Math.abs(a - b))));

type View = {
  // The nodes of the calls on the stack, outermost first; the top one may be an empty child.
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  // Nodes whose value is already in sorted order behind prev, the last of them is prev.
  done: number[];
  // The node compared with prev at this step.
  comparing: number | null;
  best: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const done: number[] = [];
  const seenNil: Nil[] = [];
  let curNil: Nil | null = null;
  let comparing: number | null = null;
  let prev: number | null = null;
  let best: number | null = null;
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
        ['best', best === null ? (started ? 'infinity' : '–') : String(best)],
      ],
      cap: T(en, ru),
      view: { stack: [...stack], curNil, seenNil: [...seenNil], done: [...done], comparing, best },
      calls: calls.snapshot(),
    });
  };

  const call = (i: number | null, from: number, side: Side): void => {
    if (i === null) {
      curNil = nilOf(from, side);
      calls.enter('inorder', 'none');
      // The call starts on its check, like every call (MAR-267), then returns.
      push(7, 'node is none: nothing here', 'node — none: здесь ничего нет');
      push(8, 'Return', 'Возвращаемся');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return;
    }
    stack.push(i);
    calls.enter('inorder', v(i));
    push(7, `${v(i)} is a node, not none`, `${v(i)} — узел, а не none`);
    const left = TREE.kids[i]?.left ?? null;
    push(
      9,
      left === null ? `${v(i)} has no left child: inorder(none)` : `Go left first: everything in inorder(${v(left)}) is smaller than ${v(i)}`,
      left === null ? `У ${v(i)} нет левого потомка: inorder(none)` : `Сначала влево: всё в inorder(${v(left)}) меньше ${v(i)}`,
    );
    call(left, i, 'left');
    push(
      9,
      left === null ? `Back in inorder(${v(i)}): nothing on the left` : `Back in inorder(${v(i)}): its left subtree is done`,
      left === null ? `Снова в inorder(${v(i)}): слева ничего нет` : `Снова в inorder(${v(i)}): левое поддерево пройдено`,
    );
    comparing = i;
    if (prev === null) {
      push(
        10,
        `prev is none: ${v(i)} is the smallest value, there is nothing before it to compare with`,
        `prev — none: ${v(i)} — наименьшее значение, сравнивать его не с чем`,
      );
    } else {
      push(
        10,
        `prev is ${prev}, the value right before ${v(i)} in sorted order`,
        `prev — ${prev}, значение прямо перед ${v(i)} по возрастанию`,
      );
      const gap = (TREE.vals[i] as number) - prev;
      const was = best;
      best = best === null ? gap : Math.min(best, gap);
      const far = i === 5;
      push(
        11,
        far
          ? `${v(i)} − ${prev} = ${gap}: the value right before 24 is the root 20, two levels up, not its parent 31. best = ${best}`
          : was === null
            ? `${v(i)} − ${prev} = ${gap}: the first gap, best = ${best}`
            : gap < was
              ? `${v(i)} − ${prev} = ${gap}, closer than ${was}: best = ${best}`
              : `${v(i)} − ${prev} = ${gap}, not closer than ${was}: best stays ${best}`,
        far
          ? `${v(i)} − ${prev} = ${gap}: перед 24 по возрастанию идёт корень 20 двумя уровнями выше, а не родитель 31. best = ${best}`
          : was === null
            ? `${v(i)} − ${prev} = ${gap}: первая разница, best = ${best}`
            : gap < was
              ? `${v(i)} − ${prev} = ${gap}, меньше, чем ${was}: best = ${best}`
              : `${v(i)} − ${prev} = ${gap}, не меньше, чем ${was}: best остаётся ${best}`,
      );
    }
    comparing = null;
    prev = TREE.vals[i] as number;
    done.push(i);
    push(12, `prev = ${v(i)}: the next node in sorted order is compared with it`, `prev = ${v(i)}: следующий по возрастанию узел сравним с ним`);
    const right = TREE.kids[i]?.right ?? null;
    push(
      13,
      right === null ? `${v(i)} has no right child: inorder(none)` : `Go right: inorder(${v(right)}), everything there is larger than ${v(i)}`,
      right === null ? `У ${v(i)} нет правого потомка: inorder(none)` : `Идём вправо: inorder(${v(right)}), там всё больше ${v(i)}`,
    );
    call(right, i, 'right');
    push(
      13,
      right === null ? `Back in inorder(${v(i)}): nothing on the right, ${v(i)} is done` : `Back in inorder(${v(i)}): its right subtree is done, so is ${v(i)}`,
      right === null ? `Снова в inorder(${v(i)}): справа ничего нет, ${v(i)} пройден` : `Снова в inorder(${v(i)}): правое поддерево пройдено, ${v(i)} тоже`,
    );
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('getMinimumDifference', v(0));
  push(1, 'prev = none: no value seen yet', 'prev = none: пока ни одного значения');
  started = true;
  push(2, 'best = infinity: no gap measured yet', 'best = infinity: ни одной разницы ещё не посчитали');
  push(3, `inorder(${v(0)}): walk the tree in sorted order`, `inorder(${v(0)}): обходим дерево по возрастанию`);
  call(0, 0, 'left');
  push(3, `Back in getMinimumDifference: every value is seen`, `Снова в getMinimumDifference: все значения просмотрены`);
  root.ret = String(best);
  push(4, `Return best = ${best}: the sorted values are ${show(SORTED)}, and 24 − 20 is the closest pair`, `Возвращаем best = ${best}: по возрастанию значения ${show(SORTED)}, и ближе всех 24 − 20`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const prev = view.done.at(-1);
  let s = drawVisit(TREE, L, {
    cur: top,
    curNil: view.curNil,
    waiting: view.stack,
    done: view.done,
    seenNil: view.seenNil,
    alt: view.comparing !== null && prev !== undefined ? [prev] : [],
    badge: (i) => (i === prev ? 'prev' : null),
  });
  const sorted: [number, CellState][] = view.done.map((i, k) => [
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
  return svg(L.bottom + 84, s, `in-order ${show(SORTED)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-absolute-difference-in-bst',
  pattern: 'tree-traversal',
  titleRu: 'Минимальная абсолютная разность в BST',
  hook: T('An in-order walk visits values sorted, so compare each node only with the previous one: O(n).', 'Симметричный обход даёт значения по возрастанию, и узел сравниваем только с предыдущим — O(n).'),
  retold: T(
    `You get the root of a binary search tree with at least two nodes. Return the smallest difference between the values of any two nodes. Our tree: 20 with children 9 and 31; 9 has children 4 and 15; 31 has only a left child, 24 — the answer is ${ANSWER}, between 24 and 20.`,
    `Дан корень двоичного дерева поиска, в нём не меньше двух узлов. Нужно вернуть наименьшую разницу между значениями любых двух узлов. Наше дерево: 20 с потомками 9 и 31; у 9 потомки 4 и 15; у 31 только левый потомок 24 — ответ ${ANSWER}, между 24 и 20.`,
  ),
  example: T(
    'the smallest gap between two values of a binary search tree: walk it in order and compare each value with the one before.',
    'наименьшая разница между двумя значениями двоичного дерева поиска: обходим его по возрастанию и сравниваем каждое значение с предыдущим.',
  ),
  why: {
    en: [
      'In a binary search tree, in-order visits the values sorted, so prev is always the largest value smaller than the node.',
      'In a sorted list the closest pair is always two neighbours: anything further away is at least as far. So n − 1 comparisons with prev cover every pair that can win.',
      'The neighbour in sorted order is often not the parent: 24 is next to the root 20, two levels up.',
    ],
    ru: [
      'В двоичном дереве поиска симметричный обход проходит значения по возрастанию, поэтому prev — всегда наибольшее значение меньше узла.',
      'В отсортированном списке ближе всех всегда два соседа: всё, что дальше, отличается не меньше. Поэтому n − 1 сравнений с prev покрывают все пары, которые могут победить.',
      'Сосед по возрастанию часто не родитель: рядом с 24 стоит корень 20 двумя уровнями выше.',
    ],
  },
  complexity: T(
    'Time O(n): every node is visited once and compared once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем и сравниваем один раз. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function getMinimumDifference(root):',
    '    prev = none        // shared by every call of inorder',
    '    best = infinity',
    '    inorder(root)',
    '    return best',
    '',
    'function inorder(node):',
    '    if node is none:',
    '        return',
    '    inorder(node.left)',
    '    if prev is not none:',
    '        best = min(best, node.val - prev)',
    '    prev = node.val',
    '    inorder(node.right)',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('prev, compared with the node', 'prev, сравниваем с узлом')],
    ['done', T('its value is behind prev', 'его значение уже позади')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  // An in-order walk with a stack of our own, without recursion (MAR-287): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/minimum-absolute-difference-in-bst.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.best;
    return last?.line === 4 && got === ANSWER ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
