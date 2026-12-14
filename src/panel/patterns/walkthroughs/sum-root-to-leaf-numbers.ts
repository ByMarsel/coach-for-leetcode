// 129. Sum Root to Leaf Numbers, on our own example: number goes down the tree, gaining a digit at every node
// (number × 10 + val). 25 at node 5 is never added, as 5 is not a leaf; the leaf 0 still shifts 27 into 270.
import { T, callStack, row, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, badge, circle, layout, link, valOf } from './tree-drawing.ts';
import type { Kids, Tree } from './tree-drawing.ts';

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

type View = {
  stack: number[];
  // The arrow the next call goes down.
  going: number | null;
  // The number each entered node got; the numbers read at the leaves; what each finished call returned.
  number: Record<number, number>;
  found: number[];
  returned: Record<number, number>;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const number: Record<number, number> = {};
  const returned: Record<number, number> = {};
  const found: number[] = [];
  let going: number | null = null;
  const live: { number: number; total: number | null }[] = [];
  let outer = true;
  const calls = callStack();
  const v = (i: number): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    const top = live.at(-1);
    const node = stack.at(-1);
    f.push({
      line,
      vars: [
        ['root', v(0)],
        ['node', outer || node === undefined ? '–' : v(node)],
        ['number', outer ? '–' : show(top?.number)],
        ['total', outer ? '–' : show(top?.total)],
      ],
      cap: T(en, ru),
      view: { stack: [...stack], going, number: { ...number }, found: [...found], returned: { ...returned } },
      calls: calls.snapshot(),
    });
  };

  const walk = (i: number, above: number): number => {
    going = null;
    stack.push(i);
    const me = { number: above * 10 + valAt(i), total: null as number | null };
    live.push(me);
    outer = false;
    const record = calls.enter('walk', `${v(i)}, ${above}`);
    number[i] = me.number;
    const x = valAt(i);
    push(
      4,
      above === 0 ? `Start the number with the root's digit: 0 × 10 + ${x} = ${me.number}` : `Append the digit ${x}: ${above} × 10 + ${x} = ${me.number}`,
      above === 0 ? `Начинаем число с цифры корня: 0 × 10 + ${x} = ${me.number}` : `Дописываем цифру ${x}: ${above} × 10 + ${x} = ${me.number}`,
    );
    const leave = (r: number): number => {
      returned[i] = r;
      stack.pop();
      live.pop();
      calls.leave();
      return r;
    };
    const kids = childrenOf(i);
    if (!kids.length) {
      push(
        5,
        x === 0 ? `0 is a leaf: the path is over. The digit 0 counts too: ${above} became ${me.number}` : `${x} is a leaf: the path is over, ${me.number} is one of the numbers`,
        x === 0 ? `0 — лист: путь закончился. Цифра 0 тоже считается: из ${above} получилось ${me.number}` : `${x} — лист: путь закончился, ${me.number} — одно из чисел`,
      );
      found.push(me.number);
      record.ret = String(me.number);
      push(6, `Return ${me.number}`, `Возвращаем ${me.number}`);
      return leave(me.number);
    }
    push(
      5,
      kids.length === 1
        ? `${x} is not a leaf: ${me.number} is not one of the numbers, it only goes on down to ${v(kids[0] as number)}`
        : `${x} has children: ${me.number} is not a whole number yet`,
      kids.length === 1
        ? `${x} — не лист: ${me.number} — не одно из чисел, оно только идёт дальше вниз, к ${v(kids[0] as number)}`
        : `У ${x} есть потомки: ${me.number} — ещё не целое число`,
    );
    me.total = 0;
    push(7, `Nothing added under ${x} yet: total = 0`, `Под ${x} пока ничего не сложили: total = 0`);
    let first = true;
    for (const j of kids) {
      push(
        8,
        first ? `The first child of ${x}: ${v(j)}` : `Back in walk(${x}): the next child is ${v(j)}`,
        first ? `Первый потомок ${x}: ${v(j)}` : `Снова в walk(${x}): следующий потомок — ${v(j)}`,
      );
      first = false;
      going = j;
      push(9, `Pass number = ${me.number} down: walk(${v(j)}, ${me.number})`, `Передаём вниз number = ${me.number}: walk(${v(j)}, ${me.number})`);
      const got = walk(j, me.number);
      const before = me.total;
      me.total += got;
      calls.back(`total = ${me.total}`);
      push(
        9,
        `Back in walk(${x}): total = ${before} + ${got} = ${me.total}`,
        `Снова в walk(${x}): total = ${before} + ${got} = ${me.total}`,
      );
    }
    record.ret = String(me.total);
    push(
      10,
      kids.length === 1
        ? `No children left: return ${me.total}, only what came from below. ${me.number} itself is never added`
        : `No children left: return ${me.total}, the sum of the numbers below ${x}`,
      kids.length === 1
        ? `Потомков больше нет: возвращаем ${me.total} — только то, что пришло снизу. Само ${me.number} в сумму не попадает`
        : `Потомков больше нет: возвращаем ${me.total} — сумму чисел под ${x}`,
    );
    return leave(me.total);
  };

  const root = calls.enter('sumNumbers', v(0));
  push(1, `Start at the root ${v(0)} with an empty number: walk(${v(0)}, 0)`, `Начинаем с корня ${v(0)} и пустого числа: walk(${v(0)}, 0)`);
  const total = walk(0, 0);
  outer = true;
  calls.back(String(total));
  root.ret = String(total);
  push(
    1,
    `Return ${total}: ${found.join(' + ')} = ${total}`,
    `Возвращаем ${total}: ${found.join(' + ')} = ${total}`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1) ?? null;
  const state = (i: number): CellState =>
    i === top ? 'cur' : view.stack.includes(i) ? 'fr' : view.returned[i] !== undefined ? 'done' : 'new';
  let s = '';
  TREE.vals.forEach((_, i) => {
    for (const j of childrenOf(i)) {
      const kind: EdgeKind = j === view.going || j === top ? 'cur' : view.number[j] !== undefined ? 'tree' : 'new';
      s += link(L, i, j, kind);
    }
  });
  TREE.vals.forEach((x, i) => {
    s += circle(L, i, state(i), x);
    const n = view.number[i];
    if (n !== undefined) s += badge(L, i, String(n));
  });
  const y = L.nodesBottom + 8;
  s += row(lang === 'ru' ? 'числа в листьях' : 'leaf numbers', view.found.map((n): [unknown, CellState] => [n, 'done']), y, {
    x0: 136,
    w: 44,
  });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    view.stack.map((i, k): [unknown, CellState] => [valAt(i), k === view.stack.length - 1 ? 'cur' : 'fr']),
    y + 38,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 136, w: 44 },
  );
  return svg(y + 76, s, `${NUMBERS.join(' + ')} = ${ANSWER}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'sum-root-to-leaf-numbers',
  pattern: 'dfs',
  titleRu: 'Сумма чисел от корня до листьев',
  hook: T('DFS passes number × 10 + val down the tree, and each leaf returns its finished number: O(n).', 'DFS передаёт вниз number × 10 + val, а каждый лист возвращает готовое число — O(n).'),
  retold: T(
    `You get the root of a binary tree whose nodes hold digits from 0 to 9. Each path from the root down to a leaf spells a number: 1 → 4 → 6 is 146. Return the sum of all these numbers. Our tree: 2 with children 7 and 5; 7 has children 3 and 0, and 5 has only a right child 8. The paths spell ${NUMBERS.join(', ')} — the answer is ${ANSWER}.`,
    `Дан корень двоичного дерева, в узлах которого цифры от 0 до 9. Каждый путь от корня вниз до листа записывает число: 1 → 4 → 6 — это 146. Нужно вернуть сумму всех таких чисел. Наше дерево: 2 с потомками 7 и 5; у 7 потомки 3 и 0, у 5 только правый потомок 8. Пути дают ${NUMBERS.join(', ')} — ответ ${ANSWER}.`,
  ),
  example: T(
    'add up the numbers spelled by the root-to-leaf paths: each call appends its digit to the number it got from above and passes it on down.',
    'сложить числа, которые записаны путями от корня до листьев: каждый вызов дописывает свою цифру к числу, полученному сверху, и передаёт его дальше вниз.',
  ),
  why: {
    en: [
      'Appending a digit means number × 10 + val: the digits already there move one place left. So each node gets exactly the number spelled by the path above it, its own digit included.',
      'A number is complete only at a leaf, so only a leaf returns its number. An inner node such as 5 returns just what its children return, and 25 never gets into the sum.',
      'Each call returns the sum of the numbers in its subtree, so the root returns the sum of them all.',
    ],
    ru: [
      'Дописать цифру — это number × 10 + val: уже записанные цифры сдвигаются на разряд влево. Так каждый узел получает ровно то число, которое записано путём над ним, вместе со своей цифрой.',
      'Число готово только в листе, поэтому своё число возвращает только лист. Внутренний узел, как 5, возвращает лишь то, что вернули потомки, и 25 в сумму не попадает.',
      'Каждый вызов возвращает сумму чисел своего поддерева, поэтому корень возвращает сумму всех чисел.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем один раз. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function sumNumbers(root):',
    '    return walk(root, 0)',
    '',
    'function walk(node, number):',
    '    number = number * 10 + node.val',
    '    if node.left is none and node.right is none:',
    '        return number',
    '    total = 0',
    '    for each child of node that is not none:',
    '        total = total + walk(child, number)',
    '    return total',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('on the path, waiting', 'на пути, ждёт')],
    ['cur', T('current call, its number beside it', 'текущий вызов, рядом его число')],
    ['done', T('returned', 'вернул ответ')],
  ],
  // Without recursion, a stack of our own (MAR-286): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/sum-root-to-leaf-numbers.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    if (last?.line !== 1 || got !== String(ANSWER)) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    const leaves = last.view.found as number[];
    return leaves.join() === NUMBERS.join() ? { ok: true } : { ok: false, msg: `leaf numbers ${leaves.join()}, brute force ${NUMBERS.join()}` };
  },
};

export default walkthrough;
