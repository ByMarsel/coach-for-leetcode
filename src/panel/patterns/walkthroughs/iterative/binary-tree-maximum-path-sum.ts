// 124. Binary Tree Maximum Path Sum without recursion (MAR-287), on the same tree as the recursive walkthrough: post-order
// from a stack. A walk with the stack lists every node after its parent; read from the end, every node comes after its
// children, so their best branches down are already in the gain table. 3 sees 7 and 9 on its two sides: best = 19.
import { T, row, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { SIDES, badge, circle, layout, link } from '../tree-drawing.ts';
import type { Kids, Side, Tree } from '../tree-drawing.ts';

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
const kidsOf = (i: number): number[] => SIDES.map((s) => (TREE.kids[i] as Kids)[s]).filter((j): j is number => j !== null);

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
  // The walk fills stack and nodes; the second loop reads nodes from the end and fills gains.
  counting: boolean;
  stack: number[];
  nodes: number[];
  node: number | null;
  // The child pushed on this step.
  pushed: number | null;
  gains: Record<number, number>;
  best: number | null;
  // The path the step weighs, bending at node; and the best one so far.
  bend: number[];
  bestPath: number[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const nodes: number[] = [];
  const gains: Record<number, number> = {};
  // The nodes of the branch gain[i] stands for: i and the better side below, if it pays off.
  const chain: Record<number, number[]> = {};
  let counting = false;
  let node: number | null = null;
  // The variable node keeps its last value between the loops; the drawing lets it go.
  let nodeVar: number | null = null;
  let pushed: number | null = null;
  let best: number | null = null;
  let bend: number[] = [];
  let bestPath: number[] = [];
  let left: number | null = null;
  let right: number | null = null;
  // Which variables the pseudocode has assigned so far.
  let set = 0;
  const list = (ids: readonly number[]): string => show(ids.map(val));
  // In the order they were counted: nodes from the end.
  const table = (): string => `{none: 0${Object.keys(gains).length ? ', ' : ''}${[...nodes]
    .reverse()
    .filter((i) => gains[i] !== undefined)
    .map((i) => `${val(i)}: ${gains[i]}`)
    .join(', ')}}`;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['nodes', set >= 1 ? list(nodes) : '–'],
        ['stack', set >= 2 ? list(stack) : '–'],
        ['node', nodeVar === null ? '–' : String(val(nodeVar))],
        ['best', best === null ? '–' : best === -Infinity ? '-∞' : String(best)],
        ['gain', set >= 3 ? table() : '–'],
        ['left', show(left)],
        ['right', show(right)],
      ],
      cap: T(en, ru),
      view: {
        counting,
        stack: [...stack],
        nodes: [...nodes],
        node,
        pushed,
        gains: { ...gains },
        best: best === null || best === -Infinity ? null : best,
        bend: [...bend],
        bestPath: [...bestPath],
      },
    });
    pushed = null;
  };

  set = 1;
  push(1, 'nodes = []: the walk will list every node here, each one after its parent', 'nodes = []: сюда обход выпишет все узлы, каждый после своего родителя');
  stack.push(0);
  set = 2;
  push(2, `stack = [${val(0)}]: the walk starts from the root`, `stack = [${val(0)}]: обход начинается с корня`);
  for (;;) {
    if (!stack.length) {
      push(3, `The stack is empty: nodes = ${list(nodes)}, every node after its parent`, `Стек пуст: nodes = ${list(nodes)}, каждый узел после своего родителя`);
      break;
    }
    push(3, `The stack is not empty: ${list(stack)}`, `Стек не пуст: ${list(stack)}`);
    const n = stack.pop() as number;
    node = n;
    nodeVar = n;
    push(4, `node = stack.pop(), ${val(n)}`, `node = stack.pop(), ${val(n)}`);
    nodes.push(n);
    push(
      5,
      n === 0 ? `Add ${val(n)} to nodes: the root comes first` : `Add ${val(n)} to nodes: its parent is already there`,
      n === 0 ? `Добавляем ${val(n)} в nodes: корень идёт первым` : `Добавляем ${val(n)} в nodes: его родитель уже там`,
    );
    const kids = kidsOf(n);
    push(
      6,
      kids.length === 2
        ? `${val(n)} has two children, ${val(kids[0] as number)} and ${val(kids[1] as number)}`
        : kids.length === 1
          ? `${val(n)} has one child, ${val(kids[0] as number)}`
          : `${val(n)} has no children: nothing to push`,
      kids.length === 2
        ? `У ${val(n)} два потомка, ${val(kids[0] as number)} и ${val(kids[1] as number)}`
        : kids.length === 1
          ? `У ${val(n)} один потомок, ${val(kids[0] as number)}`
          : `У ${val(n)} нет потомков: класть в стек нечего`,
    );
    for (const c of kids) {
      stack.push(c);
      pushed = c;
      push(7, `Push ${val(c)}: it will go into nodes after its parent ${val(n)}`, `Кладём ${val(c)} в стек: в nodes он попадёт после своего родителя ${val(n)}`);
    }
  }
  best = -Infinity;
  node = null;
  push(8, 'best = -∞: values can be negative, so the first path has to win whatever its sum', 'best = -∞: значения бывают отрицательными, поэтому первый путь должен победить при любой сумме');
  set = 3;
  counting = true;
  push(9, 'gain = {none: 0}: the best branch down from each node goes here; an empty branch adds nothing', 'gain = {none: 0}: сюда пойдёт лучшая ветка вниз от каждого узла; пустая ветка ничего не добавляет');
  for (let k = nodes.length - 1; k >= 0; k--) {
    const i = nodes[k] as number;
    const x = val(i);
    node = i;
    nodeVar = i;
    const kids = kidsOf(i);
    push(
      10,
      k === nodes.length - 1
        ? `From the end of nodes: ${x}. Read from the end, every node comes after its children, so their gains will be ready`
        : kids.length
          ? `Next from the end: ${x}. ${kids.length === 1 ? 'Its child' : 'Its children'} ${kids.map(val).join(' and ')} ${kids.length === 1 ? 'is' : 'are'} counted already`
          : `Next from the end: ${x}, a leaf`,
      k === nodes.length - 1
        ? `С конца nodes: ${x}. С конца каждый узел идёт после своих потомков, поэтому их gain будут готовы`
        : kids.length
          ? `Следующий с конца: ${x}. ${kids.length === 1 ? 'Его потомок' : 'Его потомки'} ${kids.map(val).join(' и ')} уже ${kids.length === 1 ? 'посчитан' : 'посчитаны'}`
          : `Следующий с конца: ${x}, лист`,
    );
    const kept: Record<Side, number[]> = { left: [], right: [] };
    for (const side of SIDES) {
      const line = side === 'left' ? 11 : 12;
      const child = (TREE.kids[i] as Kids)[side];
      const g = child === null ? 0 : (gains[child] as number);
      const k1 = Math.max(g, 0);
      if (side === 'left') left = k1;
      else right = k1;
      if (child !== null && g > 0) kept[side] = chain[child] ?? [];
      const name = child === null ? 'none' : String(val(child));
      push(
        line,
        child === null
          ? `${x} has no ${side} child: ${side} = max(gain[none], 0) = 0`
          : g < 0
            ? `${side} = max(gain[${name}], 0) = max(${g}, 0) = 0: that branch would only lower the sum, so drop it`
            : `${side} = max(gain[${name}], 0) = ${k1}`,
        child === null
          ? `У ${x} нет ${side === 'left' ? 'левого' : 'правого'} потомка: ${side} = max(gain[none], 0) = 0`
          : g < 0
            ? `${side} = max(gain[${name}], 0) = max(${g}, 0) = 0: эта ветка только уменьшит сумму, поэтому отбрасываем её`
            : `${side} = max(gain[${name}], 0) = ${k1}`,
      );
    }
    const l = left ?? 0;
    const r = right ?? 0;
    const through = l + x + r;
    // Read from the bottom of the left side, over the node, down the right side.
    bend = [...kept.left].reverse().concat(i, kept.right);
    const before = best ?? -Infinity;
    const was = before === -Infinity ? '-∞' : String(before);
    const sum = `${l} + ${term(x)} + ${r} = ${through}`;
    const both = l > 0 && r > 0;
    const pathEn = bend.length === 1 ? `${x} alone` : bend.map((j) => val(j)).join(' → ');
    const pathRu = bend.length === 1 ? `только ${x}` : bend.map((j) => val(j)).join(' → ');
    const headEn = both ? `The path ${pathEn} bends at ${x}, taking both sides` : `The best path that tops out at ${x} is ${pathEn}`;
    const headRu = both ? `Путь ${pathRu} поворачивает в ${x} и берёт обе стороны` : `Лучший путь с вершиной в ${x} — ${pathRu}`;
    if (through > before) {
      best = through;
      bestPath = [...bend];
      push(13, `${headEn}: ${sum} > best ${was}, so best = ${through}`, `${headRu}: ${sum} > best ${was}, значит, best = ${through}`);
    } else push(13, `${headEn}: ${sum} ≤ best ${was}, best stays`, `${headRu}: ${sum} ≤ best ${was}, best не меняется`);
    bend = [];
    const up = x + Math.max(l, r);
    const better: Side = r > l ? 'right' : 'left';
    chain[i] = [i, ...kept[better]];
    gains[i] = up;
    const ret = `${term(x)} + max(${l}, ${r}) = ${up}`;
    push(
      14,
      i === 0
        ? `gain[${x}] = ${ret}: one side, as at every node; with no parent above, nobody will read it`
        : both
          ? `But gain[${x}] = ${ret}, one side only: a path that goes on up to the parent cannot fork here`
          : `gain[${x}] = ${ret}: the best branch down from ${x}, for its parent`,
      i === 0
        ? `gain[${x}] = ${ret}: одна сторона, как в каждом узле; родителя нет, и это значение никто не прочтёт`
        : both
          ? `Но gain[${x}] = ${ret}, только одна сторона: путь, который идёт дальше вверх к родителю, здесь не может раздвоиться`
          : `gain[${x}] = ${ret}: лучшая ветка вниз от ${x}, для его родителя`,
    );
  }
  push(10, `Every node is counted: the root ${val(0)} came last`, `Все узлы посчитаны: корень ${val(0)} шёл последним`);
  node = null;
  push(
    15,
    `Return best = ${best}: the path ${bestPath.map((j) => val(j)).join(' → ')}, without the root ${val(0)}`,
    `Возвращаем best = ${best}: путь ${bestPath.map((j) => val(j)).join(' → ')}, без корня ${val(0)}`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  const counted = (i: number): boolean => view.gains[i] !== undefined;
  // A branch that came back negative is dropped by its parent: grey, with a grey arrow into it.
  const dropped = (i: number): boolean => i !== view.node && (view.gains[i] ?? 0) < 0;
  const reached = (i: number): boolean => view.stack.includes(i) || view.nodes.includes(i);
  // The path the step weighs, or else the best one so far.
  const marked = view.bend.length ? view.bend : view.bestPath;
  let s = text(8, 14, `best = ${view.best === null ? '-∞' : view.best}`, 'th', 'start');
  TREE.vals.forEach((_, i) => {
    for (const j of kidsOf(i)) {
      const kind: EdgeKind = view.counting
        ? j === view.node
          ? 'cur'
          : dropped(j)
            ? 'out'
            : counted(j)
              ? 'tree'
              : 'new'
        : j === view.pushed || j === view.node
          ? 'cur'
          : reached(j)
            ? 'tree'
            : 'new';
      s += link(L, i, j, kind);
    }
  });
  TREE.vals.forEach((x, i) => {
    const st: CellState = view.counting
      ? i === view.node
        ? 'cur'
        : marked.includes(i)
          ? 'alt'
          : dropped(i)
            ? 'out'
            : counted(i)
              ? 'done'
              : 'new'
      : i === view.node
        ? 'cur'
        : view.stack.includes(i)
          ? 'fr'
          : view.nodes.includes(i)
            ? 'done'
            : 'new';
    s += circle(L, i, st, x);
    if (counted(i)) s += badge(L, i, `↑${view.gains[i]}`);
  });
  const y = L.nodesBottom + 8;
  // nodes: in the walk, in the order added; then read from the end, the counted ones done.
  s += row(
    'nodes',
    view.nodes.map((i): [number, CellState] => [val(i), i === view.node ? 'cur' : view.counting && !counted(i) ? 'new' : 'done']),
    y,
    { x0: 124, w: 28, gap: 4 },
  );
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [val(i), 'fr']),
    y + 38,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 28, gap: 4 },
  );
  return svg(y + 76, s, `best path ${view.bestPath.map((i) => val(i)).join(', ')}`);
}

const alt: AltRun<View> = {
  example: T(
    'find the path with the largest sum in a tree with negative values, without recursion: list the nodes with a stack, then count them from the end, children before parents, keeping the best branch down from each node in a table.',
    'найти путь с наибольшей суммой в дереве с отрицательными значениями без рекурсии: выписать узлы обходом со стеком, потом считать их с конца, потомков раньше родителей, и хранить лучшую ветку вниз от каждого узла в таблице.',
  ),
  why: {
    en: [
      'The walk adds every node to nodes after its parent. Read from the end, every node comes after its children, so their gains are already in the table when it needs them, just as their calls had returned in the recursive solution.',
      'Each node is tried as the bend of a path: left + node.val + right, where max(…, 0) drops a negative branch and the path simply stops at the node.',
      'gain[node] keeps one side only: a path that goes on up to the parent cannot fork here. The two-sided sum goes into best.',
    ],
    ru: [
      'Обход добавляет каждый узел в nodes после его родителя. С конца каждый узел идёт после своих потомков, поэтому их gain уже в таблице, когда они ему нужны, — как в рекурсии их вызовы уже вернулись.',
      'Каждый узел пробуем в роли вершины пути: left + node.val + right, где max(…, 0) отбрасывает отрицательную ветку, и путь просто заканчивается в узле.',
      'В gain[node] — только одна сторона: путь, который идёт дальше вверх к родителю, здесь не может раздвоиться. Сумма с двумя сторонами идёт в best.',
    ],
  },
  complexity: T(
    'Time O(n): each node is pushed, popped and counted once. Memory O(n): nodes and the gain table hold every node. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): каждый узел один раз кладём в стек, достаём и считаем. Память O(n): в nodes и в таблице gain — каждый узел. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function maxPathSum(root):',
    '    nodes = []         // each node after its parent',
    '    stack = [root]',
    '    while stack is not empty:',
    '        node = stack.pop()',
    '        nodes.add(node)',
    '        for each child of node:',
    '            stack.push(child)',
    '    best = -infinity',
    '    gain = {none: 0}   // best branch down from each node',
    '    for node in nodes, from the end:   // children first',
    '        left = max(gain[node.left], 0)   // no negatives',
    '        right = max(gain[node.right], 0)',
    '        best = max(best, left + node.val + right)',
    '        gain[node] = node.val + max(left, right)',
    '    return best',
  ],
  legend: [
    ['new', T('not reached yet, or its gain not counted yet', 'ещё не дошли или gain ещё не посчитан')],
    ['fr', T('on the stack', 'в стеке')],
    ['cur', T('node', 'node')],
    ['done', T('in nodes; ↑ its gain, once counted', 'в nodes; ↑ его gain, когда посчитан')],
    ['alt', T('the path weighed now, or the best so far', 'путь, который взвешиваем, или лучший пока')],
    ['out', T('a negative branch, dropped', 'отрицательная ветка, отброшена')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.best),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.best;
    if (last?.line !== 15 || got !== ANSWER) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    // The best path is a real path: no node twice, each node next to the one before along an edge, and its sum is the answer.
    const path = last.view.bestPath;
    if (path.length < 1 || new Set(path).size !== path.length) return { ok: false, msg: `best path ${path.join(', ')} repeats a node or is empty` };
    const edge = (a: number, b: number): boolean => kidsOf(a).includes(b) || kidsOf(b).includes(a);
    const cut = path.findIndex((i, k) => k > 0 && !edge(path[k - 1] as number, i));
    if (cut > 0) return { ok: false, msg: `best path: no edge between ${val(path[cut - 1] as number)} and ${val(path[cut] as number)}` };
    const sum = path.reduce((s: number, i: number) => s + val(i), 0);
    if (sum !== ANSWER) return { ok: false, msg: `best path sums to ${sum}` };
    return { ok: true };
  },
};

export default alt;
