// 112. Path Sum without recursion (MAR-286), on the same tree and target as the recursive walkthrough. A stack of our
// own holds pairs (node, target): what is still to collect from the node down, as each call got it. 4 comes off
// as (4, 4), and its rest is 4 − 4 = 0, but it is not a leaf; the leaf 1 also gets rest 0, and the loop returns true
// with (2, 1) still on the stack.
import { T, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { SIDES, layout, valOf } from '../tree-drawing.ts';
import type { Kids, Tree } from '../tree-drawing.ts';
import { drawTree, stackRow } from '../tree-stack.ts';

//        6
//      /   \
//     4     3
//      \   / \
//       5 1   2
const TREE: Tree = {
  vals: [6, 4, 3, 5, 1, 2],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: 3 },
    { left: 4, right: 5 },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const TARGET = 10;
const L = layout(TREE);

const kidsOf = (i: number): Kids => TREE.kids[i] as Kids;
const valAt = (i: number): number => TREE.vals[i] as number;
const isLeaf = (i: number): boolean => kidsOf(i).left === null && kidsOf(i).right === null;

// By brute force: the sum of every root-to-leaf path.
const leafSums = (i: number, above: number): number[] => {
  const s = above + valAt(i);
  const below = SIDES.flatMap((side) => {
    const j = kidsOf(i)[side];
    return j === null ? [] : leafSums(j, s);
  });
  return isLeaf(i) ? [s] : below;
};
const ANSWER = leafSums(0, 0).includes(TARGET);

type Entry = { i: number; target: number };
type View = {
  stack: Entry[];
  pushed: number;
  node: number | null;
  // rest at each node taken off the stack; the leaves whose rest was not 0, and the one where it was.
  rest: Record<number, number>;
  done: number[];
  missed: number[];
  found: number | null;
  ret: string | null;
};

const v = (i: number | null): string => valOf(TREE, i);
const entry = (e: Entry): string => `(${v(e.i)}, ${e.target})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: Entry[] = [];
  const rest: Record<number, number> = {};
  const done: number[] = [];
  const missed: number[] = [];
  let found: number | null = null;
  let pushed = 0;
  let cur: Entry | null = null;
  let curRest: number | null = null;
  let ret: string | null = null;
  let stackSet = false;
  // The path down to a node, for the captions.
  const parent: Record<number, number> = {};
  TREE.kids.forEach((k, i) => SIDES.forEach((side) => k[side] !== null && (parent[k[side] as number] = i)));
  const path = (i: number): string => {
    const out = [valAt(i)];
    for (let j = parent[i]; j !== undefined; j = parent[j]) out.unshift(valAt(j));
    return out.join(' → ');
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['stack', stackSet ? `[${stack.map(entry).join(', ')}]` : '–'],
        ['node', cur ? v(cur.i) : '–'],
        ['target', String(cur ? cur.target : TARGET)],
        ['rest', show(curRest)],
      ],
      cap: T(en, ru),
      view: { stack: stack.map((e) => ({ ...e })), pushed, node: cur?.i ?? null, rest: { ...rest }, done: [...done], missed: [...missed], found, ret },
    });
    pushed = 0;
  };

  push(1, `root is ${v(0)}, not none: the tree is not empty`, `root — ${v(0)}, а не none: дерево не пустое`);
  stackSet = true;
  stack.push({ i: 0, target: TARGET });
  pushed = 1;
  push(
    3,
    `stack = [(${v(0)}, ${TARGET})]: each node carries what is still to collect from it down, as each call got target`,
    `stack = [(${v(0)}, ${TARGET})]: каждый узел несёт, сколько ещё собрать от него и ниже, как каждый вызов получал target`,
  );
  for (;;) {
    if (!stack.length) {
      push(4, 'The stack is empty: no leaf had rest 0', 'Стек пуст: ни у одного листа rest не равен 0');
      break;
    }
    push(4, `The stack holds ${stack.map(entry).join(' and ')}: go on`, `В стеке ${stack.map(entry).join(' и ')}: продолжаем`);
    if (cur && !missed.includes(cur.i)) done.push(cur.i);
    const top = stack.pop() as Entry;
    cur = top;
    curRest = null;
    push(5, `Pop ${entry(top)}: ${top.target} is still to collect from ${v(top.i)} down`, `Снимаем ${entry(top)}: от ${v(top.i)} и ниже осталось собрать ${top.target}`);
    const x = valAt(top.i);
    curRest = top.target - x;
    rest[top.i] = curRest;
    push(6, `rest = ${top.target} − ${x} = ${curRest}`, `rest = ${top.target} − ${x} = ${curRest}`);
    if (isLeaf(top.i)) {
      push(7, `${x} has no children: a leaf, the path ${path(top.i)} ends here`, `У ${x} нет потомков: это лист, путь ${path(top.i)} кончается здесь`);
      if (curRest === 0) {
        push(8, `rest is 0: ${path(top.i)} adds up to exactly ${TARGET}`, `rest равен 0: ${path(top.i)} в сумме ровно ${TARGET}`);
        found = top.i;
        ret = 'true';
        push(
          9,
          `Return true at once: ${stack.map(entry).join(', ')} stays on the stack, so ${stack.map((e) => v(e.i)).join(', ')} is never visited`,
          `Сразу возвращаем true: ${stack.map(entry).join(', ')} так и остаётся в стеке, до ${stack.map((e) => v(e.i)).join(', ')} не доходим`,
        );
        return f;
      }
      push(
        8,
        `rest is ${curRest}, not 0: ${path(top.i)} adds up to ${TARGET - curRest}`,
        `rest равен ${curRest}, а не 0: ${path(top.i)} в сумме ${TARGET - curRest}`,
      );
      missed.push(top.i);
      push(10, 'This path is not it: take the next pair', 'Этот путь не подошёл: берём следующую пару');
      continue;
    }
    push(
      7,
      curRest === 0
        ? `rest is already 0: ${path(top.i)} adds up to ${TARGET}. But ${x} has a child, so it is not a leaf, and the path is not over`
        : `${x} has children: not a leaf, go on down`,
      curRest === 0
        ? `rest уже 0: ${path(top.i)} в сумме ${TARGET}. Но у ${x} есть потомок, это не лист, и путь не закончен`
        : `У ${x} есть потомки: это не лист, идём ниже`,
    );
    const k = kidsOf(top.i);
    if (k.right !== null) {
      stack.push({ i: k.right, target: curRest });
      pushed = 1;
      push(
        12,
        k.left !== null
          ? `Push (${v(k.right)}, ${curRest}): the right child waits under the left one`
          : `Push (${v(k.right)}, ${curRest}): ${x} has only a right child, so it is on top and comes off next`,
        k.left !== null
          ? `Кладём (${v(k.right)}, ${curRest}): правый потомок подождёт под левым`
          : `Кладём (${v(k.right)}, ${curRest}): у ${x} только правый потомок, он сверху, его и снимем следующим`,
      );
    } else push(11, `${x} has no right child`, `У ${x} нет правого потомка`);
    if (k.left !== null) {
      stack.push({ i: k.left, target: curRest });
      pushed = 1;
      push(14, `Push (${v(k.left)}, ${curRest}): it is on top, so the left side goes first, as in the recursion`, `Кладём (${v(k.left)}, ${curRest}): он сверху, поэтому левая сторона идёт первой, как в рекурсии`);
    } else push(13, `${x} has no left child`, `У ${x} нет левого потомка`);
  }
  ret = 'false';
  push(15, `Return false: no root-to-leaf path adds up to ${TARGET}`, `Возвращаем false: пути от корня до листа с суммой ${TARGET} нет`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  const onStack = new Set(view.stack.map((e) => e.i));
  const state = (i: number): CellState =>
    i === view.found ? 'done' : i === view.node ? 'cur' : onStack.has(i) ? 'fr' : view.missed.includes(i) ? 'out' : view.done.includes(i) ? 'alt' : 'new';
  let s = text(8, 14, `target = ${TARGET}`, 'th', 'start');
  s += text(8, 32, lang === 'ru' ? 'рядом — rest' : 'beside: rest', 'ts', 'start');
  s += drawTree(TREE, L, state, (i) => (view.rest[i] === undefined ? null : String(view.rest[i])));
  s += stackRow(lang, view.stack.map(entry), view.pushed, L.nodesBottom + 8);
  return svg(L.nodesBottom + 46, s, `path sum ${TARGET} with a stack of (node, target)`);
}

const alt: AltRun<View> = {
  example: T(
    `check whether some root-to-leaf path adds up to ${TARGET} without recursion: a stack of our own holds each node with what is still to collect.`,
    `проверить, есть ли путь от корня до листа с суммой ${TARGET}, без рекурсии: свой стек хранит каждый узел вместе с тем, что ещё осталось собрать.`,
  ),
  why: {
    en: [
      'Each pair on the stack is the same as one call of the recursion: a node and what is still to collect from it down, the target minus the values on the path above it. Its children get rest, what is left after its own value.',
      'Only a leaf checks rest == 0. 4 comes off as (4, 4), and its rest is 4 − 4 = 0, but it has a child, so its path is not over and does not count.',
      'The first leaf with rest 0 returns true at once: the pairs left on the stack are never taken off.',
    ],
    ru: [
      'Каждая пара в стеке — то же, что один вызов рекурсии: узел и сколько ещё собрать от него и ниже — target минус значения на пути над ним. Его потомки получают rest — то, что осталось после его значения.',
      'rest == 0 проверяет только лист. 4 снимается как (4, 4), и его rest = 4 − 4 = 0, но у него есть потомок, поэтому путь не закончен и не считается.',
      'Первый лист с rest 0 сразу возвращает true: пары, оставшиеся в стеке, так и не снимаем.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed and popped at most once. Memory O(h), where h is the height of the tree: the stack holds the right children waiting along one path. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел кладём и снимаем не больше одного раза. Память O(h), где h — высота дерева: в стеке ждут правые потомки вдоль одного пути. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function hasPathSum(root, target):',
    '    if root is none:',
    '        return false',
    '    stack = [(root, target)]',
    '    while stack is not empty:',
    '        node, target = stack.pop()',
    '        rest = target - node.val',
    '        if node.left is none and node.right is none:',
    '            if rest == 0:  // only a leaf ends a path',
    '                return true',
    '            continue',
    '        if node.right is not none:',
    '            stack.push((node.right, rest))',
    '        if node.left is not none:',
    '            stack.push((node.left, rest))',
    '    return false',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack, waiting', 'в стеке, ждёт')],
    ['cur', T('node taken off the stack, a pair just pushed', 'узел, снятый со стека, только что положенная пара')],
    ['alt', T('passed: its children got its rest', 'пройден: потомки получили его rest')],
    ['out', T('a leaf whose path is not the target', 'лист, путь до которого не даёт target')],
    ['done', T('the leaf with rest 0', 'лист с rest 0')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    const line = ANSWER ? 9 : 15;
    return last?.line === line && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got} on line ${(last?.line ?? -1) + 1}, brute force ${ANSWER}` };
  },
};

export default alt;
