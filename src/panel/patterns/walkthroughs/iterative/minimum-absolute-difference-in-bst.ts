// 530. Minimum Absolute Difference in BST without recursion (MAR-287), on the same tree as the recursive walkthrough:
// an in-order walk with a stack of our own. Nodes come off the stack sorted, so each one is compared with prev only;
// 24 comes off right after the root 20, and 24 − 20 = 4 is the answer.
import { T, W, row, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { R, at, badge, drawVisit, layout, nilOf, order, valOf } from '../tree-drawing.ts';
import type { Nil, Side, Tree } from '../tree-drawing.ts';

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
  node: number | null;
  // The empty child node stepped to, drawn as the current none box.
  nodeNil: Nil | null;
  stack: number[];
  seenNil: Nil[];
  // Nodes whose value is already in sorted order behind prev, the last of them is prev.
  done: number[];
  // The node compared with prev at this step.
  comparing: number | null;
  best: number | null;
};

const v = (i: number | null): string => valOf(TREE, i);
const vals = (ids: readonly number[]): string => show(ids.map((i) => TREE.vals[i]));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const done: number[] = [];
  const seenNil: Nil[] = [];
  let node: number | null = null;
  let nodeNil: Nil | null = null;
  let comparing: number | null = null;
  let prev: number | null = null;
  let best: number | null = null;
  // Which variables the pseudocode has assigned so far.
  let set = 0;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['node', set >= 4 ? v(node) : '–'],
        ['stack', set >= 1 ? vals(stack) : '–'],
        ['prev', set >= 2 ? (prev === null ? 'none' : String(prev)) : '–'],
        ['best', set >= 3 ? (best === null ? 'infinity' : String(best)) : '–'],
      ],
      cap: T(en, ru),
      view: { node, nodeNil, stack: [...stack], seenNil: [...seenNil], done: [...done], comparing, best },
    });
  };
  // node steps to a child: a node, or the empty pointer it finds there.
  const step = (from: number, side: Side): void => {
    const to = TREE.kids[from]?.[side] ?? null;
    node = to;
    nodeNil = to === null ? nilOf(from, side) : null;
  };
  // The none box node stood on is behind it once node moves off it.
  const leaveNil = (): void => {
    if (nodeNil) seenNil.push(nodeNil);
    nodeNil = null;
  };

  set = 1;
  push(1, 'stack = []: nodes will wait here for their left subtree, as calls waited on the call stack', 'stack = []: здесь узлы будут ждать своё левое поддерево, как вызовы ждали в стеке вызовов');
  set = 2;
  push(2, 'prev = none: no value seen yet', 'prev = none: пока ни одного значения');
  set = 3;
  push(3, 'best = infinity: no gap measured yet', 'best = infinity: ни одной разницы ещё не посчитали');
  set = 4;
  node = 0;
  push(4, `node = root, ${v(0)}`, `node = root, ${v(0)}`);
  for (;;) {
    if (node === null && !stack.length) {
      push(5, 'node is none and the stack is empty: every value is seen', 'node — none, стек пуст: все значения просмотрены');
      break;
    }
    push(
      5,
      node !== null
        ? `node is ${v(node)}: keep going`
        : `node is none, but ${stack.map(v).join(' and ')} still wait${stack.length === 1 ? 's' : ''} on the stack`,
      node !== null ? `node — ${v(node)}: продолжаем` : `node — none, но в стеке ещё ${stack.length === 1 ? 'ждёт' : 'ждут'} ${stack.map(v).join(' и ')}`,
    );
    for (;;) {
      if (node === null) {
        push(6, 'node is none: there is nothing further left', 'node — none: левее идти некуда');
        break;
      }
      const c: number = node;
      push(6, `node is ${v(c)}, not none: go down its left side`, `node — ${v(c)}, не none: спускаемся по левой стороне`);
      stack.push(c);
      push(
        7,
        c === 0
          ? `Push ${v(c)}: the root waits until every smaller value is seen`
          : `Push ${v(c)}: everything in its left subtree is smaller and comes first`,
        c === 0
          ? `Кладём ${v(c)} в стек: корень ждёт, пока не пройдём все меньшие значения`
          : `Кладём ${v(c)} в стек: всё в его левом поддереве меньше и идёт раньше`,
      );
      step(c, 'left');
      push(
        8,
        node === null ? `node = ${v(c)}.left, none: ${v(c)} has no left child` : `node = ${v(c)}.left, ${v(node)}`,
        node === null ? `node = ${v(c)}.left, none: у ${v(c)} нет левого потомка` : `node = ${v(c)}.left, ${v(node)}`,
      );
    }
    leaveNil();
    const c = stack.pop() as number;
    node = c;
    push(
      9,
      done.length
        ? `Pop ${v(c)}: everything smaller than it is seen, so it is next in sorted order`
        : `Pop ${v(c)}: nothing is left of it, so it is the smallest value`,
      done.length
        ? `Достаём ${v(c)}: всё, что меньше него, просмотрено, значит, он следующий по возрастанию`
        : `Достаём ${v(c)}: левее него ничего нет, это наименьшее значение`,
    );
    comparing = c;
    if (prev === null) {
      push(10, `prev is none: ${v(c)} is the smallest value, there is nothing before it to compare with`, `prev — none: ${v(c)} — наименьшее значение, сравнивать его не с чем`);
    } else {
      push(10, `prev is ${prev}, the value right before ${v(c)} in sorted order`, `prev — ${prev}, значение прямо перед ${v(c)} по возрастанию`);
      const gap = (TREE.vals[c] as number) - prev;
      const was = best;
      best = best === null ? gap : Math.min(best, gap);
      const far = c === 5;
      push(
        11,
        far
          ? `${v(c)} − ${prev} = ${gap}: the value right before 24 is the root 20, two levels up, not its parent 31. best = ${best}`
          : was === null
            ? `${v(c)} − ${prev} = ${gap}: the first gap, best = ${best}`
            : gap < was
              ? `${v(c)} − ${prev} = ${gap}, closer than ${was}: best = ${best}`
              : `${v(c)} − ${prev} = ${gap}, not closer than ${was}: best stays ${best}`,
        far
          ? `${v(c)} − ${prev} = ${gap}: перед 24 по возрастанию идёт корень 20 двумя уровнями выше, а не родитель 31. best = ${best}`
          : was === null
            ? `${v(c)} − ${prev} = ${gap}: первая разница, best = ${best}`
            : gap < was
              ? `${v(c)} − ${prev} = ${gap}, меньше, чем ${was}: best = ${best}`
              : `${v(c)} − ${prev} = ${gap}, не меньше, чем ${was}: best остаётся ${best}`,
      );
    }
    comparing = null;
    prev = TREE.vals[c] as number;
    done.push(c);
    push(12, `prev = ${v(c)}: the next value in sorted order is compared with it`, `prev = ${v(c)}: следующее по возрастанию значение сравним с ним`);
    step(c, 'right');
    push(
      13,
      node === null ? `node = ${v(c)}.right, none: ${v(c)} has no right subtree` : `node = ${v(c)}.right, ${v(node)}: now its right subtree, all larger than ${v(c)}`,
      node === null ? `node = ${v(c)}.right, none: правого поддерева у ${v(c)} нет` : `node = ${v(c)}.right, ${v(node)}: теперь его правое поддерево, там всё больше ${v(c)}`,
    );
  }
  leaveNil();
  push(14, `Return best = ${best}: the sorted values are ${show(SORTED)}, and 24 − 20 is the closest pair`, `Возвращаем best = ${best}: по возрастанию значения ${show(SORTED)}, и ближе всех 24 − 20`);
  return f;
}

// prev beside its node, away from the edge from its parent (badge). Beside the outermost nodes, 4 on the left and 31
// on the right, it would run past the drawing's edge, so there it stops at the edge instead. Text is 11px monospace,
// 0.6em a character; at the label's height the circle is narrower than R, so the two do not touch.
const PREV_W = 'prev'.length * 11 * 0.6;
const prevLabel = (i: number): string => {
  const [x, y] = at(L, i);
  if (L.isLeft[i] && x - R - 3 - PREV_W < 2) return text(2, y - R + 3, 'prev', 'th sm', 'start');
  if (!L.isLeft[i] && x + R + 3 + PREV_W > W - 2) return text(W - 2, y - R + 3, 'prev', 'th sm', 'end');
  return badge(L, i, 'prev');
};

function render(view: View, lang: ContentLang): string {
  const prev = view.done.at(-1);
  let s = drawVisit(TREE, L, {
    cur: view.nodeNil ? null : view.node,
    curNil: view.nodeNil,
    waiting: view.stack,
    done: view.done,
    seenNil: view.seenNil,
    alt: view.comparing !== null && prev !== undefined ? [prev] : [],
  });
  if (prev !== undefined) s += prevLabel(prev);
  const sorted: [number, CellState][] = view.done.map((i, k) => [
    TREE.vals[i] as number,
    view.comparing !== null && k === view.done.length - 1 ? 'alt' : 'done',
  ]);
  if (view.comparing !== null) sorted.push([TREE.vals[view.comparing] as number, 'cur']);
  s += row(lang === 'ru' ? 'по порядку' : 'in order', sorted, L.bottom + 8, { x0: 124 });
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    L.bottom + 46,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(L.bottom + 84, s, `in-order with a stack: ${show(SORTED)}`);
}

const alt: AltRun<View> = {
  example: T(
    'the smallest gap between two values of a binary search tree, without recursion: walk it in order with a stack of our own and compare each value with the one before.',
    'наименьшая разница между двумя значениями двоичного дерева поиска без рекурсии: обходим его по возрастанию со своим стеком и сравниваем каждое значение с предыдущим.',
  ),
  why: {
    en: [
      'The inner loop goes down the left side and pushes every node on the way: each one waits on the stack until every smaller value is seen, as its call waited in the recursive solution. So the nodes come off the stack sorted.',
      'In a sorted list the closest pair is always two neighbours, so comparing each value with prev, the one right before it, covers every pair that can win.',
    ],
    ru: [
      'Внутренний цикл спускается по левой стороне и кладёт в стек каждый узел на пути: узел ждёт в стеке, пока не пройдём все меньшие значения, как в рекурсии ждал его вызов. Поэтому узлы выходят из стека по возрастанию.',
      'В отсортированном списке ближе всех всегда два соседа, поэтому сравнений каждого значения с prev — тем, что прямо перед ним, — хватает на все пары, которые могут победить.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed, popped and compared once. Memory O(h), where h is the height of the tree: the stack holds one path down from the root. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел один раз кладём в стек, достаём и сравниваем. Память O(h), где h — высота дерева: в стеке лежит один путь от корня вниз. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function getMinimumDifference(root):',
    '    stack = []',
    '    prev = none',
    '    best = infinity',
    '    node = root',
    '    while node is not none or stack is not empty:',
    '        while node is not none:     // down the left side',
    '            stack.push(node)',
    '            node = node.left',
    '        node = stack.pop()',
    '        if prev is not none:',
    '            best = min(best, node.val - prev)',
    '        prev = node.val',
    '        node = node.right',
    '    return best',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('on the stack, waits for its left subtree', 'в стеке, ждёт своё левое поддерево')],
    ['cur', T('node', 'node')],
    ['alt', T('prev, compared with the node', 'prev, сравниваем с узлом')],
    ['done', T('its value is behind prev', 'его значение уже позади')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.best),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.best;
    return last?.line === 14 && got === ANSWER ? { ok: true } : { ok: false, msg: `best ${got}, brute force ${ANSWER}` };
  },
};

export default alt;
