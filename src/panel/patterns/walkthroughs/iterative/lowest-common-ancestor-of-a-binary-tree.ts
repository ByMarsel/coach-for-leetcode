// 236. Lowest Common Ancestor of a Binary Tree without recursion (MAR-287), on the same tree as the recursive
// walkthrough: a walk with a stack records each node's parent and stops once 4 and 7 both have one. Then p climbs from
// 4 to the root and leaves 4, 8, 5 in seen; q climbs from 7 through 1 and stops on 8, the first node already in seen.
import { T, edge, row, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { R, SIDES, at, badge, circle, layout, link, valOf } from '../tree-drawing.ts';
import type { Kids, Tree } from '../tree-drawing.ts';

//          5
//        /   \
//       8     2
//      / \     \
//     4   1     9
//        /
//       7
const TREE: Tree = {
  vals: [5, 8, 2, 4, 1, 7, 9],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: 4 },
    { left: null, right: 6 },
    { left: null, right: null },
    { left: 5, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
// The two nodes we look for, by index: 4 and 7.
const P = 3;
const Q = 5;
const L = layout(TREE);

// By brute force: the nodes on the way from the root to p, and to q; the last node both ways share is the answer.
const ancestors = (to: number): number[] => {
  const walk = (i: number | null, above: number[]): number[] | null => {
    if (i === null) return null;
    const way = [...above, i];
    if (i === to) return way;
    const k = TREE.kids[i] as Kids;
    return walk(k.left, way) ?? walk(k.right, way);
  };
  return walk(0, []) ?? [];
};
const ANSWER = ((): number => {
  const ofQ = new Set(ancestors(Q));
  return ancestors(P).filter((i) => ofQ.has(i)).at(-1) as number;
})();

type View = {
  // parent[i] for the nodes that have one recorded; the root's is null.
  parent: Record<number, number | null>;
  stack: number[];
  // The node popped, whose children get their parent.
  node: number | null;
  // The child whose parent was recorded on this step.
  child: number | null;
  seen: number[];
  // Where p and q point: undefined is none, after p climbed past the root.
  p: number | undefined;
  q: number;
  // Nodes q climbed through that are not in seen.
  passed: number[];
  // The edge, child first, that p or q walked up on this step.
  climbed: [number, number] | null;
  climbing: boolean;
  ret: number | null;
};

const v = (i: number | null | undefined): string => valOf(TREE, i);
const vals = (ids: readonly number[]): string => show(ids.map((i) => TREE.vals[i]));
const kidsOf = (i: number): number[] => SIDES.map((s) => (TREE.kids[i] as Kids)[s]).filter((j): j is number => j !== null);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: Record<number, number | null> = {};
  const stack: number[] = [];
  const seen: number[] = [];
  const passed: number[] = [];
  let node: number | null = null;
  // The variable node keeps the last node popped after the walk; the drawing lets it go.
  let lastPopped: number | null = null;
  let child: number | null = null;
  let p: number | undefined = P;
  let q = Q;
  let climbed: [number, number] | null = null;
  let climbing = false;
  let ret: number | null = null;
  // Which variables the pseudocode has assigned so far.
  let set = 0;
  // The entries in the order they were recorded (an object would list its number keys sorted).
  const recorded: number[] = [];
  const map = (): string => `{${recorded.map((k) => `${v(k)}: ${v(parent[k])}`).join(', ')}}`;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['p', v(p)],
        ['q', v(q)],
        ['parent', set >= 1 ? map() : '–'],
        ['stack', set >= 2 ? vals(stack) : '–'],
        ['node', lastPopped === null ? '–' : v(lastPopped)],
        ['seen', set >= 3 ? `{${seen.map(v).join(', ')}}` : '–'],
      ],
      cap: T(en, ru),
      view: { parent: { ...parent }, stack: [...stack], node, child, seen: [...seen], p, q, passed: [...passed], climbed, climbing, ret },
    });
    child = null;
    climbed = null;
  };
  const has = (i: number): boolean => i in parent;

  parent[0] = null;
  recorded.push(0);
  set = 1;
  push(1, `parent = {${v(0)}: none}: the root ${v(0)} hangs under nothing`, `parent = {${v(0)}: none}: корень ${v(0)} ни под чем не висит`);
  stack.push(0);
  set = 2;
  push(2, `stack = [${v(0)}]: nodes whose children we have not looked at yet`, `stack = [${v(0)}]: узлы, к чьим потомкам мы ещё не заглядывали`);
  for (;;) {
    const missing = [P, Q].filter((i) => !has(i));
    if (!missing.length) {
      push(
        3,
        `${v(P)} and ${v(Q)} both have a parent now: the walk stops, and ${stack.map(v).join(' and ')} never even come${stack.length === 1 ? 's' : ''} off the stack`,
        `У ${v(P)} и ${v(Q)} теперь есть родитель: обход останавливается, а ${stack.map(v).join(' и ')} так и не ${stack.length === 1 ? 'выходит' : 'выходят'} из стека`,
      );
      break;
    }
    push(
      3,
      missing.length === 2
        ? `Neither ${v(P)} nor ${v(Q)} has a parent yet: keep walking`
        : `${v(missing[0])} has no parent yet: keep walking`,
      missing.length === 2 ? `Ни у ${v(P)}, ни у ${v(Q)} ещё нет родителя: идём дальше` : `У ${v(missing[0])} ещё нет родителя: идём дальше`,
    );
    const n = stack.pop() as number;
    node = n;
    lastPopped = n;
    push(4, `node = stack.pop(), ${v(n)}`, `node = stack.pop(), ${v(n)}`);
    const kids = kidsOf(n);
    push(
      5,
      kids.length === 2
        ? `${v(n)} has two children, ${v(kids[0])} and ${v(kids[1])}`
        : kids.length === 1
          ? `${v(n)} has one child, ${v(kids[0])}`
          : `${v(n)} has no children: nothing to record`,
      kids.length === 2
        ? `У ${v(n)} два потомка, ${v(kids[0])} и ${v(kids[1])}`
        : kids.length === 1
          ? `У ${v(n)} один потомок, ${v(kids[0])}`
          : `У ${v(n)} нет потомков: записывать нечего`,
    );
    for (const c of kids) {
      parent[c] = n;
      recorded.push(c);
      child = c;
      push(6, `parent[${v(c)}] = ${v(n)}: ${v(c)} hangs under ${v(n)}`, `parent[${v(c)}] = ${v(n)}: ${v(c)} висит под ${v(n)}`);
      stack.push(c);
      push(7, `Push ${v(c)}: its children are still to look at`, `Кладём ${v(c)} в стек: к его потомкам ещё заглянем`);
    }
  }
  node = null;
  climbing = true;
  set = 3;
  push(8, `seen = {}: it will hold ${v(P)} and every node above it`, `seen = {}: в нём будут ${v(P)} и все узлы над ним`);
  for (;;) {
    if (p === undefined) {
      push(9, `p is none: p went past the root, and seen holds ${seen.map(v).join(', ')}`, `p — none: p поднялся выше корня, и в seen лежат ${seen.map(v).join(', ')}`);
      break;
    }
    const was: number = p;
    push(9, `p is ${v(was)}, not none`, `p — ${v(was)}, не none`);
    seen.push(was);
    push(10, `Add ${v(was)} to seen`, `Добавляем ${v(was)} в seen`);
    const up: number | null = parent[was] ?? null;
    p = up ?? undefined;
    if (up !== null) climbed = [was, up];
    push(
      11,
      up === null ? `p = parent[${v(was)}], none: ${v(was)} is the root` : `p = parent[${v(was)}], ${v(up)}: one level up`,
      up === null ? `p = parent[${v(was)}], none: ${v(was)} — корень` : `p = parent[${v(was)}], ${v(up)}: на уровень выше`,
    );
  }
  for (;;) {
    if (seen.includes(q)) {
      push(
        12,
        `${v(q)} is in seen: it is above ${v(P)} too, and it is the first such node on the way up from ${v(Q)}`,
        `${v(q)} есть в seen: он лежит и над ${v(P)}, и это первый такой узел на пути вверх от ${v(Q)}`,
      );
      break;
    }
    push(
      12,
      q === Q ? `${v(q)} is not in seen: q itself is not above ${v(P)}` : `${v(q)} is not in seen: it is above ${v(Q)} but not above ${v(P)}`,
      q === Q ? `${v(q)} нет в seen: сам q не над ${v(P)}` : `${v(q)} нет в seen: он над ${v(Q)}, но не над ${v(P)}`,
    );
    const was = q;
    passed.push(was);
    q = parent[was] as number;
    climbed = [was, q];
    push(13, `q = parent[${v(was)}], ${v(q)}: one level up`, `q = parent[${v(was)}], ${v(q)}: на уровень выше`);
  }
  ret = q;
  push(
    14,
    `Return q = ${v(q)}: the lowest node with both ${v(P)} and ${v(Q)} below it`,
    `Возвращаем q = ${v(q)}: самый низкий узел, под которым есть и ${v(P)}, и ${v(Q)}`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  const on = (i: number): boolean => view.seen.includes(i);
  let s = text(8, 14, `p = ${v(P)}, q = ${v(Q)}`, 'th', 'start');
  TREE.vals.forEach((_, i) => {
    for (const j of kidsOf(i)) {
      if (!(j in view.parent)) {
        // No parent recorded yet: the plain edge of the tree, with no arrow up.
        s += edge(...at(L, i), ...at(L, j), 'new', { r1: R, r2: R });
        continue;
      }
      const now = (view.climbed?.[0] === j && view.climbed[1] === i) || view.child === j;
      // p's way up is the edges from a node in seen to the next one in seen or to where p is now.
      const kind: EdgeKind = now ? 'cur' : on(j) && (on(i) || i === view.p) ? 'alt' : view.passed.includes(j) ? 'out' : 'tree';
      // parent[j] = i: an arrow from the child up to its parent.
      s += link(L, j, i, kind);
    }
  });
  TREE.vals.forEach((_, i) => {
    const st: CellState = view.climbing
      ? i === view.p || i === view.q
        ? 'cur'
        : on(i)
          ? 'alt'
          : view.passed.includes(i)
            ? 'out'
            : view.stack.includes(i)
              ? 'fr'
              : 'done'
      : i === view.node
        ? 'cur'
        : view.stack.includes(i)
          ? 'fr'
          : i in view.parent
            ? 'done'
            : 'new';
    s += circle(L, i, st, v(i));
    const names = [i === view.p ? 'p' : '', i === view.q ? 'q' : ''].filter(Boolean).join(', ');
    if (view.ret === i) s += badge(L, i, lang === 'ru' ? 'ответ' : 'answer');
    else if (names) s += badge(L, i, names);
  });
  const y = L.nodesBottom + 8;
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((i): [number, CellState] => [TREE.vals[i] as number, 'fr']),
    y,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  s += row('seen', view.seen.map((i): [number, CellState] => [TREE.vals[i] as number, 'alt']), y + 38, { x0: 124, w: 44 });
  return svg(y + 76, s, `lowest common ancestor of ${v(P)} and ${v(Q)}: ${v(ANSWER)}`);
}

const alt: AltRun<View> = {
  example: T(
    `find the lowest node that has both ${v(P)} and ${v(Q)} below it, without recursion: a walk with a stack records each node's parent, then p climbs to the root and q climbs until it meets p's way.`,
    `найти самый низкий узел, под которым есть и ${v(P)}, и ${v(Q)}, без рекурсии: обход со стеком записывает родителя каждого узла, потом p поднимается до корня, а q — пока не встретит путь p.`,
  ),
  why: {
    en: [
      'The walk records where every node it reaches hangs: parent[child] = node. It stops as soon as p and q both have a parent, so the rest of the tree may stay unvisited.',
      'Climbing from p puts p and every node above it into seen. A node counts as above itself, so if q were p itself or above it, q would be in seen at once.',
      'Climbing from q, the first node already in seen is above both p and q, and nothing lower is: every node below it on q\'s way was checked and is not above p.',
    ],
    ru: [
      'Обход записывает, под кем висит каждый узел, до которого дошёл: parent[child] = node. Он останавливается, как только у p и q есть родитель, и остаток дерева может остаться непосещённым.',
      'Подъём от p кладёт в seen сам p и все узлы над ним. Узел считается над самим собой, поэтому если бы q был самим p или выше него, q сразу оказался бы в seen.',
      'При подъёме от q первый узел, который уже есть в seen, лежит и над p, и над q, а ниже такого нет: каждый узел ниже него на пути q проверен и не лежит над p.',
    ],
  },
  complexity: T(
    'Time O(n): the walk records each node\'s parent at most once, and each climb goes up at most h nodes, where h is the height of the tree. Memory O(n): the parent table holds every node the walk reached. No recursion, so a deep tree cannot overflow the call stack.',
    'Время O(n): обход записывает родителя каждого узла не больше одного раза, а каждый подъём проходит не больше h узлов, где h — высота дерева. Память O(n): в таблице parent — каждый узел, до которого дошёл обход. Рекурсии нет, поэтому глубокое дерево не переполнит стек вызовов.',
  ),
  code: [
    'function lca(root, p, q):',
    '    parent = {root: none}',
    '    stack = [root]',
    '    while p not in parent or q not in parent:',
    '        node = stack.pop()',
    '        for each child of node:',
    '            parent[child] = node',
    '            stack.push(child)',
    '    seen = {}          // p and every node above it',
    '    while p is not none:',
    '        seen.add(p)',
    '        p = parent[p]',
    '    while q not in seen:',
    '        q = parent[q]',
    '    return q',
  ],
  legend: [
    ['new', T('no parent recorded yet', 'родитель ещё не записан')],
    ['fr', T('on the stack: its children are still to look at', 'в стеке: к потомкам ещё заглянем')],
    ['cur', T('node, or where p and q point now', 'node или куда сейчас указывают p и q')],
    ['done', T('its parent is recorded: the arrow points up to it', 'родитель записан: стрелка ведёт вверх к нему')],
    ['alt', T('in seen: p or a node above it', 'в seen: p или узел над ним')],
    ['out', T('q passed it: not above p', 'q прошёл его: он не над p')],
  ],
  frames,
  render,
  answer: (fs) => v(fs.at(-1)?.view.ret),
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    return last?.line === 14 && got === ANSWER ? { ok: true } : { ok: false, msg: `returned ${v(got)}, brute force ${v(ANSWER)}` };
  },
};

export default alt;
