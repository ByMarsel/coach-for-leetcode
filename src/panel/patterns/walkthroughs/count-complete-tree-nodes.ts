// 222. Count Complete Tree Nodes, on our own tree of 12 nodes: the root's two edges differ (4 and 3 nodes), so it
// counts the long way. Under 2 both edges are 3 nodes long, the subtree is perfect, and 2³ − 1 = 7 comes back at
// once: 9 and 10 are never even looked at.
import { T, callStack, row, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, at, badge, circle, layout, link, nilBox, nilLink, nilOf, under, valOf } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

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
// On the bottom level the leaves stand close together, so what one returned goes under it, not beside it.
const LOWEST = Math.max(...L.pos.map(([, y]) => y));
const ROW_Y = L.nodesBottom + 20;

const kidsOf = (i: number): Kids => TREE.kids[i] as Kids;
const valAt = (i: number): number => TREE.vals[i] as number;
const edgeOf = (i: number, side: Side): number[] => {
  const out: number[] = [];
  for (let j: number | null = i; j !== null; j = kidsOf(j)[side]) out.push(j);
  return out;
};
const subtree = (i: number | null): number[] => (i === null ? [] : [i, ...subtree(kidsOf(i).left), ...subtree(kidsOf(i).right)]);
// By brute force: visit every node and count it.
const ANSWER = subtree(0).length;

const SUP: Record<number, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵' };
const pow = (h: number): string => `2${SUP[h] ?? `^${h}`} − 1`;
const list = (ids: readonly number[]): string => ids.map(valAt).join(', ');
const joinWith = (ids: readonly number[], and: string): string =>
  ids.length < 2 ? list(ids) : `${list(ids.slice(0, -1))} ${and} ${valAt(ids.at(-1) as number)}`;

type View = {
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  // The edge the step walks down, from the current node.
  edge: number[];
  // Nodes counted: by a call that returned, or inside a perfect subtree counted at once.
  counted: number[];
  returned: Record<number, number>;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const seenNil: Nil[] = [];
  const counted: number[] = [];
  const returned: Record<number, number> = {};
  const touched = new Set<number>();
  let curNil: Nil | null = null;
  let edge: number[] = [];
  const live: { i: number | null; hl: number | null; hr: number | null }[] = [];
  const calls = callStack();
  const v = (i: number | null): string => valOf(TREE, i);
  const push = (line: number, en: string, ru: string): void => {
    const top = live.at(-1);
    f.push({
      line,
      vars: [
        ['node', top ? v(top.i) : '–'],
        ['hl', show(top?.hl)],
        ['hr', show(top?.hr)],
      ],
      cap: T(en, ru),
      view: { stack: [...stack], curNil, seenNil: [...seenNil], edge: [...edge], counted: [...counted], returned: { ...returned } },
      calls: calls.snapshot(),
    });
  };

  const count = (i: number | null, nil: Nil): number => {
    if (i === null) {
      curNil = nil;
      live.push({ i: null, hl: null, hr: null });
      const me = calls.enter('countNodes', 'none');
      const parent = v(Number(nil.split('.')[0]));
      push(1, `node is none: ${parent} has no right child`, `node — none: у ${parent} нет правого потомка`);
      me.ret = '0';
      push(2, 'Return 0: an empty tree has no nodes', 'Возвращаем 0: в пустом дереве узлов нет');
      seenNil.push(nil);
      curNil = null;
      live.pop();
      calls.leave();
      return 0;
    }
    stack.push(i);
    const me = { i, hl: null as number | null, hr: null as number | null };
    live.push(me);
    const record = calls.enter('countNodes', v(i));
    const x = valAt(i);
    const leave = (n: number): number => {
      returned[i] = n;
      if (!counted.includes(i)) counted.push(i);
      stack.pop();
      live.pop();
      calls.leave();
      return n;
    };
    push(1, `${x} is a node, not none`, `${x} — узел, а не none`);
    const left = edgeOf(i, 'left');
    for (const j of left) touched.add(j);
    edge = left;
    me.hl = left.length;
    push(
      3,
      left.length === 1 ? `${x} has no left child: hl = 1, just ${x}` : `Down the left edge from ${x}: ${list(left)}, so hl = ${me.hl}`,
      left.length === 1 ? `У ${x} нет левого потомка: hl = 1, только сам ${x}` : `Вниз по левому краю от ${x}: ${list(left)}, значит, hl = ${me.hl}`,
    );
    const right = edgeOf(i, 'right');
    for (const j of right) touched.add(j);
    edge = right;
    me.hr = right.length;
    push(
      4,
      right.length === 1 ? `${x} has no right child: hr = 1, just ${x}` : `Down the right edge from ${x}: ${list(right)}, so hr = ${me.hr}`,
      right.length === 1 ? `У ${x} нет правого потомка: hr = 1, только сам ${x}` : `Вниз по правому краю от ${x}: ${list(right)}, значит, hr = ${me.hr}`,
    );
    edge = [];
    if (me.hl === me.hr) {
      const h = me.hl;
      push(
        5,
        h === 1 ? `hl = hr = 1: ${x} is a leaf, a perfect tree of one level` : `hl = hr = ${h}: both edges end on the same level, so every level under ${x} is full`,
        h === 1 ? `hl = hr = 1: ${x} — лист, совершенное дерево из одного уровня` : `hl = hr = ${h}: оба края кончаются на одном уровне, значит, под ${x} заполнены все уровни`,
      );
      const inside = subtree(i);
      const unseen = inside.filter((j) => !touched.has(j));
      for (const j of inside) if (!counted.includes(j)) counted.push(j);
      const n = 2 ** h - 1;
      record.ret = String(n);
      push(
        6,
        unseen.length
          ? `Return ${pow(h)} = ${n} without going inside: ${joinWith(unseen, 'and')} ${unseen.length === 1 ? 'is' : 'are'} never even looked at`
          : `Return ${pow(h)} = ${n}`,
        unseen.length
          ? `Возвращаем ${pow(h)} = ${n}, не заходя внутрь: на ${joinWith(unseen, 'и')} даже не смотрим`
          : `Возвращаем ${pow(h)} = ${n}`,
      );
      return leave(n);
    }
    push(
      5,
      `hl ${me.hl} ≠ hr ${me.hr}: the last level under ${x} is not full, so count it the long way`,
      `hl ${me.hl} ≠ hr ${me.hr}: последний уровень под ${x} заполнен не до конца, считаем по частям`,
    );
    const lc = kidsOf(i).left;
    const rc = kidsOf(i).right;
    push(
      7,
      `The long way: 1 + countNodes(${v(lc)}) + countNodes(${v(rc)}); first the left subtree`,
      `По частям: 1 + countNodes(${v(lc)}) + countNodes(${v(rc)}); сначала левое поддерево`,
    );
    const a = count(lc, nilOf(i, 'left'));
    calls.back(`1 + ${a} + …`);
    // The step back, then the call on the right on a step of its own (MAR-267).
    push(7, `Back in countNodes(${x}): ${a} on the left`, `Снова в countNodes(${x}): слева ${a}`);
    push(7, `Now the right subtree: countNodes(${v(rc)})`, `Теперь правое поддерево: countNodes(${v(rc)})`);
    const b = count(rc, nilOf(i, 'right'));
    const n = 1 + a + b;
    calls.back(`1 + ${a} + ${b}`);
    push(7, `Back in countNodes(${x}): ${b} on the right`, `Снова в countNodes(${x}): справа ${b}`);
    record.ret = String(n);
    push(
      7,
      i === 0 ? `Return 1 + ${a} + ${b} = ${n}, the whole tree` : `Return 1 + ${a} + ${b} = ${n}`,
      i === 0 ? `Возвращаем 1 + ${a} + ${b} = ${n} — всё дерево` : `Возвращаем 1 + ${a} + ${b} = ${n}`,
    );
    return leave(n);
  };

  count(0, nilOf(0, 'left'));
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const onEdge = (i: number): boolean => view.edge.includes(i);
  const state = (i: number): CellState =>
    i === top ? 'cur' : onEdge(i) ? 'alt' : view.stack.includes(i) ? 'fr' : view.counted.includes(i) ? 'done' : 'new';
  let s = '';
  TREE.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = kidsOf(i)[side];
      if (j !== null) {
        const kind: EdgeKind =
          j === top ? 'cur' : onEdge(i) && onEdge(j) ? 'alt' : view.stack.includes(j) || view.counted.includes(j) ? 'tree' : 'new';
        s += link(L, i, j, kind);
      } else {
        // Only the empty children the run calls on are drawn.
        const nil = nilOf(i, side);
        if (nil !== view.curNil && !view.seenNil.includes(nil)) continue;
        s += nilLink(L, nil, nil === view.curNil ? 'cur' : 'tree');
        s += nilBox(L, nil, nil === view.curNil ? 'cur' : 'done');
      }
    }
  });
  TREE.vals.forEach((x, i) => {
    s += circle(L, i, state(i), x);
    const r = view.returned[i];
    if (r !== undefined) s += at(L, i)[1] === LOWEST ? under(L, i, `↑${r}`) : badge(L, i, `↑${r}`);
  });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => valAt(i)), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    ROW_Y,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(ROW_Y + 38, s, `${ANSWER} nodes`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'count-complete-tree-nodes',
  pattern: 'dfs',
  titleRu: 'Подсчёт узлов полного дерева',
  hook: T('Equal left and right edge heights mean a perfect subtree of 2^h - 1 nodes: O(log² n).', 'Если левый и правый края равны, поддерево совершенное и в нём 2^h - 1 узлов, O(log² n).'),
  retold: T(
    `You get the root of a complete binary tree: every level is full except maybe the last, and the last one is filled from the left. Count its nodes faster than by visiting each one. Our tree has 4 levels: the first three are full, and the last holds 5 nodes out of 8 — the answer is ${ANSWER}.`,
    `Дан корень полного двоичного дерева: все уровни заполнены, кроме, может быть, последнего, а последний заполнен слева. Нужно посчитать узлы быстрее, чем обойдя каждый. В нашем дереве 4 уровня: первые три заполнены, а на последнем 5 узлов из 8 — ответ ${ANSWER}.`,
  ),
  example: T(
    'count the nodes of a complete binary tree: where the left and right edges are the same length, the subtree is perfect and its count is known at once.',
    'посчитать узлы полного двоичного дерева: там, где левый и правый края одной длины, поддерево совершенное, и число узлов в нём известно сразу.',
  ),
  why: {
    en: [
      'In a complete tree the last level fills from the left. If the leftmost and the rightmost paths are the same length, that level is full too, and a perfect tree of h levels has 2^h − 1 nodes.',
      'If they differ, at least one of the two subtrees is perfect, so one of the two calls answers at once from its edges. Only one path down is ever counted the long way.',
    ],
    ru: [
      'В полном дереве последний уровень заполняется слева. Если самый левый и самый правый пути одной длины, то и этот уровень заполнен, а в совершенном дереве из h уровней 2^h − 1 узлов.',
      'Если длины разные, хотя бы одно из двух поддеревьев совершенное, и один из двух вызовов отвечает сразу по своим краям. По частям считаем только вдоль одного пути вниз.',
    ],
  },
  complexity: T(
    'Time O(log² n): the long way goes down one path of O(log n) calls, and each call walks two edges of O(log n) nodes. Memory O(log n) for the call stack.',
    'Время O(log² n): по частям считаем вдоль одного пути из O(log n) вызовов, и каждый вызов проходит два края по O(log n) узлов. Память O(log n) на стек вызовов.',
  ),
  code: [
    'function countNodes(node):',
    '    if node is none:',
    '        return 0',
    '    hl = nodes down the left edge from node',
    '    hr = nodes down the right edge from node',
    '    if hl == hr:',
    '        return 2^hl - 1       // perfect: no need to go inside',
    '    return 1 + countNodes(node.left) + countNodes(node.right)',
  ],
  legend: [
    ['new', T('not counted yet', 'ещё не посчитан')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('the edge being walked', 'край, по которому идём')],
    ['done', T('counted, ↑ what its call returned', 'посчитан, ↑ что вернул его вызов')],
  ],
  // One way down by the heights of the two subtrees, without recursion (MAR-287): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/count-complete-tree-nodes.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 7 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
