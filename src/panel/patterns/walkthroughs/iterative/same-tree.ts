// 100. Same Tree without recursion (MAR-286), on the same two trees as the recursive walkthrough. A stack of our own
// holds the pairs of places still to compare, one node from p and one from q, as the calls of isSame held them. The
// left pair is pushed last, so it is compared first; under 6 the pair (4, none) comes off and the loop returns false
// with (none, 4) still on the stack.
import { T, row, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { R, SIDES, circle, link, nilLink, nilOf } from '../tree-drawing.ts';
import type { Kids, Layout, Nil, Tree } from '../tree-drawing.ts';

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

// The two trees placed by hand, each on its half, as in the recursive walkthrough.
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

// A place in a tree: a node, or the empty child of a node.
type At = number | Nil;
type Pair = [At, At];
const isNode = (at: At): at is number => typeof at === 'number';
const name = (t: Tree, at: At): string => (isNode(at) ? String(t.vals[at]) : 'none');
const childAt = (t: Tree, i: number, side: 'left' | 'right'): At => (t.kids[i] as Kids)[side] ?? nilOf(i, side);
const pair = ([a, b]: Pair): string => `(${name(P, a)}, ${name(Q, b)})`;

type View = {
  stack: Pair[];
  pushed: number;
  // The pair just taken off the stack, and how it ended: equal places, or the first difference.
  cur: Pair | null;
  same: Pair[];
  differ: Pair | null;
  ret: string | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: Pair[] = [];
  const same: Pair[] = [];
  let differ: Pair | null = null;
  let cur: Pair | null = null;
  let pushed = 0;
  let ret: string | null = null;
  let stackSet = false;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['stack', stackSet ? `[${stack.map(pair).join(', ')}]` : '–'],
        ['p', cur ? name(P, cur[0]) : '5'],
        ['q', cur ? name(Q, cur[1]) : '5'],
      ],
      cap: T(en, ru),
      view: { stack: stack.map(([a, b]): Pair => [a, b]), pushed, cur, same: [...same], differ, ret },
    });
    pushed = 0;
  };

  stackSet = true;
  stack.push([0, 0]);
  pushed = 1;
  push(
    1,
    'stack = [(5, 5)]: the pair of roots is the first place to compare, as the first call of isSame got it',
    'stack = [(5, 5)]: пара корней — первое место, которое сравниваем, как его получал первый вызов isSame',
  );
  for (;;) {
    if (!stack.length) {
      push(2, 'The stack is empty: every pair of places matched', 'Стек пуст: все пары мест совпали');
      break;
    }
    push(
      2,
      stack.length === 1 ? 'One pair is still to compare: go on' : `${stack.length} pairs are still to compare: go on`,
      stack.length === 1 ? 'Сравнить осталась одна пара: продолжаем' : `Сравнить осталось пар: ${stack.length}, продолжаем`,
    );
    if (cur && !differ) same.push(cur);
    const top = stack.pop() as Pair;
    cur = top;
    const [a, b] = top;
    const x = name(P, a);
    const y = name(Q, b);
    push(3, `Pop ${pair(top)}: p is ${x}, q is ${y}`, `Снимаем ${pair(top)}: p — ${x}, q — ${y}`);
    if (!isNode(a) && !isNode(b)) {
      push(4, 'Both are none: two empty places are the same', 'Оба none: два пустых места одинаковы');
      push(5, 'Nothing hangs under them: take the next pair', 'Под ними ничего нет: берём следующую пару');
      continue;
    }
    push(4, 'Not both none', 'Не оба none');
    if (!isNode(a) || !isNode(b)) {
      const parent = isNode(b) ? null : Number(b.split('.')[0]);
      const up = parent === null ? '' : name(Q, parent);
      push(
        6,
        parent === null
          ? 'Only p is none: one tree has a node here, the other does not'
          : `Only q is none: in p, ${up} has ${x} on its left, in q the left of ${up} is empty — there 4 hangs on the right`,
        parent === null
          ? 'none только p: в одном дереве здесь узел, в другом — нет'
          : `Только q — none: в p у ${up} слева ${x}, а в q слева от ${up} пусто — там 4 висит справа`,
      );
      differ = top;
      ret = 'false';
      push(
        7,
        `Return false: every value matched, but the shapes do not. ${stack.map(pair).join(', ')} stays on the stack, never compared`,
        `Возвращаем false: все значения совпали, а форма — нет. ${stack.map(pair).join(', ')} так и остаётся в стеке, её не сравниваем`,
      );
      return f;
    }
    push(6, 'Neither is none', 'Ни один не none');
    push(8, `${x} = ${y}: the values match`, `${x} = ${y}: значения совпали`);
    const ra = childAt(P, a, 'right');
    const rb = childAt(Q, b, 'right');
    stack.push([ra, rb]);
    pushed = 1;
    push(
      10,
      `Push the right children (${name(P, ra)}, ${name(Q, rb)}): they wait under the left ones`,
      `Кладём правых потомков (${name(P, ra)}, ${name(Q, rb)}): они подождут под левыми`,
    );
    const la = childAt(P, a, 'left');
    const lb = childAt(Q, b, 'left');
    stack.push([la, lb]);
    pushed = 1;
    push(
      11,
      `Push the left children (${name(P, la)}, ${name(Q, lb)}): on top, so compared next, as the recursion compares the left side first`,
      `Кладём левых потомков (${name(P, la)}, ${name(Q, lb)}): они сверху, их сравним следующими, как и рекурсия сначала сравнивает левую сторону`,
    );
  }
  if (cur) same.push(cur);
  cur = null;
  ret = 'true';
  push(12, 'Return true: every pair of places matched', 'Возвращаем true: все пары мест совпали');
  return f;
}

// One tree: a place is cur when its pair is just off the stack, fr while its pair waits, done once its pair matched,
// alt where the trees differ.
const draw = (t: Tree, l: Layout, col: 0 | 1, view: View): string => {
  const state = (at: At): CellState => {
    if (view.differ?.[col] === at) return 'alt';
    if (view.cur?.[col] === at) return 'cur';
    if (view.stack.some((pr) => pr[col] === at)) return 'fr';
    if (view.same.some((pr) => pr[col] === at)) return 'done';
    return isNode(at) ? 'new' : 'out';
  };
  const kind = (at: At): EdgeKind => {
    const st = state(at);
    return st === 'cur' || st === 'alt' ? 'cur' : st === 'new' || st === 'out' ? 'new' : 'tree';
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

function render(view: View, lang: ContentLang): string {
  let s = `<line class="ed-new" x1="${MID}" y1="8" x2="${MID}" y2="${LP.bottom - 4}" stroke-dasharray="3 4"/>`;
  s += text(10, 18, 'p', 'th', 'start') + text(MID + 10, 18, 'q', 'th', 'start');
  s += draw(P, LP, 0, view) + draw(Q, LQ, 1, view);
  const y = Math.max(LP.bottom, LQ.bottom) + 6;
  // One column per pair on the stack: its p above its q, the top on the right.
  const cells = (col: 0 | 1, t: Tree): [unknown, CellState][] =>
    view.stack.map((pr, k): [unknown, CellState] => [name(t, pr[col]), k >= view.stack.length - view.pushed ? 'cur' : 'fr']);
  s += text(8, y + 6, lang === 'ru' ? 'стек пар, вершина справа' : 'stack of pairs, top on the right', 'ts', 'start');
  s += row('p', cells(0, P), y + 18, { x0: 112, w: 44 });
  s += row('q', cells(1, Q), y + 54, { x0: 112, w: 44 });
  return svg(y + 92, s, 'two trees compared pair by pair with a stack');
}

// Both trees written out with their empty children: the same string means the same tree.
const write = (t: Tree, i: number | null): string => {
  if (i === null) return '#';
  const k = t.kids[i] as Kids;
  return `${t.vals[i]}(${write(t, k.left)},${write(t, k.right)})`;
};
const ANSWER = write(P, 0) === write(Q, 0);

const alt: AltRun<View> = {
  example: T(
    'check whether two binary trees are the same without recursion: a stack of our own holds the pairs of places still to compare.',
    'проверить, одинаковы ли два двоичных дерева, без рекурсии: свой стек хранит пары мест, которые ещё предстоит сравнить.',
  ),
  why: {
    en: [
      'Each pair on the stack is the same piece of work as one call of isSame: two places, one in each tree, that must both be empty or hold equal values.',
      'A matched pair pushes its right children, then its left ones, so the left pair comes off first and the trees are compared in the same order as the recursion compares them.',
      'The first pair that differs returns false at once: no calls have to pass it up, and the pairs left on the stack are never looked at.',
    ],
    ru: [
      'Каждая пара в стеке — та же работа, что один вызов isSame: два места, по одному в каждом дереве, которые должны быть оба пустыми или хранить равные значения.',
      'Совпавшая пара кладёт своих правых потомков, потом левых, поэтому левая пара снимается первой, и деревья сравниваются в том же порядке, что и в рекурсии.',
      'Первая несовпавшая пара сразу возвращает false: передавать его через вызовы не нужно, а пары, оставшиеся в стеке, мы не смотрим.',
    ],
  },
  complexity: T(
    'Time O(n), where n is the size of the smaller tree: each pair of places is pushed and popped at most once. Memory O(h), where h is its height: the stack holds the right pairs waiting along one path.',
    'Время O(n), где n — размер меньшего дерева: каждую пару мест кладём и снимаем не больше одного раза. Память O(h), где h — его высота: в стеке ждут правые пары вдоль одного пути.',
  ),
  code: [
    'function isSame(p, q):',
    '    stack = [(p, q)]',
    '    while stack is not empty:',
    '        p, q = stack.pop()',
    '        if p is none and q is none:',
    '            continue',
    '        if p is none or q is none:',
    '            return false',
    '        if p.val != q.val:',
    '            return false',
    '        stack.push((p.right, q.right))',
    '        stack.push((p.left, q.left))',
    '    return true',
  ],
  legend: [
    ['new', T('not compared yet', 'ещё не сравнивали')],
    ['fr', T('pair waiting on the stack', 'пара ждёт в стеке')],
    ['cur', T('the pair taken off the stack, a pair just pushed', 'пара, снятая со стека, только что положенная пара')],
    ['done', T('pair matched', 'пара совпала')],
    ['alt', T('where the trees differ', 'где деревья различаются')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    const line = ANSWER ? 12 : 7;
    return last?.line === line && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got} on line ${(last?.line ?? -1) + 1}, brute force ${ANSWER}` };
  },
};

export default alt;
