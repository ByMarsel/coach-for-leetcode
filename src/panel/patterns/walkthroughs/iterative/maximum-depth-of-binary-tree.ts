// 104. Maximum Depth of Binary Tree without recursion (MAR-286), on the same lopsided tree as the recursive
// walkthrough. A stack of our own holds pairs (node, depth): the depth is what the recursion would have known from
// how deep its call is. Each node taken off the stack only raises best; 6 at depth 4 raises it last.
import { T, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { layout, valOf } from '../tree-drawing.ts';
import type { Kids, Tree } from '../tree-drawing.ts';
import { drawTree, stackRow } from '../tree-stack.ts';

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

type Entry = { i: number; depth: number };
type View = {
  stack: Entry[];
  pushed: number;
  node: number | null;
  // Depth each node got when it was pushed; the nodes already taken off the stack.
  depth: Record<number, number>;
  done: number[];
  best: number | null;
  ret: string | null;
};

const v = (i: number | null): string => valOf(TREE, i);
const entry = (e: Entry): string => `(${v(e.i)}, ${e.depth})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: Entry[] = [];
  const depth: Record<number, number> = {};
  const done: number[] = [];
  let pushed = 0;
  let cur: Entry | null = null;
  let best: number | null = null;
  let ret: string | null = null;
  let stackSet = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['best', show(best)],
        ['stack', stackSet ? `[${stack.map(entry).join(', ')}]` : '–'],
        ['node', cur ? v(cur.i) : '–'],
        ['depth', show(cur?.depth)],
      ],
      cap: T(en, ru),
      view: { stack: stack.map((e) => ({ ...e })), pushed, node: cur?.i ?? null, depth: { ...depth }, done: [...done], best, ret },
    });
    pushed = 0;
  };
  const put = (e: Entry): void => {
    stack.push(e);
    depth[e.i] = e.depth;
    pushed = 1;
  };

  push(1, `root is ${v(0)}, not none: the tree is not empty`, `root — ${v(0)}, а не none: дерево не пустое`);
  best = 0;
  push(3, 'best = 0: the deepest level seen so far', 'best = 0: самый глубокий уровень, который уже видели');
  stackSet = true;
  put({ i: 0, depth: 1 });
  push(
    4,
    `stack = [(${v(0)}, 1)]: the root is level 1. Each node will carry its depth, as each call knew how deep it was`,
    `stack = [(${v(0)}, 1)]: корень — уровень 1. Каждый узел понесёт свою глубину, как каждый вызов знал, насколько он глубоко`,
  );
  for (;;) {
    if (!stack.length) {
      push(5, 'The stack is empty: every node has been taken off it', 'Стек пуст: все узлы сняты');
      break;
    }
    push(
      5,
      `The stack holds ${stack.map(entry).join(' and ')}: go on`,
      `В стеке ${stack.map(entry).join(' и ')}: продолжаем`,
    );
    const top = stack.pop() as Entry;
    if (cur) done.push(cur.i);
    cur = top;
    push(6, `Pop ${entry(top)}: ${v(top.i)} is on level ${top.depth}`, `Снимаем ${entry(top)}: ${v(top.i)} на уровне ${top.depth}`);
    const was = best ?? 0;
    best = Math.max(was, top.depth);
    if (top.depth > was)
      push(
        7,
        top.i === 5
          ? `best = max(${was}, ${top.depth}) = ${best}: 6 hides under the right side, and it is the deepest`
          : `best = max(${was}, ${top.depth}) = ${best}: a new deepest level`,
        top.i === 5
          ? `best = max(${was}, ${top.depth}) = ${best}: 6 спрятан под правой стороной, и он самый глубокий`
          : `best = max(${was}, ${top.depth}) = ${best}: новый самый глубокий уровень`,
      );
    else
      push(
        7,
        `best = max(${was}, ${top.depth}) = ${best}: ${v(top.i)} is not deeper than what we have`,
        `best = max(${was}, ${top.depth}) = ${best}: ${v(top.i)} не глубже того, что уже есть`,
      );
    const k = TREE.kids[top.i] as Kids;
    if (k.right !== null) {
      put({ i: k.right, depth: top.depth + 1 });
      push(
        9,
        k.left !== null
          ? `Push (${v(k.right)}, ${top.depth + 1}): the right child is one level deeper; it waits under the left one`
          : `Push (${v(k.right)}, ${top.depth + 1}): the only child, one level deeper; it is on top and comes off next`,
        k.left !== null
          ? `Кладём (${v(k.right)}, ${top.depth + 1}): правый потомок на уровень глубже; он подождёт под левым`
          : `Кладём (${v(k.right)}, ${top.depth + 1}): единственный потомок, на уровень глубже; он сверху, его и снимем следующим`,
      );
    } else push(8, `${v(top.i)} has no right child`, `У ${v(top.i)} нет правого потомка`);
    if (k.left !== null) {
      put({ i: k.left, depth: top.depth + 1 });
      push(
        11,
        `Push (${v(k.left)}, ${top.depth + 1}): it is on top, so the left side goes first, as in the recursion`,
        `Кладём (${v(k.left)}, ${top.depth + 1}): он сверху, поэтому левая сторона идёт первой, как в рекурсии`,
      );
    } else
      push(
        10,
        k.right === null ? `${v(top.i)} has no left child either: a leaf, nothing to push` : `${v(top.i)} has no left child`,
        k.right === null ? `Левого потомка у ${v(top.i)} тоже нет: это лист, класть нечего` : `У ${v(top.i)} нет левого потомка`,
      );
  }
  if (cur) done.push(cur.i);
  cur = null;
  ret = String(best);
  push(
    12,
    `Return best = ${best}: the tree is ${best} levels deep, 11 → 8 → 2 → 6. The first leaf, 4, only raised best to 2`,
    `Возвращаем best = ${best}: в дереве ${best} уровня, 11 → 8 → 2 → 6. Первый лист, 4, поднял best только до 2`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  const onStack = new Set(view.stack.map((e) => e.i));
  const state = (i: number): CellState =>
    i === view.node ? 'cur' : onStack.has(i) ? 'fr' : view.done.includes(i) ? (view.depth[i] === view.best && view.ret !== null ? 'alt' : 'done') : 'new';
  let s = drawTree(TREE, L, state, (i) => (view.depth[i] === undefined ? null : `d${view.depth[i]}`));
  s += stackRow(lang, view.stack.map(entry), view.pushed, L.nodesBottom + 8);
  return svg(L.nodesBottom + 46, s, `max depth ${ANSWER} with a stack of (node, depth)`);
}

const alt: AltRun<View> = {
  example: T(
    'find the depth of a lopsided binary tree without recursion: a stack of our own holds each node with its depth.',
    'найти глубину кривого двоичного дерева без рекурсии: свой стек хранит каждый узел вместе с его глубиной.',
  ),
  why: {
    en: [
      'A call of the recursion knows how deep it is only from where it sits on the call stack. Here a node carries its depth on our own stack, and its children get depth + 1.',
      'Every node is taken off the stack once, and its depth is the number of nodes from the root down to it, so the largest depth seen is the depth of the tree.',
      'Nothing has to wait for an answer from below: best only grows, and the first leaf, 4 at depth 2, is just one of the depths compared.',
    ],
    ru: [
      'Вызов рекурсии знает, насколько он глубоко, только по своему месту в стеке вызовов. Здесь узел несёт свою глубину в нашем стеке, а его потомки получают depth + 1.',
      'Каждый узел снимаем со стека один раз, и его глубина — число узлов от корня до него, поэтому самая большая встреченная глубина и есть глубина дерева.',
      'Ждать ответа снизу не нужно: best только растёт, а первый лист, 4 на глубине 2, — лишь одна из сравниваемых глубин.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed and popped once. Memory O(h), where h is the height of the tree: the stack holds the right children waiting along one path. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел кладём и снимаем один раз. Память O(h), где h — высота дерева: в стеке ждут правые потомки вдоль одного пути. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function maxDepth(root):',
    '    if root is none:',
    '        return 0',
    '    best = 0',
    '    stack = [(root, 1)]',
    '    while stack is not empty:',
    '        node, depth = stack.pop()',
    '        best = max(best, depth)',
    '        if node.right is not none:',
    '            stack.push((node.right, depth + 1))',
    '        if node.left is not none:',
    '            stack.push((node.left, depth + 1))',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack, d: its depth', 'в стеке, d — его глубина')],
    ['cur', T('node just taken off the stack, a pair just pushed', 'узел, только что снятый со стека, только что положенная пара')],
    ['done', T('taken off the stack', 'снят со стека')],
    ['alt', T('the deepest node, at the end', 'самый глубокий узел, в конце')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    if (last?.line !== 12 || got !== String(ANSWER)) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    return last.view.done.length === TREE.vals.length ? { ok: true } : { ok: false, msg: `${last.view.done.length} nodes taken off the stack, not ${TREE.vals.length}` };
  },
};

export default alt;
