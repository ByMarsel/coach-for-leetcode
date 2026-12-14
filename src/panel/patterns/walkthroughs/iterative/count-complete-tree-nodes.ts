// 222. Count Complete Tree Nodes without recursion (MAR-287), on the same tree of 12 nodes as the recursive
// walkthrough: one way down from the root. At each node the left edges of its two subtrees give their heights; one of
// the two subtrees is perfect and counted at once, and node goes into the other. Four steps down: 8 + 2 + 1 + 1 = 12.
import { T, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, EdgeKind, Frame, Text } from '../../core.ts';
import { SIDES, at, badge, circle, layout, link, nilBox, nilLink, nilOf, under, valOf } from '../tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from '../tree-drawing.ts';

//              1
//          /       \
//         2         3
//       /   \      /  \
//      4     5    6    7
//     / \   / \   /
//    8   9 10 11 12
// Complete: every level is full except the last, which fills from the left. Values are the nodes' places, level by level.
const N = 12;
const TREE: Tree = {
  vals: Array.from({ length: N }, (_, i) => i + 1),
  kids: Array.from({ length: N }, (_, i): Kids => ({ left: 2 * i + 1 < N ? 2 * i + 1 : null, right: 2 * i + 2 < N ? 2 * i + 2 : null })),
};
const L = layout(TREE);
// On the bottom level the leaves stand close together, so what one added goes under it, not beside it.
const LOWEST = Math.max(...L.pos.map(([, y]) => y));

const kidsOf = (i: number): Kids => TREE.kids[i] as Kids;
const valAt = (i: number): number => TREE.vals[i] as number;
// The nodes down the left edge from i: i, its left child, and so on.
const leftEdge = (i: number | null): number[] => {
  const out: number[] = [];
  for (let j = i; j !== null; j = kidsOf(j).left) out.push(j);
  return out;
};
const subtree = (i: number | null): number[] => (i === null ? [] : [i, ...subtree(kidsOf(i).left), ...subtree(kidsOf(i).right)]);
// By brute force: visit every node and count it.
const ANSWER = subtree(0).length;

// 1 узел, 3 узла, 7 узлов.
const nodesRu = (k: number): string => (k % 10 === 1 && k % 100 !== 11 ? 'узел' : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 12 || k % 100 > 14) ? 'узла' : 'узлов');
const SUP: Record<number, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
const pow = (h: number): string => `2${SUP[h] ?? `^${h}`}`;
const list = (ids: readonly number[]): string => ids.map(valAt).join(', ');
const joinWith = (ids: readonly number[], and: string): string =>
  ids.length < 2 ? list(ids) : `${list(ids.slice(0, -1))} ${and} ${valAt(ids.at(-1) as number)}`;

type View = {
  node: number | null;
  // The empty child node stepped to at the end, drawn as the current none box.
  nodeNil: Nil | null;
  // The left edge the step walks down.
  edge: number[];
  counted: number[];
  // What count grew by at each node node stood on.
  added: Record<number, number>;
  count: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const counted: number[] = [];
  const added: Record<number, number> = {};
  const looked = new Set<number>();
  let node: number | null = null;
  let nodeNil: Nil | null = null;
  let edge: number[] = [];
  let count: number | null = null;
  let hl: number | null = null;
  let hr: number | null = null;
  let started = false;
  // The nodes node stood on, top down.
  const path: number[] = [];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['node', started ? valOf(TREE, node) : '–'],
        ['count', show(count)],
        ['hl', show(hl)],
        ['hr', show(hr)],
      ],
      cap: T(en, ru),
      view: { node, nodeNil, edge: [...edge], counted: [...counted], added: { ...added }, count },
    });
  };
  // Measures the left edge from a child of i, for hl or hr.
  const measure = (i: number, side: Side): number => {
    const c = kidsOf(i)[side];
    edge = leftEdge(c);
    for (const j of edge) looked.add(j);
    return edge.length;
  };
  const edgeText = (i: number, side: Side, h: number, name: string): [string, string] => {
    const c = kidsOf(i)[side];
    const x = valAt(i);
    if (c === null)
      return side === 'left'
        ? [`${x} has no left child: ${name} = 0`, `У ${x} нет левого потомка: ${name} = 0`]
        : [`${x} has no right child: ${name} = 0, the right subtree is empty`, `У ${x} нет правого потомка: ${name} = 0, правое поддерево пустое`];
    const where = T(side === 'left' ? 'the left subtree' : 'the right subtree', side === 'left' ? 'левого поддерева' : 'правого поддерева');
    return h === 1
      ? [`Down the left edge from ${valAt(c)}: just ${valAt(c)}, so ${name} = 1, ${where.en} has one level`, `Вниз по левому краю от ${valAt(c)}: только ${valAt(c)}, значит, ${name} = 1 — у ${where.ru} один уровень`]
      : [`Down the left edge from ${valAt(c)}: ${list(edge)}, so ${name} = ${h}, the height of ${where.en}`, `Вниз по левому краю от ${valAt(c)}: ${list(edge)}, значит, ${name} = ${h} — высота ${where.ru}`];
  };
  // Counts node and its perfect subtree on one side at once.
  const take = (i: number, side: Side, h: number, line: number): void => {
    const inside = subtree(kidsOf(i)[side]);
    const unseen = inside.filter((j) => !looked.has(j)).sort((a, b) => a - b);
    for (const j of [i, ...inside]) if (!counted.includes(j)) counted.push(j);
    const was = count ?? 0;
    count = was + 2 ** h;
    added[i] = 2 ** h;
    edge = [];
    const x = valAt(i);
    const sum = `count = ${was} + ${pow(h)} = ${count}`;
    const what =
      h === 0
        ? T(`only ${x} itself, the ${side} subtree is empty`, `только сам ${x}, ${side === 'left' ? 'левое' : 'правое'} поддерево пустое`)
        : T(
            `the ${pow(h)} − 1 = ${2 ** h - 1} node${h === 1 ? '' : 's'} of the ${side} subtree and ${x} itself`,
            `${pow(h)} − 1 = ${2 ** h - 1} ${nodesRu(2 ** h - 1)} ${side === 'left' ? 'левого' : 'правого'} поддерева и сам ${x}`,
          );
    const skip = unseen.length
      ? T(` ${joinWith(unseen, 'and')} ${unseen.length === 1 ? 'is' : 'are'} never even looked at`, ` На ${joinWith(unseen, 'и')} даже не смотрим`)
      : T('', '');
    push(line, `${sum}: ${what.en}.${skip.en}`.replace(/\.$/, ''), `${sum}: ${what.ru}.${skip.ru}`.replace(/\.$/, ''));
  };
  // node steps to a child: a node, or the empty pointer it finds there.
  const step = (i: number, side: Side, line: number, why: Text): void => {
    const c = kidsOf(i)[side];
    node = c;
    nodeNil = c === null ? nilOf(i, side) : null;
    const x = valAt(i);
    push(
      line,
      c === null ? `node = ${x}.${side}, none: nothing is left to count` : `node = ${x}.${side}, ${valAt(c)}: ${why.en}`,
      c === null ? `node = ${x}.${side}, none: считать больше нечего` : `node = ${x}.${side}, ${valAt(c)}: ${why.ru}`,
    );
  };

  count = 0;
  push(1, 'count = 0', 'count = 0');
  started = true;
  node = 0;
  push(2, `node = root, ${valAt(0)}`, `node = root, ${valAt(0)}`);
  for (;;) {
    if (node === null) {
      push(3, 'node is none: the way down is over', 'node — none: спуск закончен');
      break;
    }
    const i: number = node;
    const x = valAt(i);
    path.push(i);
    push(3, `node is ${x}, not none`, `node — ${x}, не none`);
    hl = measure(i, 'left');
    push(4, ...edgeText(i, 'left', hl, 'hl'));
    hr = measure(i, 'right');
    push(5, ...edgeText(i, 'right', hr, 'hr'));
    edge = [];
    if (hl === hr) {
      push(
        6,
        hl === 0
          ? `hl = hr = 0: ${x} is a leaf, both subtrees are empty`
          : `hl = hr = ${hl}: the last level reaches into the right subtree, so the left subtree's last level is full. It is perfect`,
        hl === 0
          ? `hl = hr = 0: ${x} — лист, оба поддерева пустые`
          : `hl = hr = ${hl}: последний уровень доходит до правого поддерева, значит, в левом последний уровень заполнен. Оно совершенное`,
      );
      take(i, 'left', hl, 7);
      step(i, 'right', 8, T('only its right subtree is left to count', 'осталось посчитать только его правое поддерево'));
    } else {
      push(
        6,
        hr === 0
          ? `hl ${hl} ≠ hr 0: the right subtree is empty, a perfect tree of 0 levels`
          : `hl ${hl} ≠ hr ${hr}: the last level stops inside the left subtree, so the right subtree is full, one level lower. It is perfect`,
        hr === 0
          ? `hl ${hl} ≠ hr 0: правое поддерево пустое — совершенное дерево из 0 уровней`
          : `hl ${hl} ≠ hr ${hr}: последний уровень кончается в левом поддереве, значит, правое заполнено, на уровень ниже. Оно совершенное`,
      );
      take(i, 'right', hr, 10);
      step(i, 'left', 11, T('only its left subtree is left to count', 'осталось посчитать только его левое поддерево'));
    }
  }
  const way = path.map(valAt).join(' → ');
  push(12, `Return count = ${count}: one way down, ${way}, and two left edges on each level`, `Возвращаем count = ${count}: один путь вниз, ${way}, и два левых края на каждом уровне`);
  return f;
}

function render(view: View): string {
  const onEdge = (i: number): boolean => view.edge.includes(i);
  const state = (i: number): CellState => (i === view.node ? 'cur' : onEdge(i) ? 'alt' : view.counted.includes(i) ? 'done' : 'new');
  let s = text(8, 14, `count = ${view.count ?? '–'}`, 'th', 'start');
  TREE.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = kidsOf(i)[side];
      if (j !== null) {
        const kind: EdgeKind = j === view.node ? 'cur' : onEdge(i) && onEdge(j) ? 'alt' : view.counted.includes(j) ? 'tree' : 'new';
        s += link(L, i, j, kind);
      } else if (nilOf(i, side) === view.nodeNil) {
        // Only the empty child node steps to at the end is drawn.
        s += nilLink(L, view.nodeNil, 'cur');
        s += nilBox(L, view.nodeNil, 'cur');
      }
    }
  });
  TREE.vals.forEach((x, i) => {
    s += circle(L, i, state(i), x);
    const a = view.added[i];
    if (a !== undefined) s += at(L, i)[1] === LOWEST ? under(L, i, `+${a}`) : badge(L, i, `+${a}`);
  });
  return svg(L.bottom + 4, s, `${ANSWER} nodes`);
}

const alt: AltRun<View> = {
  example: T(
    'count the nodes of a complete binary tree without recursion: at each node the left edges of its two subtrees show which one is perfect; count it at once and go down into the other.',
    'посчитать узлы полного двоичного дерева без рекурсии: в каждом узле левые края двух поддеревьев показывают, какое из них совершенное; считаем его сразу и спускаемся в другое.',
  ),
  why: {
    en: [
      'The last level fills from the left, so the left edge of a subtree is as long as the subtree is high: hl is the height of the left subtree, hr of the right one.',
      'If hl = hr, the last level reaches into the right subtree, so the left one is perfect: 2^hl − 1 nodes, and with node itself 2^hl. If hr is smaller, the last level stops in the left subtree, and the right one is perfect one level lower: 2^hr with node.',
      'Either way one subtree is counted at once and node goes down into the other, so the loop walks one path from the root to the bottom.',
    ],
    ru: [
      'Последний уровень заполняется слева, поэтому левый край поддерева длиной с его высоту: hl — высота левого поддерева, hr — правого.',
      'Если hl = hr, последний уровень доходит до правого поддерева, и левое — совершенное: 2^hl − 1 узлов, а вместе с самим node — 2^hl. Если hr меньше, последний уровень кончается в левом поддереве, и совершенное — правое, на уровень ниже: 2^hr вместе с node.',
      'В обоих случаях одно поддерево считаем сразу, а node спускается в другое, поэтому цикл проходит один путь от корня до низа.',
    ],
  },
  complexity: T(
    'Time O(log² n): node goes down one path of O(log n) levels, and on each level it walks two left edges of O(log n) nodes. Memory O(1): a few variables, no call stack.',
    'Время O(log² n): node спускается по одному пути из O(log n) уровней, и на каждом уровне проходит два левых края по O(log n) узлов. Память O(1): несколько переменных, без стека вызовов.',
  ),
  code: [
    'function countNodes(root):',
    '    count = 0',
    '    node = root',
    '    while node is not none:',
    '        hl = nodes down the left edge from node.left',
    '        hr = nodes down the left edge from node.right',
    '        if hl == hr:     // the left subtree is perfect',
    '            count = count + 2^hl',
    '            node = node.right',
    '        else:            // the right one is perfect',
    '            count = count + 2^hr',
    '            node = node.left',
    '    return count',
  ],
  legend: [
    ['new', T('not counted yet', 'ещё не посчитан')],
    ['cur', T('node', 'node')],
    ['alt', T('the left edge being walked', 'левый край, по которому идём')],
    ['done', T('counted, +n is what count grew by at node', 'посчитан, +n — на сколько вырос count в node')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.count),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.count;
    if (last?.line !== 12 || got !== ANSWER) return { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
    // Each node is counted once: the perfect subtrees and the nodes on the way down cover the tree without overlap.
    const counted = last.view.counted;
    return counted.length === ANSWER && new Set(counted).size === ANSWER ? { ok: true } : { ok: false, msg: `${counted.length} nodes coloured as counted` };
  },
};

export default alt;
