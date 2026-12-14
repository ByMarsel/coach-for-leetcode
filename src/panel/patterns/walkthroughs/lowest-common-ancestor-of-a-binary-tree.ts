// 236. Lowest Common Ancestor of a Binary Tree, on our own tree: 4 and 7 sit on different sides of 8, so 8 is the
// first call that hears back from both sides and returns itself; 1 above 7 and the root 5 above 8 only pass a node up.
import { T, callStack, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { SIDES, badge, circle, layout, link, nilBox, nilLink, nilOf, valOf } from './tree-drawing.ts';
import type { Kids, Nil, Side, Tree } from './tree-drawing.ts';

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
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  // What each finished call returned: a node's index, or null for none.
  returned: Record<number, number | null>;
};

const v = (i: number | null | undefined): string => valOf(TREE, i);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  type Me = { i: number; left?: number | null; right?: number | null };
  const stack: Me[] = [];
  const seenNil: Nil[] = [];
  const returned: Record<number, number | null> = {};
  let curNil: Nil | null = null;
  const calls = callStack();
  const shown = (x: number | null | undefined): string => (x === undefined ? '–' : v(x));
  const push = (line: number, en: string, ru: string): void => {
    const top = curNil ? undefined : stack.at(-1);
    f.push({
      line,
      vars: [
        ['p', v(P)],
        ['q', v(Q)],
        ['node', curNil ? 'none' : top ? v(top.i) : '–'],
        ['left', shown(top?.left)],
        ['right', shown(top?.right)],
      ],
      cap: T(en, ru),
      view: { stack: stack.map((m) => m.i), curNil, seenNil: [...seenNil], returned: { ...returned } },
      calls: calls.snapshot(),
    });
  };

  const call = (i: number | null, from: number, side: Side): number | null => {
    if (i === null) {
      curNil = nilOf(from, side);
      const c = calls.enter('lca', 'none');
      // The call starts on its check, like every call (MAR-267), then returns.
      push(1, 'node is none: nothing here', 'node — none: здесь ничего нет');
      c.ret = 'none';
      push(2, 'Return none', 'Возвращаем none');
      seenNil.push(curNil);
      curNil = null;
      calls.leave();
      return null;
    }
    const me: Me = { i };
    stack.push(me);
    const rec = calls.enter('lca', v(i));
    const leave = (r: number | null): number | null => {
      returned[i] = r;
      stack.pop();
      calls.leave();
      return r;
    };
    if (i === P || i === Q) {
      const name = i === P ? 'p' : 'q';
      push(1, `${v(i)} is ${name}: one of the two nodes we look for`, `${v(i)} — это ${name}: один из двух искомых узлов`);
      rec.ret = v(i);
      push(
        2,
        `Return ${v(i)} at once: it tells the caller that ${name} is down this way`,
        `Сразу возвращаем ${v(i)}: так вызвавший узнаёт, что ${name} — в этой стороне`,
      );
      return leave(i);
    }
    push(1, `${v(i)} is not none, and it is neither p nor q: search both of its subtrees`, `${v(i)} — не none, и это ни p, ни q: ищем в обоих его поддеревьях`);
    for (const side of SIDES) {
      const line = side === 'left' ? 3 : 4;
      const child = (TREE.kids[i] as Kids)[side];
      if (side === 'left')
        push(
          line,
          child === null ? `${v(i)} has no left child: lca(none)` : `Search the left subtree: lca(${v(child)})`,
          child === null ? `У ${v(i)} нет левого потомка: lca(none)` : `Ищем в левом поддереве: lca(${v(child)})`,
        );
      else
        push(
          line,
          child === null ? `${v(i)} has no right child: lca(none)` : `Search the right subtree: lca(${v(child)})`,
          child === null ? `У ${v(i)} нет правого потомка: lca(none)` : `Ищем в правом поддереве: lca(${v(child)})`,
        );
      const got = call(child, i, side);
      me[side] = got;
      calls.back(`${side} = ${v(got)}`);
      const where = side === 'left' ? T('on the left', 'слева') : T('on the right', 'справа');
      push(
        line,
        got === null ? `Back in lca(${v(i)}): ${side} = none, neither p nor q ${where.en}` : `Back in lca(${v(i)}): ${side} = ${v(got)}, found ${where.en}`,
        got === null ? `Снова в lca(${v(i)}): ${side} = none, ${where.ru} нет ни p, ни q` : `Снова в lca(${v(i)}): ${side} = ${v(got)}, ${where.ru} что-то нашлось`,
      );
    }
    const left = me.left ?? null;
    const right = me.right ?? null;
    if (left !== null && right !== null) {
      push(
        5,
        `left = ${v(left)} and right = ${v(right)}: p is on one side of ${v(i)} and q on the other. No node below ${v(i)} holds both`,
        `left = ${v(left)} и right = ${v(right)}: p с одной стороны от ${v(i)}, а q — с другой. Ни один узел ниже ${v(i)} не держит обоих`,
      );
      rec.ret = v(i);
      push(
        6,
        `Return ${v(i)} itself: it is the lowest common ancestor, and the calls above will only pass it up`,
        `Возвращаем сам ${v(i)}: это и есть наименьший общий предок, вызовы выше будут только передавать его наверх`,
      );
      return leave(i);
    }
    push(
      5,
      left === null && right === null
        ? `Neither side found p or q`
        : `Only the ${left !== null ? 'left' : 'right'} side found something: ${v(i)} is not where p and q split`,
      left === null && right === null
        ? `Ни с одной стороны нет ни p, ни q`
        : `Нашлось только ${left !== null ? 'слева' : 'справа'}: ${v(i)} — не то место, где p и q расходятся`,
    );
    if (left !== null) {
      push(7, `left = ${v(left)} is not none`, `left = ${v(left)} — не none`);
      rec.ret = v(left);
      push(
        8,
        i === 0
          ? `Return ${v(left)}: the answer came up from the left; the right subtree of ${v(i)} had neither p nor q`
          : `Return left = ${v(left)}: pass what was found up`,
        i === 0
          ? `Возвращаем ${v(left)}: ответ пришёл слева; в правом поддереве ${v(i)} не было ни p, ни q`
          : `Возвращаем left = ${v(left)}: передаём найденное наверх`,
      );
      return leave(left);
    }
    push(7, 'left is none', 'left — none');
    rec.ret = v(right);
    push(
      9,
      right === null ? 'Return right = none: nothing in this subtree' : `Return right = ${v(right)}: pass what was found up`,
      right === null ? 'Возвращаем right = none: в этом поддереве ничего нет' : `Возвращаем right = ${v(right)}: передаём найденное наверх`,
    );
    return leave(right);
  };

  call(0, 0, 'left');
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const reached = (i: number): boolean => view.stack.includes(i) || view.returned[i] !== undefined;
  let s = text(8, 14, `p = ${v(P)}, q = ${v(Q)}`, 'th', 'start');
  TREE.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = (TREE.kids[i] as Kids)[side];
      if (j !== null) s += link(L, i, j, j === top ? 'cur' : reached(j) ? 'tree' : 'new');
      else {
        const nil = nilOf(i, side);
        s += nilLink(L, nil, nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'tree' : 'new');
      }
    }
  });
  // An empty child, like a node, goes grey once it has answered none: nothing was found there.
  for (const nil of L.nils.keys()) s += nilBox(L, nil, nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'out' : 'new');
  TREE.vals.forEach((_, i) => {
    const r = view.returned[i];
    const st: CellState =
      i === top
        ? 'cur'
        : r === undefined && (i === P || i === Q)
          ? 'alt'
          : view.stack.includes(i)
            ? 'fr'
            : r === undefined
              ? 'new'
              : r === null
                ? 'out'
                : 'done';
    s += circle(L, i, st, v(i));
    if (r !== undefined && r !== null) s += badge(L, i, `↑${v(r)}`);
  });
  s += row(
    lang === 'ru' ? 'стек вызовов' : 'call stack',
    [...view.stack.map((i) => v(i)), ...(view.curNil ? ['none'] : [])].map((x, k, all): [unknown, CellState] => [
      x,
      k === all.length - 1 ? 'cur' : 'fr',
    ]),
    L.bottom + 8,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 44 },
  );
  return svg(L.bottom + 46, s, `lowest common ancestor of ${v(P)} and ${v(Q)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'lowest-common-ancestor-of-a-binary-tree',
  pattern: 'dfs',
  titleRu: 'Наименьший общий предок в бинарном дереве',
  hook: T('Each call passes up p or q if found; the first node that gets both from its two sides is it: O(n).', 'Каждый вызов возвращает найденный p или q; первый узел, получивший их с обеих сторон, — ответ, O(n).'),
  retold: T(
    `You get the root of a binary tree and two different nodes of it, p and q. Find their lowest common ancestor: the deepest node that has both p and q in its subtree; a node counts as part of its own subtree. Our tree: 5 with children 8 and 2; 8 has children 4 and 1; 1 has a left child 7; 2 has a right child 9. p = ${v(P)}, q = ${v(Q)} — the answer is ${v(ANSWER)}.`,
    `Дан корень двоичного дерева и два разных его узла, p и q. Нужно найти их наименьшего общего предка — самый глубокий узел, в поддереве которого есть и p, и q; узел считается частью своего же поддерева. Наше дерево: 5 с потомками 8 и 2; у 8 потомки 4 и 1; у 1 левый потомок 7; у 2 правый потомок 9. p = ${v(P)}, q = ${v(Q)} — ответ ${v(ANSWER)}.`,
  ),
  example: T(
    `find the lowest node that has both ${v(P)} and ${v(Q)} below it: each call returns p or q if it found one, and the first node that hears back from both sides is the answer.`,
    `найти самый низкий узел, под которым есть и ${v(P)}, и ${v(Q)}: каждый вызов возвращает p или q, если нашёл, а первый узел, которому ответили обе стороны, — ответ.`,
  ),
  why: {
    en: [
      'A call returns none exactly when its subtree holds neither p nor q, so at every node left and right say which sides hold them.',
      'If both sides found something, p and q are split between them, and no node lower down holds both: this node is the lowest. Every call above it hears back from one side only and just passes it up.',
      'If p were above q, the call on p would return p at once without looking below, and that is right: q is somewhere under p, so p is the answer.',
    ],
    ru: [
      'Вызов возвращает none ровно тогда, когда в его поддереве нет ни p, ни q, поэтому в каждом узле left и right говорят, с какой стороны они лежат.',
      'Если что-то нашлось с обеих сторон, p и q разошлись по разным поддеревьям, и ни один узел ниже не держит обоих: этот узел — самый низкий. Каждый вызов выше получает ответ только с одной стороны и просто передаёт его наверх.',
      'Если бы p лежал выше q, вызов на p сразу вернул бы p, не заглядывая ниже, и это верно: q где-то под p, значит, ответ — p.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited at most once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем не больше одного раза. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function lca(node, p, q):',
    '    if node is none or node == p or node == q:',
    '        return node',
    '    left = lca(node.left, p, q)',
    '    right = lca(node.right, p, q)',
    '    if left is not none and right is not none:',
    '        return node     // p and q split here',
    '    if left is not none:',
    '        return left',
    '    return right',
  ],
  legend: [
    ['new', T('not visited', 'не посещён')],
    ['alt', T('p or q, not reached yet', 'p или q, ещё не дошли')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['done', T('returned a node, ↑ which one', 'вернул узел, ↑ какой')],
    ['out', T('returned none: neither p nor q below', 'вернул none: ниже нет ни p, ни q')],
  ],
  // Parents from one walk, then up from p and q, without recursion (MAR-287): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/lowest-common-ancestor-of-a-binary-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return got === v(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${v(ANSWER)}` };
  },
};

export default walkthrough;
