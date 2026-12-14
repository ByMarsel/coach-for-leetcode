// 124. Binary Tree Maximum Path Sum, on our own tree: the best path 7 → 3 → 9 bends at 3 and leaves out the root -5.
// 3 updates best with both of its sides, 19, but hands only one side up, 12; the negative -4 and -1 are dropped on the way.
import { T, callStack, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { SIDES, badge, circle, layout, link, nilBox, nilLink, nilOf } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

//          -5
//        /    \
//       3      6
//      / \      \
//     7   9     -1
//        /
//      -4
const TREE: Tree = {
  vals: [-5, 3, 6, 7, 9, -1, -4],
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
const L = layout(TREE);
const val = (i: number): number => TREE.vals[i] as number;
// A value inside a sum: negatives in brackets, 12 + (-5) + 6.
const term = (x: number): string => (x < 0 ? `(${x})` : String(x));

// By brute force: every pair of nodes (a node with itself too) and the one path between them, through their
// lowest common ancestor.
const fromRoot = (to: number): number[] => {
  const walk = (i: number | null, above: number[]): number[] | null => {
    if (i === null) return null;
    const way = [...above, i];
    if (i === to) return way;
    const k = TREE.kids[i] as Kids;
    return walk(k.left, way) ?? walk(k.right, way);
  };
  return walk(0, []) ?? [];
};
const pathSum = (a: number, b: number): number => {
  const wa = fromRoot(a);
  const wb = fromRoot(b);
  let k = 0;
  while (k < wa.length && k < wb.length && wa[k] === wb[k]) k++;
  return [...wa.slice(k - 1), ...wb.slice(k)].reduce((s, i) => s + val(i), 0);
};
const ANSWER = Math.max(...TREE.vals.flatMap((_, a) => TREE.vals.map((__, b) => pathSum(a, b))));

type View = {
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  // What each finished call of gain returned.
  gains: Record<number, number>;
  best: number | null;
  // The path the step looks at, bending at the current node; and the best one so far.
  bend: number[];
  bestPath: number[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  type Me = { i: number; left?: number; right?: number };
  const stack: Me[] = [];
  const seenNil: Nil[] = [];
  const gains: Record<number, number> = {};
  // The nodes of the path each finished call hands up: itself and the better side below, if it pays off.
  const chain: Record<number, number[]> = {};
  let curNil: Nil | null = null;
  let best: number | null = null;
  let bend: number[] = [];
  let bestPath: number[] = [];
  const calls = callStack();
  const shown = (x: number | undefined): string => (x === undefined ? '–' : String(x));
  const push = (line: number, en: string, ru: string): void => {
    const top = curNil ? undefined : stack.at(-1);
    f.push({
      line,
      vars: [
        ['root', String(val(0))],
        ['best', best === null ? '–' : best === -Infinity ? '-∞' : String(best)],
        ['node', curNil ? 'none' : top ? String(val(top.i)) : '–'],
        ['left', shown(top?.left)],
        ['right', shown(top?.right)],
      ],
      cap: T(en, ru),
      view: {
        stack: stack.map((m) => m.i),
        curNil,
        seenNil: [...seenNil],
        gains: { ...gains },
        best: best === null || best === -Infinity ? null : best,
        bend: [...bend],
        bestPath: [...bestPath],
      },
      calls: calls.snapshot(),
    });
  };

  const gain = (i: number | null, from: number, side: Side): number => {
    if (i === null) {
      curNil = nilOf(from, side);
      const c = calls.enter('gain', 'none');
      // The call starts on its check, like every call (MAR-267), then returns.
      push(6, 'node is none: an empty branch adds nothing', 'node — none: пустая ветка ничего не добавляет');
      c.ret = '0';
      push(7, 'Return 0', 'Возвращаем 0');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return 0;
    }
    const me: Me = { i };
    stack.push(me);
    const rec = calls.enter('gain', String(val(i)));
    const x = val(i);
    push(6, `${x} is a node, not none`, `${x} — узел, а не none`);
    const kept: Record<Side, number[]> = { left: [], right: [] };
    for (const side of SIDES) {
      const line = side === 'left' ? 8 : 9;
      const child = (TREE.kids[i] as Kids)[side];
      if (side === 'left')
        push(
          line,
          child === null ? `${x} has no left child: gain(none)` : `The best branch down on the left: gain(${val(child)})`,
          child === null ? `У ${x} нет левого потомка: gain(none)` : `Лучшая ветка вниз слева: gain(${val(child)})`,
        );
      else
        push(
          line,
          child === null ? `${x} has no right child: gain(none)` : `The best branch down on the right: gain(${val(child)})`,
          child === null ? `У ${x} нет правого потомка: gain(none)` : `Лучшая ветка вниз справа: gain(${val(child)})`,
        );
      const g = gain(child, i, side);
      const kept1 = Math.max(g, 0);
      me[side] = kept1;
      if (child !== null && g > 0) kept[side] = chain[child] ?? [];
      calls.back(`${side} = ${kept1}`);
      if (g < 0)
        push(
          line,
          `Back in gain(${x}): gain(${child === null ? 'none' : val(child)}) = ${g} < 0. That branch would only lower the sum, so drop it: ${side} = max(${g}, 0) = 0`,
          `Снова в gain(${x}): gain(${child === null ? 'none' : val(child)}) = ${g} < 0. Эта ветка только уменьшит сумму, поэтому отбрасываем её: ${side} = max(${g}, 0) = 0`,
        );
      else
        push(
          line,
          child === null
            ? `Back in gain(${x}): nothing on that side, ${side} = 0`
            : `Back in gain(${x}): ${side} = max(${g}, 0) = ${kept1}`,
          child === null
            ? `Снова в gain(${x}): с этой стороны ничего, ${side} = 0`
            : `Снова в gain(${x}): ${side} = max(${g}, 0) = ${kept1}`,
        );
    }
    const left = me.left ?? 0;
    const right = me.right ?? 0;
    const through = left + x + right;
    // Read from the bottom of the left side, over the node, down the right side.
    bend = [...kept.left].reverse().concat(i, kept.right);
    const before = best ?? -Infinity;
    const was = before === -Infinity ? '-∞' : String(before);
    const sum = `${left} + ${term(x)} + ${right} = ${through}`;
    const both = left > 0 && right > 0;
    const pathEn = bend.length === 1 ? `${x} alone` : bend.map((k) => val(k)).join(' → ');
    const pathRu = bend.length === 1 ? `только ${x}` : bend.map((k) => val(k)).join(' → ');
    const headEn = both ? `The path ${pathEn} bends at ${x}, taking both sides` : `The best path that tops out at ${x} is ${pathEn}`;
    const headRu = both ? `Путь ${pathRu} поворачивает в ${x} и берёт обе стороны` : `Лучший путь с вершиной в ${x} — ${pathRu}`;
    if (through > before) {
      best = through;
      bestPath = [...bend];
      push(10, `${headEn}: ${sum} > best ${was}, so best = ${through}`, `${headRu}: ${sum} > best ${was}, значит, best = ${through}`);
    } else push(10, `${headEn}: ${sum} ≤ best ${was}, best stays`, `${headRu}: ${sum} ≤ best ${was}, best не меняется`);
    bend = [];
    const up = x + Math.max(left, right);
    const better: Side = right > left ? 'right' : 'left';
    chain[i] = [i, ...kept[better]];
    gains[i] = up;
    rec.ret = String(up);
    const ret = `${term(x)} + max(${left}, ${right}) = ${up}`;
    push(
      11,
      i === 0
        ? `Return ${ret}: one side, as at every node; with no parent above, maxPathSum will not need it`
        : both
          ? `But return only ${ret}: a path that goes on up to the parent cannot fork here, so it takes one side`
          : `Return ${ret}: the best branch down from ${x}`,
      i === 0
        ? `Возвращаем ${ret}: одну сторону, как в каждом узле; родителя нет, и maxPathSum это значение не понадобится`
        : both
          ? `Но возвращаем только ${ret}: путь, который идёт дальше вверх к родителю, здесь не может раздвоиться, поэтому берёт одну сторону`
          : `Возвращаем ${ret}: лучшая ветка вниз от ${x}`,
    );
    stack.pop();
    calls.leave();
    return up;
  };

  const root = calls.enter('maxPathSum', String(val(0)));
  best = -Infinity;
  push(1, 'best = -∞: values can be negative, so the first path has to win whatever its sum', 'best = -∞: значения бывают отрицательными, поэтому первый путь должен победить при любой сумме');
  push(2, `gain(${val(0)}): every call reports the best branch down from its node and updates best on the way`, `gain(${val(0)}): каждый вызов сообщает лучшую ветку вниз от своего узла и по пути обновляет best`);
  const g = gain(0, 0, 'left');
  calls.back(String(g));
  push(
    2,
    `Back in maxPathSum: gain(${val(0)}) = ${g} is not needed; the answer is in best`,
    `Снова в maxPathSum: gain(${val(0)}) = ${g} не нужен, ответ — в best`,
  );
  root.ret = String(best);
  push(
    3,
    `Return best = ${best}: the path ${bestPath.map((k) => val(k)).join(' → ')}, without the root ${val(0)}`,
    `Возвращаем best = ${best}: путь ${bestPath.map((k) => val(k)).join(' → ')}, без корня ${val(0)}`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  // A branch that came back negative is dropped by its parent: grey, with a grey arrow into it.
  const dropped = (i: number): boolean => i !== top && (view.gains[i] ?? 0) < 0;
  const reached = (i: number): boolean => view.stack.includes(i) || view.gains[i] !== undefined;
  // The path the step weighs, or else the best one so far.
  const marked = view.bend.length ? view.bend : view.bestPath;
  let s = text(8, 14, `best = ${view.best === null ? '-∞' : view.best}`, 'th', 'start');
  TREE.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = (TREE.kids[i] as Kids)[side];
      if (j !== null) s += link(L, i, j, j === top ? 'cur' : dropped(j) ? 'out' : reached(j) ? 'tree' : 'new');
      else {
        const nil = nilOf(i, side);
        s += nilLink(L, nil, nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'tree' : 'new');
      }
    }
  });
  for (const nil of L.nils.keys()) s += nilBox(L, nil, nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'done' : 'new');
  TREE.vals.forEach((x, i) => {
    const st: CellState =
      i === top
        ? 'cur'
        : marked.includes(i)
          ? 'alt'
          : view.stack.includes(i)
            ? 'fr'
            : dropped(i)
              ? 'out'
              : view.gains[i] !== undefined
                ? 'done'
                : 'new';
    s += circle(L, i, st, x);
    if (view.gains[i] !== undefined) s += badge(L, i, `↑${view.gains[i]}`);
  });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => val(i)), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    L.bottom + 8,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 116, w: 40 },
  );
  return svg(L.bottom + 46, s, `best path ${view.bestPath.map((i) => val(i)).join(', ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-maximum-path-sum',
  pattern: 'dfs',
  titleRu: 'Максимальная сумма пути в двоичном дереве',
  hook: T('DFS returns the best branch down and tries each node as the bend of a path, dropping negatives: O(n).', 'DFS возвращает лучшую ветку вниз и пробует каждый узел как вершину пути, отбрасывая минусы, — O(n).'),
  retold: T(
    `You get the root of a binary tree whose values can be negative. A path goes from node to node along the edges, visits each node at most once and has at least one node; it does not have to pass through the root. Find the largest sum of values on a path. Our tree: -5 with children 3 and 6; 3 has children 7 and 9; 9 has a left child -4; 6 has a right child -1. The answer is ${ANSWER}: the path 7 → 3 → 9.`,
    `Дан корень двоичного дерева, значения в узлах бывают отрицательными. Путь идёт от узла к узлу по рёбрам, заходит в каждый узел не больше одного раза и содержит хотя бы один узел; через корень он идти не обязан. Нужно найти наибольшую сумму значений на пути. Наше дерево: -5 с потомками 3 и 6; у 3 потомки 7 и 9; у 9 левый потомок -4; у 6 правый потомок -1. Ответ ${ANSWER}: путь 7 → 3 → 9.`,
  ),
  example: T(
    'find the path with the largest sum in a tree with negative values: each call returns the best branch down from its node and updates the best path that bends at it.',
    'найти путь с наибольшей суммой в дереве с отрицательными значениями: каждый вызов возвращает лучшую ветку вниз от своего узла и обновляет лучший путь, который в нём поворачивает.',
  ),
  why: {
    en: [
      'Every path has one highest node, where it bends: it comes up one side and goes down the other. So it is enough to try each node as that bend, with the best branch down on each side.',
      'A branch with a negative sum only makes a path worse, so max(gain, 0) drops it, and the path simply stops at the node.',
      'Up to the parent goes one side only: a path through the parent that came down here cannot fork into both branches. The two-sided sum goes into best instead.',
    ],
    ru: [
      'У каждого пути есть одна самая высокая вершина, где он поворачивает: поднимается с одной стороны и спускается с другой. Поэтому достаточно попробовать каждый узел в роли такой вершины с лучшей веткой вниз с каждой стороны.',
      'Ветка с отрицательной суммой только портит путь, поэтому max(gain, 0) её отбрасывает, и путь просто заканчивается в узле.',
      'Родителю уходит только одна сторона: путь через родителя, который спустился сюда, не может разойтись в обе ветки. Сумма с двумя сторонами идёт в best.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем один раз. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function maxPathSum(root):',
    '    best = -infinity     // shared by every call of gain',
    '    gain(root)',
    '    return best',
    '',
    'function gain(node):',
    '    if node is none:',
    '        return 0',
    '    left = max(gain(node.left), 0)   // drop a negative branch',
    '    right = max(gain(node.right), 0)',
    '    best = max(best, left + node.val + right)',
    '    return node.val + max(left, right)',
  ],
  legend: [
    ['new', T('not visited', 'не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('the path weighed now, or the best so far', 'путь, который взвешиваем, или лучший пока')],
    ['done', T('returned, ↑ its best branch down', 'вернул, ↑ лучшая ветка вниз')],
    ['out', T('a negative branch, dropped', 'отрицательная ветка, отброшена')],
  ],
  // Post-order from a stack, best branches kept in a table, without recursion (MAR-287): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/binary-tree-maximum-path-sum.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    if (got !== String(ANSWER)) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    // The best path is a real path: its sum is the answer.
    const path = last?.view.bestPath ?? [];
    const sum = path.reduce((s: number, i: number) => s + val(i), 0);
    if (sum !== ANSWER || path.length < 1) return { ok: false, msg: `best path sums to ${sum}` };
    return { ok: true };
  },
};

export default walkthrough;
