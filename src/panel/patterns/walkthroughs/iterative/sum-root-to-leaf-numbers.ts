// 129. Sum Root to Leaf Numbers without recursion (MAR-286), on the same tree as the recursive walkthrough. A stack of
// our own holds pairs (node, number): the number spelled by the path above the node, as each call of walk got it. A
// leaf adds its finished number to total straight away, so nothing has to come back up: 273 + 270 + 258.
import { T, row, show, svg } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { SIDES, layout, valOf } from '../tree-drawing.ts';
import type { Kids, Tree } from '../tree-drawing.ts';
import { drawTree, stackRow } from '../tree-stack.ts';

//        2
//      /   \
//     7     5
//    / \     \
//   3   0     8
const TREE: Tree = {
  vals: [2, 7, 5, 3, 0, 8],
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

const kidsOf = (i: number): Kids => TREE.kids[i] as Kids;
const valAt = (i: number): number => TREE.vals[i] as number;
const childrenOf = (i: number): number[] => SIDES.flatMap((side) => kidsOf(i)[side] ?? []);

// By brute force: read every root-to-leaf path as a string of digits and add the numbers up.
const paths = (i: number, above: string): string[] => {
  const s = above + String(valAt(i));
  const kids = childrenOf(i);
  return kids.length ? kids.flatMap((j) => paths(j, s)) : [s];
};
const NUMBERS = paths(0, '').map(Number);
const ANSWER = NUMBERS.reduce((a, b) => a + b, 0);

type Entry = { i: number; number: number };
type View = {
  stack: Entry[];
  pushed: number;
  node: number | null;
  // The number each node got once taken off the stack; the numbers read at the leaves, in the order they were added.
  number: Record<number, number>;
  done: number[];
  found: number[];
  ret: string | null;
};

const v = (i: number): string => valOf(TREE, i);
const entry = (e: Entry): string => `(${v(e.i)}, ${e.number})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: Entry[] = [];
  const number: Record<number, number> = {};
  const done: number[] = [];
  const found: number[] = [];
  let pushed = 0;
  let cur: Entry | null = null;
  let total: number | null = null;
  let ret: string | null = null;
  let stackSet = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['total', show(total)],
        ['stack', stackSet ? `[${stack.map(entry).join(', ')}]` : '–'],
        ['node', cur ? v(cur.i) : '–'],
        ['number', show(cur?.number)],
      ],
      cap: T(en, ru),
      view: { stack: stack.map((e) => ({ ...e })), pushed, node: cur?.i ?? null, number: { ...number }, done: [...done], found: [...found], ret },
    });
    pushed = 0;
  };

  total = 0;
  push(1, 'total = 0: no number is complete yet', 'total = 0: ни одно число ещё не готово');
  stackSet = true;
  stack.push({ i: 0, number: 0 });
  pushed = 1;
  push(
    2,
    `stack = [(${v(0)}, 0)]: each node carries the number spelled above it, as each call of walk got it; above the root it is empty, 0`,
    `stack = [(${v(0)}, 0)]: каждый узел несёт число, записанное над ним, как его получал каждый вызов walk; над корнем оно пустое, 0`,
  );
  for (;;) {
    if (!stack.length) {
      push(3, 'The stack is empty: every path has been read', 'Стек пуст: все пути прочитаны');
      break;
    }
    push(3, `The stack holds ${stack.map(entry).join(' and ')}: go on`, `В стеке ${stack.map(entry).join(' и ')}: продолжаем`);
    if (cur) done.push(cur.i);
    const top = stack.pop() as Entry;
    cur = { ...top };
    push(4, `Pop ${entry(top)}`, `Снимаем ${entry(top)}`);
    const x = valAt(top.i);
    const above = top.number;
    cur.number = above * 10 + x;
    number[top.i] = cur.number;
    push(
      5,
      above === 0 ? `Start the number with the root's digit: 0 × 10 + ${x} = ${cur.number}` : `Append the digit ${x}: ${above} × 10 + ${x} = ${cur.number}`,
      above === 0 ? `Начинаем число с цифры корня: 0 × 10 + ${x} = ${cur.number}` : `Дописываем цифру ${x}: ${above} × 10 + ${x} = ${cur.number}`,
    );
    const kids = childrenOf(top.i);
    if (!kids.length) {
      push(
        6,
        x === 0 ? `0 is a leaf: the path is over. The digit 0 counts too: ${above} became ${cur.number}` : `${x} is a leaf: the path is over, ${cur.number} is one of the numbers`,
        x === 0 ? `0 — лист: путь закончился. Цифра 0 тоже считается: из ${above} получилось ${cur.number}` : `${x} — лист: путь закончился, ${cur.number} — одно из чисел`,
      );
      const was: number = total ?? 0;
      total = was + cur.number;
      found.push(cur.number);
      push(7, `total = ${was} + ${cur.number} = ${total}`, `total = ${was} + ${cur.number} = ${total}`);
      push(8, 'Nothing hangs under a leaf: take the next pair', 'Под листом ничего нет: берём следующую пару');
      continue;
    }
    push(
      6,
      kids.length === 1
        ? `${x} is not a leaf: ${cur.number} is not one of the numbers, it only goes on down to ${v(kids[0] as number)}`
        : `${x} has children: ${cur.number} is not a whole number yet`,
      kids.length === 1
        ? `${x} — не лист: ${cur.number} — не одно из чисел, оно только идёт дальше вниз, к ${v(kids[0] as number)}`
        : `У ${x} есть потомки: ${cur.number} — ещё не целое число`,
    );
    const k = kidsOf(top.i);
    if (k.right !== null) {
      stack.push({ i: k.right, number: cur.number });
      pushed = 1;
      push(
        10,
        k.left !== null
          ? `Push (${v(k.right)}, ${cur.number}): the right child waits under the left one`
          : `Push (${v(k.right)}, ${cur.number}): ${x} has only a right child, so it is on top and comes off next`,
        k.left !== null
          ? `Кладём (${v(k.right)}, ${cur.number}): правый потомок подождёт под левым`
          : `Кладём (${v(k.right)}, ${cur.number}): у ${x} только правый потомок, он сверху, его и снимем следующим`,
      );
    } else push(9, `${x} has no right child`, `У ${x} нет правого потомка`);
    if (k.left !== null) {
      stack.push({ i: k.left, number: cur.number });
      pushed = 1;
      push(12, `Push (${v(k.left)}, ${cur.number}): it is on top, so the left side goes first, as in the recursion`, `Кладём (${v(k.left)}, ${cur.number}): он сверху, поэтому левая сторона идёт первой, как в рекурсии`);
    } else push(11, `${x} has no left child`, `У ${x} нет левого потомка`);
  }
  if (cur) done.push(cur.i);
  cur = null;
  ret = String(total);
  push(13, `Return total, ${total}: ${found.join(' + ')} = ${total}`, `Возвращаем total, ${total}: ${found.join(' + ')} = ${total}`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  const onStack = new Set(view.stack.map((e) => e.i));
  const state = (i: number): CellState => (i === view.node ? 'cur' : onStack.has(i) ? 'fr' : view.done.includes(i) ? 'done' : 'new');
  let s = drawTree(TREE, L, state, (i) => (view.number[i] === undefined ? null : String(view.number[i])));
  const y = L.nodesBottom + 8;
  s += row(lang === 'ru' ? 'числа в листьях' : 'leaf numbers', view.found.map((n): [unknown, CellState] => [n, 'done']), y, { x0: 136, w: 44 });
  s += stackRow(lang, view.stack.map(entry), view.pushed, y + 38);
  return svg(y + 76, s, `${NUMBERS.join(' + ')} = ${ANSWER} with a stack of (node, number)`);
}

const alt: AltRun<View> = {
  example: T(
    'add up the numbers spelled by the root-to-leaf paths without recursion: a stack of our own holds each node with the number spelled above it.',
    'сложить числа, которые записаны путями от корня до листьев, без рекурсии: свой стек хранит каждый узел вместе с числом, записанным над ним.',
  ),
  why: {
    en: [
      'Each pair on the stack is the same as one call of walk: a node and the number spelled by the path above it. Taken off, the node appends its digit, number × 10 + val, and passes the result down with its children.',
      'A number is complete only at a leaf, so only a leaf adds to total. 5 passes 25 down to 8 and never adds it.',
      'The recursion added the numbers on the way back up; here every leaf adds its number to total at once, so nothing has to come back.',
    ],
    ru: [
      'Каждая пара в стеке — то же, что один вызов walk: узел и число, записанное путём над ним. Сняв узел, дописываем его цифру, number × 10 + val, и передаём результат вниз вместе с потомками.',
      'Число готово только в листе, поэтому в total добавляет только лист. 5 передаёт 25 вниз, к 8, и сам его не добавляет.',
      'Рекурсия складывала числа на обратном пути наверх; здесь каждый лист сразу добавляет своё число в total, и возвращаться ничему не нужно.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed and popped once. Memory O(h), where h is the height of the tree: the stack holds the right children waiting along one path. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел кладём и снимаем один раз. Память O(h), где h — высота дерева: в стеке ждут правые потомки вдоль одного пути. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function sumNumbers(root):',
    '    total = 0',
    '    stack = [(root, 0)]',
    '    while stack is not empty:',
    '        node, number = stack.pop()',
    '        number = number * 10 + node.val',
    '        if node.left is none and node.right is none:',
    '            total = total + number',
    '            continue',
    '        if node.right is not none:',
    '            stack.push((node.right, number))',
    '        if node.left is not none:',
    '            stack.push((node.left, number))',
    '    return total',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['fr', T('on the stack, waiting', 'в стеке, ждёт')],
    ['cur', T('node taken off the stack, its number beside it; a pair just pushed', 'узел, снятый со стека, рядом его число; только что положенная пара')],
    ['done', T('taken off the stack', 'снят со стека')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    if (last?.line !== 13 || got !== String(ANSWER)) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    const leaves = last.view.found;
    return leaves.join() === NUMBERS.join() ? { ok: true } : { ok: false, msg: `leaf numbers ${leaves.join()}, brute force ${NUMBERS.join()}` };
  },
};

export default alt;
