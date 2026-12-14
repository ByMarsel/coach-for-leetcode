// 226. Invert Binary Tree, on our own tree: each call mirrors both subtrees first and swaps its two children last.
// So when the root finally swaps, 2 moves to the right together with 4 and 1, already swapped below it, and the
// in-order 1, 2, 4, 6, 9, 8 reads backwards: 8, 9, 6, 4, 2, 1.
import { T, callStack, row, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, circle, layout, link, nilBox, nilLink, nilOf, order } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

//        6
//      /   \
//     2     9
//    / \     \
//   1   4     8
const VALS = [6, 2, 9, 1, 4, 8];
const START: Kids[] = [
  { left: 1, right: 2 },
  { left: 3, right: 4 },
  { left: null, right: 5 },
  { left: null, right: null },
  { left: null, right: null },
  { left: null, right: null },
];

type View = {
  kids: Kids[];
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  done: number[];
  // The node whose children were swapped on this step.
  swapped: number | null;
};

const v = (i: number | null): string => (i === null ? 'none' : String(VALS[i]));
// Node indexes in in-order, so the row under the tree can show how the order flips.
const inOrder = (kids: readonly Kids[]): number[] => order({ vals: VALS.map((_, i) => i), kids }, 'in');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const kids: Kids[] = START.map((k) => ({ ...k }));
  const stack: { i: number; left: string | null; right: string | null }[] = [];
  const done: number[] = [];
  let seenNil: Nil[] = [];
  let curNil: Nil | null = null;
  let swapped: number | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = curNil ? undefined : stack.at(-1);
    f.push({
      line,
      vars: [
        ['node', curNil ? 'none' : top ? v(top.i) : '–'],
        ['left', top?.left ?? '–'],
        ['right', top?.right ?? '–'],
      ],
      cap: T(en, ru),
      view: { kids: kids.map((k) => ({ ...k })), stack: stack.map((c) => c.i), curNil, seenNil: [...seenNil], done: [...done], swapped },
      calls: calls.snapshot(),
    });
  };

  const call = (i: number | null, from: number, side: Side): number | null => {
    if (i === null) {
      curNil = nilOf(from, side);
      const c = calls.enter('invert', 'none');
      push(1, 'node is none: an empty tree has nothing to swap', 'node — none: в пустом дереве менять нечего');
      c.ret = 'none';
      push(2, 'Return none', 'Возвращаем none');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return null;
    }
    const me = { i, left: null as string | null, right: null as string | null };
    stack.push(me);
    const record = calls.enter('invert', v(i));
    const x = v(i);
    push(1, `${x} is a node, not none`, `${x} — узел, а не none`);
    const k = kids[i] as Kids;
    for (const s of SIDES) {
      const line = s === 'left' ? 3 : 4;
      const child = k[s];
      if (s === 'left')
        push(
          line,
          child === null ? `${x} has no left child: invert(none)` : `Mirror the left subtree first: invert(${v(child)})`,
          child === null ? `У ${x} нет левого потомка: invert(none)` : `Сначала отражаем левое поддерево: invert(${v(child)})`,
        );
      else
        push(
          line,
          child === null ? `${x} has no right child: invert(none)` : `Now the right subtree: invert(${v(child)})`,
          child === null ? `У ${x} нет правого потомка: invert(none)` : `Теперь правое поддерево: invert(${v(child)})`,
        );
      const got = call(child, i, s);
      me[s] = v(got);
      calls.back(`${s} = ${v(got)}`);
      push(
        line,
        got === null ? `Back in invert(${x}): ${s} = none` : `Back in invert(${x}): ${s} = ${v(got)}, its subtree already mirrored`,
        got === null ? `Снова в invert(${x}): ${s} = none` : `Снова в invert(${x}): ${s} = ${v(got)}, его поддерево уже отражено`,
      );
    }
    // The swap: the children trade places, and so do the empty ones the run has already reached.
    const was = { ...k };
    kids[i] = { left: was.right, right: was.left };
    const flip = (n: Nil): Nil => (n === nilOf(i, 'left') ? nilOf(i, 'right') : n === nilOf(i, 'right') ? nilOf(i, 'left') : n);
    seenNil = seenNil.map(flip);
    swapped = i;
    // The values under a child, top first, as they hang now.
    const below = (j: number | null): number[] => order({ vals: VALS, kids }, 'pre', j).slice(1);
    if (was.left === null && was.right === null)
      push(5, `Swap the children of ${x}: both are none, so nothing changes`, `Меняем местами потомков ${x}: оба none, ничего не меняется`);
    else if (stack.length === 1)
      push(
        5,
        `Swap the children of ${x}: ${v(was.left)} moves right and takes ${below(was.left).join(' and ')} along, already swapped below it; ${v(was.right)} moves left with ${below(was.right).join(' and ')}`,
        `Меняем местами потомков ${x}: ${v(was.left)} уходит вправо и уносит с собой ${below(was.left).join(' и ')}, они внизу уже поменяны; ${v(was.right)} уходит влево вместе с ${below(was.right).join(' и ')}`,
      );
    else if (was.left === null)
      push(
        5,
        `Swap the children of ${x}: ${v(was.right)} goes left, and the right side is empty now`,
        `Меняем местами потомков ${x}: ${v(was.right)} уходит влево, а справа теперь пусто`,
      );
    else if (was.right === null)
      push(
        5,
        `Swap the children of ${x}: ${v(was.left)} goes right, and the left side is empty now`,
        `Меняем местами потомков ${x}: ${v(was.left)} уходит вправо, а слева теперь пусто`,
      );
    else
      push(
        5,
        `Swap the children of ${x}: ${v(was.right)} goes left, ${v(was.left)} goes right`,
        `Меняем местами потомков ${x}: ${v(was.right)} уходит влево, ${v(was.left)} — вправо`,
      );
    swapped = null;
    done.push(i);
    record.ret = x;
    push(
      6,
      stack.length === 1
        ? `Return ${x}: the whole tree is mirrored; in order it read ${inOrder(START).map((j) => VALS[j]).join(', ')} and now reads ${inOrder(kids).map((j) => VALS[j]).join(', ')}`
        : `Return ${x}: its subtree is mirrored`,
      stack.length === 1
        ? `Возвращаем ${x}: всё дерево отражено; по порядку было ${inOrder(START).map((j) => VALS[j]).join(', ')}, а теперь ${inOrder(kids).map((j) => VALS[j]).join(', ')}`
        : `Возвращаем ${x}: его поддерево отражено`,
    );
    stack.pop();
    calls.leave();
    return i;
  };

  call(0, 0, 'left');
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const t: Tree = { vals: VALS, kids: view.kids };
  const l = layout(t);
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const reached = (i: number): boolean => view.stack.includes(i) || view.done.includes(i);
  const seen = (n: Nil): boolean => n === view.curNil || view.seenNil.includes(n);
  let s = '';
  view.kids.forEach((k, i) => {
    for (const side of SIDES) {
      const j = k[side];
      if (j !== null) {
        const kind: EdgeKind = i === view.swapped || j === top ? 'cur' : reached(j) ? 'tree' : 'new';
        s += link(l, i, j, kind);
      } else {
        const n = nilOf(i, side);
        s += nilLink(l, n, i === view.swapped || n === view.curNil ? 'cur' : seen(n) ? 'tree' : 'new');
      }
    }
  });
  for (const n of l.nils.keys()) s += nilBox(l, n, n === view.curNil ? 'cur' : seen(n) ? 'done' : 'out');
  VALS.forEach((val, i) => {
    const st: CellState = i === top ? 'cur' : view.done.includes(i) ? 'done' : view.stack.includes(i) ? 'fr' : 'new';
    s += circle(l, i, st, val);
  });
  s += row(
    lang === 'ru' ? 'по порядку' : 'in order',
    inOrder(view.kids).map((i): [unknown, CellState] => [VALS[i], 'new']),
    l.bottom + 8,
    { x0: 124 },
  );
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => VALS[i] as number), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    l.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(l.bottom + 84, s, 'a binary tree mirrored');
}

// The mirror image built straight from the starting tree, written out with its empty children.
const mirror = (i: number | null): string => {
  if (i === null) return '#';
  const k = START[i] as Kids;
  return `${VALS[i]}(${mirror(k.right)},${mirror(k.left)})`;
};
const write = (kids: readonly Kids[], i: number | null): string => {
  if (i === null) return '#';
  const k = kids[i] as Kids;
  return `${VALS[i]}(${write(kids, k.left)},${write(kids, k.right)})`;
};

const walkthrough: Walkthrough<View> = {
  slug: 'invert-binary-tree',
  pattern: 'dfs',
  titleRu: 'Инвертирование бинарного дерева',
  hook: T('Mirror both subtrees recursively, then swap the two children: each node once, O(n).', 'Рекурсивно отражаем оба поддерева, потом меняем детей местами: каждый узел один раз, O(n).'),
  retold: T(
    'You get the root of a binary tree. Turn it into its mirror image: at every node, the left and right children trade places, and return the root. Our tree: 6 with children 2 and 9; 2 has children 1 and 4, 9 has only a right child 8 — the answer: 6 with children 9 and 2; 9 now has only a left child 8, and 2 has children 4 and 1.',
    'Дан корень двоичного дерева. Нужно превратить его в зеркальное отражение: в каждом узле левый и правый потомки меняются местами, — и вернуть корень. Наше дерево: 6 с потомками 2 и 9; у 2 потомки 1 и 4, у 9 только правый потомок 8 — ответ: 6 с потомками 9 и 2; у 9 теперь только левый потомок 8, а у 2 потомки 4 и 1.',
  ),
  example: T(
    'mirror a binary tree: each call mirrors both subtrees first, then swaps its two children.',
    'отразить двоичное дерево: каждый вызов сначала отражает оба поддерева, потом меняет местами своих двух потомков.',
  ),
  why: {
    en: [
      'The mirror of a tree is its root with the mirror of the right subtree on the left and the mirror of the left subtree on the right, so each call only needs its children\'s answers and one swap.',
      'A swap moves whole subtrees: when the root swaps, 2 moves right with 4 and 1, which were swapped earlier, so no node is ever swapped twice.',
      'Every node swaps its children exactly once, empty ones included, so nothing is left unmirrored.',
    ],
    ru: [
      'Отражение дерева — это его корень, у которого слева отражение правого поддерева, а справа — отражение левого, поэтому каждому вызову нужны только ответы потомков и один обмен.',
      'Обмен переносит поддеревья целиком: когда меняется корень, 2 уходит вправо вместе с 4 и 1, которые поменялись раньше, так что ни один узел не меняется дважды.',
      'Каждый узел меняет местами своих потомков ровно один раз, пустых тоже, поэтому неотражённым ничего не остаётся.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited once and does one swap. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем один раз и делаем в нём один обмен. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function invert(node):',
    '    if node is none:',
    '        return none',
    '    left = invert(node.left)',
    '    right = invert(node.right)',
    '    node.left, node.right = right, left',
    '    return node',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call, and the two arrows it swaps', 'текущий вызов и две стрелки, которые он меняет местами')],
    ['done', T('mirrored: children swapped', 'отражён: потомки поменяны')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  // Without recursion, a stack of our own (MAR-286): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/invert-binary-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last || last.line !== 6) return { ok: false, msg: 'the run does not end on return node' };
    const got = write(last.view.kids, 0);
    const want = mirror(0);
    return got === want ? { ok: true } : { ok: false, msg: `got ${got}, mirror ${want}` };
  },
};

export default walkthrough;
