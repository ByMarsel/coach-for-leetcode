// 226. Invert Binary Tree without recursion (MAR-286), on the same tree as the recursive walkthrough. A stack of our
// own holds the nodes whose children are still to swap. Here a node swaps as soon as it comes off the stack, top down:
// the root swaps first, while 1 and 4 under 2 are not swapped yet. Each node still swaps once, so the mirror is the same.
import { T, row, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { SIDES, circle, layout, link, order } from '../tree-drawing.ts';
import type { Kids, Tree } from '../tree-drawing.ts';
import { stackRow } from '../tree-stack.ts';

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
  pushed: number;
  node: number | null;
  done: number[];
  // The node whose children were swapped on this step.
  swapped: number | null;
  ret: string | null;
};

const v = (i: number | null | undefined): string => (i === null || i === undefined ? 'none' : String(VALS[i]));
const inOrder = (kids: readonly Kids[]): number[] => order({ vals: VALS.map((_, i) => i), kids }, 'in');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const kids: Kids[] = START.map((k) => ({ ...k }));
  const stack: number[] = [];
  const done: number[] = [];
  let node: number | null = null;
  let swapped: number | null = null;
  let pushed = 0;
  let ret: string | null = null;
  let stackSet = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['stack', stackSet ? show(stack.map((i) => VALS[i])) : '–'],
        ['node', node === null ? '–' : v(node)],
      ],
      cap: T(en, ru),
      view: { kids: kids.map((k) => ({ ...k })), stack: [...stack], pushed, node, done: [...done], swapped, ret },
    });
    pushed = 0;
  };

  push(1, 'root is 6, not none: the tree is not empty', 'root — 6, а не none: дерево не пустое');
  stackSet = true;
  stack.push(0);
  pushed = 1;
  push(3, 'stack = [6]: nodes whose children are still to swap', 'stack = [6]: узлы, у которых ещё надо поменять потомков');
  for (;;) {
    if (!stack.length) {
      push(4, 'The stack is empty: every node has swapped its children', 'Стек пуст: каждый узел поменял своих потомков');
      break;
    }
    push(
      4,
      `The stack holds ${stack.map(v).join(' and ')}: go on`,
      `В стеке ${stack.map(v).join(' и ')}: продолжаем`,
    );
    if (node !== null) done.push(node);
    const i = stack.pop() as number;
    node = i;
    push(5, `Pop ${v(i)}`, `Снимаем ${v(i)}`);
    const was = { ...(kids[i] as Kids) };
    kids[i] = { left: was.right, right: was.left };
    swapped = i;
    const below = (j: number | null): string => order({ vals: VALS, kids }, 'pre', j).slice(1).join(' and ');
    const belowRu = (j: number | null): string => order({ vals: VALS, kids }, 'pre', j).slice(1).join(' и ');
    if (was.left === null && was.right === null)
      push(6, `Swap the children of ${v(i)}: both are none, so nothing changes`, `Меняем местами потомков ${v(i)}: оба none, ничего не меняется`);
    else if (i === 0)
      push(
        6,
        `Swap the children of ${v(i)} first, before anything below it: ${v(was.left)} moves right and takes ${below(was.left)} along, not swapped yet — their turn comes when they come off the stack`,
        `Меняем местами потомков ${v(i)} сразу, раньше всего, что под ним: ${v(was.left)} уходит вправо и уносит ${belowRu(was.left)}, они ещё не поменяны — их очередь придёт, когда их снимут со стека`,
      );
    else if (was.left === null)
      push(6, `Swap the children of ${v(i)}: ${v(was.right)} goes left, and the right side is empty now`, `Меняем местами потомков ${v(i)}: ${v(was.right)} уходит влево, а справа теперь пусто`);
    else if (was.right === null)
      push(6, `Swap the children of ${v(i)}: ${v(was.left)} goes right, and the left side is empty now`, `Меняем местами потомков ${v(i)}: ${v(was.left)} уходит вправо, а слева теперь пусто`);
    else
      push(6, `Swap the children of ${v(i)}: ${v(was.right)} goes left, ${v(was.left)} goes right`, `Меняем местами потомков ${v(i)}: ${v(was.right)} уходит влево, ${v(was.left)} — вправо`);
    swapped = null;
    const k = kids[i] as Kids;
    if (k.right !== null) {
      stack.push(k.right);
      pushed = 1;
      push(8, `Push ${v(k.right)}, now on the right: its children are still to swap`, `Кладём ${v(k.right)}, теперь он справа: его потомков ещё надо поменять`);
    } else push(7, `${v(i)} has no right child now`, `Справа у ${v(i)} теперь никого`);
    if (k.left !== null) {
      stack.push(k.left);
      pushed = 1;
      push(10, `Push ${v(k.left)}, now on the left: it is on top, so it goes next`, `Кладём ${v(k.left)}, теперь он слева: он сверху, его снимем следующим`);
    } else
      push(
        9,
        k.right === null ? `${v(i)} has no children: a leaf, nothing to push` : `${v(i)} has no left child now`,
        k.right === null ? `У ${v(i)} нет потомков: это лист, класть нечего` : `Слева у ${v(i)} теперь никого`,
      );
  }
  if (node !== null) done.push(node);
  node = null;
  ret = v(0);
  push(
    11,
    `Return root, 6: the whole tree is mirrored; in order it read ${inOrder(START).map((j) => VALS[j]).join(', ')} and now reads ${inOrder(kids).map((j) => VALS[j]).join(', ')}`,
    `Возвращаем root, 6: всё дерево отражено; по порядку было ${inOrder(START).map((j) => VALS[j]).join(', ')}, а теперь ${inOrder(kids).map((j) => VALS[j]).join(', ')}`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  const t: Tree = { vals: VALS, kids: view.kids };
  const l = layout(t);
  const state = (i: number): CellState => (i === view.node ? 'cur' : view.stack.includes(i) ? 'fr' : view.done.includes(i) ? 'done' : 'new');
  let s = '';
  view.kids.forEach((k, i) => {
    for (const side of SIDES) {
      const j = k[side];
      if (j === null) continue;
      const st = state(j);
      const kind: EdgeKind = i === view.swapped || st === 'cur' ? 'cur' : st === 'new' ? 'new' : 'tree';
      s += link(l, i, j, kind);
    }
  });
  VALS.forEach((val, i) => (s += circle(l, i, state(i), val)));
  s += row(lang === 'ru' ? 'по порядку' : 'in order', inOrder(view.kids).map((i): [unknown, CellState] => [VALS[i], 'new']), l.nodesBottom + 8, { x0: 116 });
  s += stackRow(lang, view.stack.map((i) => v(i)), view.pushed, l.nodesBottom + 46, 44);
  return svg(l.nodesBottom + 84, s, 'a binary tree mirrored with a stack');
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

const alt: AltRun<View> = {
  example: T(
    'mirror a binary tree without recursion: a stack of our own holds the nodes whose children are still to swap.',
    'отразить двоичное дерево без рекурсии: свой стек хранит узлы, у которых ещё надо поменять потомков.',
  ),
  why: {
    en: [
      'Swapping the children of one node does not depend on any other node, so the order does not matter: the recursion swaps bottom up, this loop top down, and the mirror is the same.',
      'A swap moves whole subtrees: when 6 swaps, 2 moves right with 1 and 4 still unswapped, and they swap later, when they come off the stack.',
      'Every node goes on the stack once and swaps its children once when it comes off, so no node is left unmirrored and none is swapped twice.',
    ],
    ru: [
      'Обмен потомков одного узла не зависит от других узлов, поэтому порядок неважен: рекурсия меняет снизу вверх, этот цикл — сверху вниз, а отражение получается то же.',
      'Обмен переносит поддеревья целиком: когда меняется 6, 2 уходит вправо вместе с ещё не поменянными 1 и 4, и они поменяются позже, когда их снимут со стека.',
      'Каждый узел попадает в стек один раз и один раз меняет потомков, когда его снимают, поэтому неотражённых узлов не остаётся и ни один не меняется дважды.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed, popped and swapped once. Memory O(h), where h is the height of the tree: the stack holds the right children waiting along one path. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел кладём, снимаем и меняем один раз. Память O(h), где h — высота дерева: в стеке ждут правые потомки вдоль одного пути. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function invertTree(root):',
    '    if root is none:',
    '        return none',
    '    stack = [root]',
    '    while stack is not empty:',
    '        node = stack.pop()',
    '        node.left, node.right = node.right, node.left',
    '        if node.right is not none:',
    '            stack.push(node.right)',
    '        if node.left is not none:',
    '            stack.push(node.left)',
    '    return root',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack, children not swapped yet', 'в стеке, потомки ещё не поменяны')],
    ['cur', T('node taken off the stack, the two arrows it swaps', 'узел, снятый со стека, и две стрелки, которые он меняет местами')],
    ['done', T('mirrored: children swapped', 'отражён: потомки поменяны')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    if (!last || last.line !== 11) return { ok: false, msg: 'the run does not end on return root' };
    const got = write(last.view.kids, 0);
    const want = mirror(0);
    if (got !== want) return { ok: false, msg: `got ${got}, mirror ${want}` };
    return last.view.done.length === VALS.length ? { ok: true } : { ok: false, msg: `${last.view.done.length} nodes swapped, not ${VALS.length}` };
  },
};

export default alt;
