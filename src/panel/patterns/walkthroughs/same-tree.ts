// 100. Same Tree, on our own example: both trees hold 5, 8, 6 and 4, and every pair of values compared is equal.
// The difference is in the shape: under 6, one tree has 4 on the left and the other on the right, so the pair
// (4, none) is where false starts, and it goes straight back up without comparing anything else.
import { T, callStack, row, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { R, SIDES, circle, link, nilLink, nilOf } from './tree-drawing.ts';
import type { Kids, Layout, Nil, Tree } from './tree-drawing.ts';

//   p:   5          q:   5
//       / \             / \
//      8   6           8   6
//         /                 \
//        4                   4
const P: Tree = {
  vals: [5, 8, 6, 4],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: null },
    { left: 3, right: null },
    { left: null, right: null },
  ],
};
const Q: Tree = {
  vals: [5, 8, 6, 4],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: null },
    { left: null, right: 3 },
    { left: null, right: null },
  ],
};

// Two trees side by side, each on its own half of the drawing, so the nodes are placed by hand and the none
// boxes are a little narrower than tree-drawing.ts draws them.
const NIL_DX = 19;
const NIL_DY = 44;
const NIL_HALF = 16;
const MID = 176;
const place = (t: Tree, pos: [number, number][]): Layout => {
  const nils = new Map<Nil, [number, number]>();
  const isLeft = t.vals.map(() => false);
  let bottom = 0;
  t.kids.forEach((k, i) => {
    const [x, y] = pos[i] as [number, number];
    bottom = Math.max(bottom, y + R);
    if (k.left !== null) isLeft[k.left] = true;
    for (const side of SIDES)
      if (k[side] === null) {
        nils.set(nilOf(i, side), [x + (side === 'left' ? -NIL_DX : NIL_DX), y + NIL_DY]);
        bottom = Math.max(bottom, y + NIL_DY + 9);
      }
  });
  const nodesBottom = Math.max(...pos.map(([, y]) => y)) + R + 6;
  return { pos, nils, isLeft, bottom: bottom + 6, nodesBottom };
};
const LP = place(P, [[84, 24], [40, 76], [128, 76], [106, 128]]);
const LQ = place(Q, [[256, 24], [212, 76], [300, 76], [322, 128]]);

// A call's argument: a node of its tree, or the empty child it reached.
type At = number | Nil;
type Which = 'p' | 'q';
const isNode = (at: At): at is number => typeof at === 'number';
const name = (t: Tree, at: At): string => (isNode(at) ? String(t.vals[at]) : 'none');
const childAt = (t: Tree, i: number, side: 'left' | 'right'): At => (t.kids[i] as Kids)[side] ?? nilOf(i, side);
const key = (which: Which, at: At): string => `${which}:${at}`;

type View = { stack: [At, At][]; result: Record<string, boolean> };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: [At, At][] = [];
  const result: Record<string, boolean> = {};
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack.at(-1);
    f.push({
      line,
      vars: [
        ['p', top ? name(P, top[0]) : '–'],
        ['q', top ? name(Q, top[1]) : '–'],
      ],
      cap: T(en, ru),
      view: { stack: stack.map(([a, b]): [At, At] => [a, b]), result: { ...result } },
      calls: calls.snapshot(),
    });
  };

  // Returns what the call returns; the caller shows where it lands.
  const call = (a: At, b: At): boolean => {
    stack.push([a, b]);
    const x = name(P, a);
    const y = name(Q, b);
    const me = calls.enter('isSame', `${x}, ${y}`);
    // The answer colours the pair on its return step already.
    const finish = (ok: boolean, line: number, en: string, ru: string): boolean => {
      me.ret = String(ok);
      result[key('p', a)] = ok;
      result[key('q', b)] = ok;
      push(line, en, ru);
      stack.pop();
      calls.leave();
      return ok;
    };
    if (!isNode(a) && !isNode(b)) {
      push(1, 'p and q are both none: two empty subtrees', 'p и q — оба none: два пустых поддерева');
      return finish(true, 2, 'Return true: two empty trees are the same', 'Возвращаем true: два пустых дерева одинаковы');
    }
    push(1, `p is ${x}, q is ${y}: not both none`, `p — ${x}, q — ${y}: не оба none`);
    if (!isNode(a) || !isNode(b)) {
      // In our trees it is q that comes to an empty left child, while its node hangs on the right.
      const parent = isNode(b) ? null : Number(b.split('.')[0]);
      const up = parent === null ? '' : name(Q, parent);
      const there = parent === null ? '' : name(Q, childAt(Q, parent, 'right'));
      push(
        3,
        parent === null
          ? 'Only p is none: one tree has a node here, the other does not'
          : `Only q is none: in p, ${up} has ${x} on its left, in q the left of ${up} is empty — there ${there} hangs on the right`,
        parent === null
          ? 'none только p: в одном дереве здесь узел, в другом — нет'
          : `Только q — none: в p у ${up} слева ${x}, а в q слева от ${up} пусто — там ${there} висит справа`,
      );
      return finish(
        false,
        4,
        'Return false: the values match everywhere so far, but the shapes do not',
        'Возвращаем false: значения пока везде совпадают, а форма — нет',
      );
    }
    push(3, 'Neither is none: compare the values', 'Ни один не none: сравниваем значения');
    push(5, `${x} = ${y}: the values match, go down`, `${x} = ${y}: значения совпали, идём вниз`);
    const la = childAt(P, a, 'left');
    const lb = childAt(Q, b, 'left');
    push(
      7,
      `Compare the left subtrees first: isSame(${name(P, la)}, ${name(Q, lb)})`,
      `Сначала сравниваем левые поддеревья: isSame(${name(P, la)}, ${name(Q, lb)})`,
    );
    const okLeft = call(la, lb);
    calls.back(String(okLeft));
    if (!okLeft) {
      push(
        7,
        `Back in isSame(${x}, ${y}): the left subtrees differ, so not isSame(…) is true`,
        `Снова в isSame(${x}, ${y}): левые поддеревья разные, значит, not isSame(…) — true`,
      );
      const ra = name(P, childAt(P, a, 'right'));
      const rb = name(Q, childAt(Q, b, 'right'));
      return finish(
        false,
        8,
        `Return false: the right subtrees of ${x} (${ra} and ${rb}) are never compared`,
        `Возвращаем false: правые поддеревья ${x} (${ra} и ${rb}) даже не сравниваем`,
      );
    }
    push(7, `Back in isSame(${x}, ${y}): the left subtrees are the same`, `Снова в isSame(${x}, ${y}): левые поддеревья одинаковы`);
    const ra = childAt(P, a, 'right');
    const rb = childAt(Q, b, 'right');
    push(
      9,
      `Return what the right subtrees say: isSame(${name(P, ra)}, ${name(Q, rb)})`,
      `Возвращаем то, что скажут правые поддеревья: isSame(${name(P, ra)}, ${name(Q, rb)})`,
    );
    const okRight = call(ra, rb);
    calls.back(String(okRight));
    const root = stack.length === 1;
    return finish(
      okRight,
      9,
      root
        ? `Back in isSame(${x}, ${y}): the right side returned ${okRight}, so the trees are ${okRight ? 'the same' : 'not the same'}`
        : `Back in isSame(${x}, ${y}): the right side returned ${okRight}, pass it up`,
      root
        ? `Снова в isSame(${x}, ${y}): справа пришло ${okRight}, значит, деревья ${okRight ? 'одинаковы' : 'разные'}`
        : `Снова в isSame(${x}, ${y}): справа пришло ${okRight}, передаём выше`,
    );
  };

  call(0, 0);
  return f;
}

const draw = (t: Tree, l: Layout, which: Which, view: View): string => {
  const col = which === 'p' ? 0 : 1;
  const top = view.stack.at(-1);
  const state = (at: At): CellState => {
    const r = view.result[key(which, at)];
    if (r !== undefined) return r ? 'done' : 'alt';
    if (top && top[col] === at) return 'cur';
    if (view.stack.some((pair) => pair[col] === at)) return 'fr';
    return isNode(at) ? 'new' : 'out';
  };
  const kind = (at: At): EdgeKind => {
    const st = state(at);
    return st === 'cur' ? 'cur' : st === 'new' || st === 'out' ? 'new' : 'tree';
  };
  let s = '';
  t.kids.forEach((k, i) => {
    for (const side of SIDES) {
      const j = k[side];
      s += j === null ? nilLink(l, nilOf(i, side), kind(nilOf(i, side))) : link(l, i, j, kind(j));
    }
  });
  for (const [nil, [x, y]] of l.nils)
    s += `<g class="st-${state(nil)} nil"><rect x="${x - NIL_HALF}" y="${y - 9}" width="${NIL_HALF * 2}" height="18" rx="5"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
  t.vals.forEach((v, i) => (s += circle(l, i, state(i), v)));
  return s;
};

function render(view: View, lang: 'en' | 'ru'): string {
  let s = `<line class="ed-new" x1="${MID}" y1="8" x2="${MID}" y2="${LP.bottom - 4}" stroke-dasharray="3 4"/>`;
  s += text(10, 18, 'p', 'th', 'start') + text(MID + 10, 18, 'q', 'th', 'start');
  s += draw(P, LP, 'p', view) + draw(Q, LQ, 'q', view);
  const y = Math.max(LP.bottom, LQ.bottom) + 6;
  // One column per call of isSame: its p above its q, the running call on the right.
  const cells = (col: 0 | 1, t: Tree): [unknown, CellState][] =>
    view.stack.map((pair, k): [unknown, CellState] => [name(t, pair[col]), k === view.stack.length - 1 ? 'cur' : 'fr']);
  s += text(8, y + 6, lang === 'ru' ? 'стек вызовов isSame, вершина справа' : 'isSame call stack, top on the right', 'ts', 'start');
  s += row('p', cells(0, P), y + 18, { x0: 112, w: 44 });
  s += row('q', cells(1, Q), y + 54, { x0: 112, w: 44 });
  return svg(y + 92, s, 'two trees with the same values, 4 on different sides of 6');
}

// Both trees written out with their empty children: the same string means the same tree.
const write = (t: Tree, i: number | null): string => {
  if (i === null) return '#';
  const k = t.kids[i] as Kids;
  return `${t.vals[i]}(${write(t, k.left)},${write(t, k.right)})`;
};
const ANSWER = write(P, 0) === write(Q, 0);

const walkthrough: Walkthrough<View> = {
  slug: 'same-tree',
  pattern: 'dfs',
  titleRu: 'Одинаковые деревья',
  hook: T('Compare the roots, then the left and the right subtrees; the first false returns at once: O(n).', 'Сравниваем корни, затем левые и правые поддеревья; первый false сразу идёт наверх, O(n).'),
  retold: T(
    `You get the roots of two binary trees, p and q. Say whether they are the same tree: the same shape, with the same value in every matching place. Our trees: both are 5 with children 8 and 6; in p, 6 has a left child 4, in q, 6 has a right child 4 — the answer is ${ANSWER}: the values are the same, but 4 sits on different sides.`,
    `Даны корни двух двоичных деревьев, p и q. Нужно сказать, одинаковы ли они: та же форма и то же значение в каждом соответствующем месте. Наши деревья: оба — 5 с потомками 8 и 6; в p у 6 левый потомок 4, в q у 6 правый потомок 4 — ответ ${ANSWER}: значения те же, но 4 висит с разных сторон.`,
  ),
  example: T(
    'check whether two binary trees are the same: walk both at once and compare them place by place.',
    'проверить, одинаковы ли два двоичных дерева: идём по обоим сразу и сравниваем их место за местом.',
  ),
  why: {
    en: [
      'Two trees are the same exactly when their roots are equal, their left subtrees are the same and their right subtrees are the same, so isSame answers for a pair of nodes from the answers for their pairs of children.',
      'An empty child has to meet an empty child: here every value matches, and only the pair (4, none) under 6 shows that the shapes differ.',
      'The first false goes straight back up through every call, so the rest of both trees is never compared.',
    ],
    ru: [
      'Деревья одинаковы ровно тогда, когда равны корни, одинаковы левые поддеревья и одинаковы правые, поэтому isSame отвечает за пару узлов по ответам для пар их потомков.',
      'Пустой потомок должен встретиться с пустым: здесь все значения совпадают, и только пара (4, none) под 6 показывает, что форма разная.',
      'Первый false сразу поднимается через все вызовы, поэтому остаток обоих деревьев не сравниваем.',
    ],
  },
  complexity: T(
    'Time O(n), where n is the size of the smaller tree: each pair of places is compared at most once. Memory O(h), where h is its height: the call stack holds one path.',
    'Время O(n), где n — размер меньшего дерева: каждую пару мест сравниваем не больше одного раза. Память O(h), где h — его высота: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function isSame(p, q):',
    '    if p is none and q is none:',
    '        return true',
    '    if p is none or q is none:',
    '        return false',
    '    if p.val != q.val:',
    '        return false',
    '    if not isSame(p.left, q.left):',
    '        return false',
    '    return isSame(p.right, q.right)',
  ],
  legend: [
    ['new', T('not compared yet', 'ещё не сравнивали')],
    ['fr', T('pair waiting on the call stack', 'пара ждёт в стеке вызовов')],
    ['cur', T('the pair compared now', 'пара, которую сравниваем')],
    ['done', T('pair returned true', 'пара вернула true')],
    ['alt', T('pair returned false', 'пара вернула false')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  // Without recursion, a stack of our own (MAR-286): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/same-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 9 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
