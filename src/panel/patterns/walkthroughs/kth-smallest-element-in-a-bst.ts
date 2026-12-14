// 230. Kth Smallest Element in a BST, on our own tree with k = 4: in-order with a stack pops the values smallest
// first, so the 4th pop is the answer. It comes while 13 still waits on the stack, and 18 and 25 are never reached.
import { T, row, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { drawVisit, layout, nilOf, order, valOf } from './tree-drawing.ts';
import type { Nil, Tree } from './tree-drawing.ts';

//           13
//         /    \
//        7      18
//       / \       \
//      3   10      25
//         /
//        8
const TREE: Tree = {
  vals: [13, 7, 18, 3, 10, 25, 8],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: 4 },
    { left: null, right: 5 },
    { left: null, right: null },
    { left: 6, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const K = 4;
const L = layout(TREE);
// Brute force: sort every value and take the k-th.
const ANSWER = [...TREE.vals].sort((a, b) => a - b)[K - 1] as number;

type View = { cur: number | null; curNil: Nil | null; stack: number[]; popped: number[]; seenNil: Nil[]; found: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const popped: number[] = [];
  const seenNil: Nil[] = [];
  let cur: number | null = null;
  let curNil: Nil | null = null;
  let k = K;
  let found = false;
  let started = 0;
  const vals = (ids: number[]): string => show(ids.map((i) => TREE.vals[i]));
  const v = (i: number | null): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [['k', String(k)], ['cur', started > 1 ? v(cur) : '–'], ['stack', started > 0 ? vals(stack) : '–']],
      cap: T(en, ru),
      view: { cur, curNil, stack: [...stack], popped: [...popped], seenNil: [...seenNil], found },
    });
  };

  started = 1;
  push(1, `stack = []; we need the ${K}th smallest value`, `stack = []; нужно ${K}-е наименьшее значение`);
  started = 2;
  cur = 0;
  push(2, `cur = root, ${v(cur)}`, `cur = root, ${v(cur)}`);
  for (;;) {
    push(
      3,
      popped.length ? `Next value: ${K - popped.length} more to go` : 'Go for the smallest value first',
      popped.length ? `Следующее значение: осталось ${K - popped.length}` : 'Сначала ищем наименьшее значение',
    );
    for (;;) {
      if (cur === null) {
        push(4, 'cur is none: nothing further left', 'cur — none: левее идти некуда');
        break;
      }
      const c: number = cur;
      push(4, `cur is ${v(c)}, not none: go down its left side`, `cur — ${v(c)}, не none: спускаемся по левой стороне`);
      stack.push(c);
      push(5, `Push ${v(c)}: everything smaller than it is to its left`, `Кладём ${v(c)} в стек: всё, что меньше него, лежит слева`);
      const to = TREE.kids[c]?.left ?? null;
      cur = to;
      curNil = to === null ? nilOf(c, 'left') : null;
      push(
        6,
        to === null ? `cur = ${v(c)}.left, none: nothing is smaller than ${v(c)} in its subtree` : `cur = ${v(c)}.left, ${v(to)}`,
        to === null ? `cur = ${v(c)}.left, none: в его поддереве нет ничего меньше ${v(c)}` : `cur = ${v(c)}.left, ${v(to)}`,
      );
    }
    if (curNil) seenNil.push(curNil);
    curNil = null;
    const c = stack.pop() as number;
    cur = c;
    popped.push(c);
    push(
      7,
      `Pop ${v(c)}: the smallest value not counted yet`,
      `Достаём ${v(c)}: наименьшее из ещё не посчитанных`,
    );
    k -= 1;
    push(
      8,
      `k = ${k}: ${v(c)} is value number ${popped.length} in sorted order`,
      `k = ${k}: ${v(c)} — ${popped.length}-е значение по возрастанию`,
    );
    if (k === 0) {
      found = true;
      push(9, `k is 0: ${v(c)} is the ${K}th smallest`, `k = 0: ${v(c)} — ${K}-е наименьшее`);
      push(
        10,
        `Return ${v(c)}. 13 still waits on the stack, and 18 and 25 are never reached: the walk stops at the ${K}th value`,
        `Возвращаем ${v(c)}. 13 так и ждёт в стеке, а до 18 и 25 мы не дошли: обход кончается на ${K}-м значении`,
      );
      break;
    }
    push(9, `k is ${k}, not 0: keep going`, `k = ${k}, не 0: идём дальше`);
    const to = TREE.kids[c]?.right ?? null;
    cur = to;
    curNil = to === null ? nilOf(c, 'right') : null;
    push(
      11,
      to === null ? `cur = ${v(c)}.right, none: the next value is on the stack` : `cur = ${v(c)}.right, ${v(to)}: the next values are in its right subtree`,
      to === null ? `cur = ${v(c)}.right, none: следующее значение — в стеке` : `cur = ${v(c)}.right, ${v(to)}: следующие значения — в его правом поддереве`,
    );
  }
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawVisit(TREE, L, {
    cur: view.cur,
    curNil: view.curNil,
    waiting: view.stack,
    done: view.popped,
    seenNil: view.seenNil,
    badge: (i) => {
      const n = view.popped.indexOf(i);
      return n < 0 ? null : `#${n + 1}`;
    },
  });
  s += row(
    lang === 'ru' ? 'по порядку' : 'in order',
    view.popped.map((i, n): [number, CellState] => [TREE.vals[i] as number, view.found && n === K - 1 ? 'cur' : 'done']),
    L.bottom + 8,
    { x0: 124 },
  );
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124 },
  );
  return svg(L.bottom + 84, s, `k = ${K}, answer ${ANSWER}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'kth-smallest-element-in-a-bst',
  pattern: 'tree-traversal',
  titleRu: 'Поиск k-го наименьшего элемента в BST',
  hook: T('In-order with a stack pops the values smallest first, so the k-th pop is the answer: O(h + k).', 'Обход in-order со стеком снимает значения по возрастанию, и k-е снятое — ответ, за O(h + k).'),
  retold: T(
    `You get the root of a binary search tree and a number k. Return the k-th smallest value in the tree, counting from 1. Our tree: 13 with children 7 and 18; 7 has children 3 and 10; 10 has a left child, 8; 18 has a right child, 25. k = ${K} — the answer is ${ANSWER}.`,
    `Дан корень двоичного дерева поиска и число k. Нужно вернуть k-е наименьшее значение в дереве, считая с 1. Наше дерево: 13 с потомками 7 и 18; у 7 потомки 3 и 10; у 10 левый потомок 8; у 18 правый потомок 25. k = ${K} — ответ ${ANSWER}.`,
  ),
  example: T(
    `the ${K}th smallest value of a binary search tree: walk it in order with a stack and stop at the ${K}th value.`,
    `${K}-е наименьшее значение двоичного дерева поиска: обходим его по порядку со стеком и останавливаемся на ${K}-м значении.`,
  ),
  why: {
    en: [
      'In a binary search tree, in-order gives the values from smallest to largest, so the k-th value popped is the k-th smallest.',
      'The stack lets the walk stop in the middle: once k reaches 0 we return, and the nodes still waiting or never reached cost nothing.',
    ],
    ru: [
      'В двоичном дереве поиска симметричный обход выдаёт значения от меньшего к большему, поэтому k-е извлечённое значение — k-е наименьшее.',
      'Со стеком обход можно оборвать посередине: как только k дошло до 0, возвращаемся, а узлы, которые ещё ждут или до которых не дошли, ничего не стоят.',
    ],
  },
  complexity: T(
    'Time O(h + k), where h is the height of the tree: one path down to the smallest value, then k pops. Memory O(h): the stack holds one path.',
    'Время O(h + k), где h — высота дерева: один путь вниз до наименьшего значения, потом k извлечений. Память O(h): в стеке лежит один путь.',
  ),
  code: [
    'function kthSmallest(root, k):',
    '    stack = []',
    '    cur = root',
    '    while true:',
    '        while cur is not none:',
    '            stack.push(cur)',
    '            cur = cur.left',
    '        cur = stack.pop()',
    '        k = k - 1',
    '        if k == 0:',
    '            return cur.val',
    '        cur = cur.right',
  ],
  legend: [
    ['new', T('not reached', 'не дошли')],
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('cur', 'cur')],
    ['done', T('counted, #n is its place in sorted order', 'посчитан, #n — его место по возрастанию')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.vars.find(([n]) => n === 'cur')?.[1];
    const inOrder = order(TREE, 'in');
    if (inOrder.join() !== [...inOrder].sort((a, b) => a - b).join()) return { ok: false, msg: 'the tree is not a BST' };
    return last?.line === 10 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
