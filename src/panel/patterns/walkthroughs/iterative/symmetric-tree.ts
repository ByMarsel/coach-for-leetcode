// 101. Symmetric Tree without recursion (MAR-286), on the same tree as the recursive walkthrough. A stack of our own
// holds the pairs that must mirror each other, as the calls of mirror held them. A matched pair pushes its inner pair
// first and its outer pair last, so the outer 5s are compared first, as in the recursion; then 7 and 9 by the middle
// come off and the loop returns false.
import { T, row, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { SIDES, circle, layout, link, nilBox, nilLink, nilOf } from '../tree-drawing.ts';
import type { Kids, Nil, Tree } from '../tree-drawing.ts';

//          8
//       /     \
//      6       6
//     / \     / \
//    5   7   9   5
const TREE: Tree = {
  vals: [8, 6, 6, 5, 7, 9, 5],
  kids: [
    { left: 1, right: 2 },
    { left: 3, right: 4 },
    { left: 5, right: 6 },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const L = layout(TREE);
const MID = L.pos[0]?.[0] ?? 180;

// A place in the tree: a node, or the empty child of a node.
type At = number | Nil;
type Pair = [At, At];
const isNode = (at: At): at is number => typeof at === 'number';
const name = (at: At): string => (isNode(at) ? String(TREE.vals[at]) : 'none');
const childAt = (i: number, side: 'left' | 'right'): At => (TREE.kids[i] as Kids)[side] ?? nilOf(i, side);
const pair = ([a, b]: Pair): string => `(${name(a)}, ${name(b)})`;

type View = {
  stack: Pair[];
  pushed: number;
  cur: Pair | null;
  // Pairs that mirrored each other, and the first pair that did not.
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
        ['root', name(0)],
        ['stack', stackSet ? `[${stack.map(pair).join(', ')}]` : '–'],
        ['a', cur ? name(cur[0]) : '–'],
        ['b', cur ? name(cur[1]) : '–'],
      ],
      cap: T(en, ru),
      view: { stack: stack.map(([a, b]): Pair => [a, b]), pushed, cur, same: [...same], differ, ret },
    });
    pushed = 0;
  };

  stackSet = true;
  stack.push([childAt(0, 'left'), childAt(0, 'right')]);
  pushed = 1;
  push(
    1,
    'Fold the tree along the middle: stack = [(6, 6)], the two halves under 8 are the first pair that must mirror each other',
    'Сгибаем дерево по середине: stack = [(6, 6)], две половины под 8 — первая пара, которая должна быть зеркальной',
  );
  for (;;) {
    if (!stack.length) {
      push(2, 'The stack is empty: every pair mirrored', 'Стек пуст: все пары зеркальны');
      break;
    }
    push(
      2,
      stack.length === 1 ? 'One pair is still to check: go on' : `${stack.length} pairs are still to check: go on`,
      stack.length === 1 ? 'Проверить осталась одна пара: продолжаем' : `Проверить осталось пар: ${stack.length}, продолжаем`,
    );
    if (cur && !differ) same.push(cur);
    const top = stack.pop() as Pair;
    cur = top;
    const [a, b] = top;
    const x = name(a);
    const y = name(b);
    const outer = isNode(a) && isNode(b) && TREE.vals[a] === 5;
    const inner = isNode(a) && isNode(b) && a === 4;
    push(
      3,
      outer
        ? `Pop ${pair(top)}: the outer pair, 5 on the far left and 5 on the far right`
        : inner
          ? `Pop ${pair(top)}: the inner pair, the two nodes next to the middle`
          : `Pop ${pair(top)}: a is ${x}, b is ${y}`,
      outer
        ? `Снимаем ${pair(top)}: внешняя пара, 5 с левого края и 5 с правого`
        : inner
          ? `Снимаем ${pair(top)}: внутренняя пара, два узла у середины`
          : `Снимаем ${pair(top)}: a — ${x}, b — ${y}`,
    );
    if (!isNode(a) && !isNode(b)) {
      push(4, 'Both are none: two empty sides mirror each other', 'Оба none: две пустые стороны зеркальны');
      push(5, 'Nothing hangs under them: take the next pair', 'Под ними ничего нет: берём следующую пару');
      continue;
    }
    push(4, 'Not both none', 'Не оба none');
    if (!isNode(a) || !isNode(b) || TREE.vals[a] !== TREE.vals[b]) {
      push(
        6,
        inner
          ? `${x} ≠ ${y}: the two nodes next to the middle differ, though the outer pair matched`
          : !isNode(a) || !isNode(b)
            ? 'Only one side is empty: they cannot mirror each other'
            : `${x} ≠ ${y}: the values differ`,
        inner
          ? `${x} ≠ ${y}: два узла у середины разные, хотя внешняя пара совпала`
          : !isNode(a) || !isNode(b)
            ? 'Пуста только одна сторона: зеркальными они быть не могут'
            : `${x} ≠ ${y}: значения разные`,
      );
      differ = top;
      ret = 'false';
      push(
        7,
        stack.length
          ? `Return false: the tree is not symmetric. ${stack.map(pair).join(', ')} stays on the stack, never checked`
          : 'Return false: the outer 5s matched, but 7 and 9 by the middle did not, so the tree is not symmetric',
        stack.length
          ? `Возвращаем false: дерево не симметрично. ${stack.map(pair).join(', ')} так и остаётся в стеке, её не проверяем`
          : 'Возвращаем false: внешние пятёрки совпали, а 7 и 9 у середины — нет, значит, дерево не симметрично',
      );
      return f;
    }
    push(6, `Neither is none, and ${x} = ${y}`, `Ни один не none, и ${x} = ${y}`);
    const ia = childAt(a, 'right');
    const ib = childAt(b, 'left');
    stack.push([ia, ib]);
    pushed = 1;
    push(
      8,
      `Push the inner pair, a.right with b.left: (${name(ia)}, ${name(ib)}). It waits under the outer one`,
      `Кладём внутреннюю пару, a.right с b.left: (${name(ia)}, ${name(ib)}). Она подождёт под внешней`,
    );
    const oa = childAt(a, 'left');
    const ob = childAt(b, 'right');
    stack.push([oa, ob]);
    pushed = 1;
    push(
      9,
      isNode(oa) && isNode(ob)
        ? `Push the outer pair, a.left with b.right: (${name(oa)}, ${name(ob)}), ${name(oa)} on the far left with ${name(ob)} on the far right — not with the ${name(ib)} right across. It is on top, so it goes first, as in the recursion`
        : `Push the outer pair, a.left with b.right: (${name(oa)}, ${name(ob)}). It is on top, so it goes first`,
      isNode(oa) && isNode(ob)
        ? `Кладём внешнюю пару, a.left с b.right: (${name(oa)}, ${name(ob)}), ${name(oa)} с левого края с ${name(ob)} с правого — а не с ${name(ib)} напротив. Она сверху, её проверим первой, как и рекурсия`
        : `Кладём внешнюю пару, a.left с b.right: (${name(oa)}, ${name(ob)}). Она сверху, её проверим первой`,
    );
  }
  if (cur) same.push(cur);
  cur = null;
  ret = 'true';
  push(10, 'Return true: the two halves mirror each other, so the tree is symmetric', 'Возвращаем true: половины зеркальны, значит, дерево симметрично');
  return f;
}

function render(view: View, lang: ContentLang): string {
  const inPair = (pr: Pair | null, at: At): boolean => pr !== null && (pr[0] === at || pr[1] === at);
  const state = (at: At): CellState => {
    if (inPair(view.differ, at)) return 'alt';
    if (inPair(view.cur, at)) return 'cur';
    if (view.stack.some((pr) => inPair(pr, at))) return 'fr';
    if (view.same.some((pr) => inPair(pr, at))) return 'done';
    // The root is in no pair: the loop starts under it.
    if (at === 0) return 'done';
    return isNode(at) ? 'new' : 'out';
  };
  const kind = (at: At): EdgeKind => {
    const st = state(at);
    return st === 'cur' || st === 'alt' ? 'cur' : st === 'new' || st === 'out' ? 'new' : 'tree';
  };
  // The fold line the pairs mirror across.
  let s = `<line class="ed-new" x1="${MID}" y1="${(L.pos[0]?.[1] ?? 24) + 22}" x2="${MID}" y2="${L.bottom}" stroke-dasharray="3 4"/>`;
  TREE.kids.forEach((k, i) => {
    for (const side of SIDES) {
      const j = k[side];
      s += j === null ? nilLink(L, nilOf(i, side), kind(nilOf(i, side))) : link(L, i, j, kind(j));
    }
  });
  for (const nil of L.nils.keys()) s += nilBox(L, nil, state(nil));
  TREE.vals.forEach((v, i) => (s += circle(L, i, state(i), v)));
  const y = L.bottom + 4;
  // One column per pair on the stack: its a above its b, the top on the right.
  const cells = (col: 0 | 1): [unknown, CellState][] =>
    view.stack.map((pr, k): [unknown, CellState] => [name(pr[col]), k >= view.stack.length - view.pushed ? 'cur' : 'fr']);
  s += text(8, y + 6, lang === 'ru' ? 'стек пар, вершина справа' : 'stack of pairs, top on the right', 'ts', 'start');
  s += row(lang === 'ru' ? 'a, слева' : 'a, left', cells(0), y + 18, { x0: 112, w: 44 });
  s += row(lang === 'ru' ? 'b, справа' : 'b, right', cells(1), y + 54, { x0: 112, w: 44 });
  return svg(y + 92, s, 'a tree folded along the middle, pairs on a stack');
}

// The definition by brute force: the left half written out equals the right half written out mirrored.
const write = (i: number | null, flip: boolean): string => {
  if (i === null) return '#';
  const k = TREE.kids[i] as Kids;
  const [first, second] = flip ? [k.right, k.left] : [k.left, k.right];
  return `${TREE.vals[i]}(${write(first, flip)},${write(second, flip)})`;
};
const ANSWER = write(TREE.kids[0]?.left ?? null, false) === write(TREE.kids[0]?.right ?? null, true);

const alt: AltRun<View> = {
  example: T(
    'check whether a binary tree is a mirror image of itself without recursion: a stack of our own holds the pairs that must mirror each other.',
    'проверить, зеркально ли двоичное дерево само себе, без рекурсии: свой стек хранит пары, которые должны быть зеркальными.',
  ),
  why: {
    en: [
      'Each pair on the stack is the same piece of work as one call of mirror: two sides that must both be empty or hold equal values, with their children mirroring crosswise.',
      'A matched pair pushes the inner pair, a.right with b.left, and then the outer one, a.left with b.right. The outer pair is on top, so the pairs are checked in the same order as the recursion checks them.',
      'The first pair that differs returns false at once, and the pairs left on the stack are never looked at.',
    ],
    ru: [
      'Каждая пара в стеке — та же работа, что один вызов mirror: две стороны, которые должны быть обе пустыми или хранить равные значения, а их потомки — зеркальны крест-накрест.',
      'Совпавшая пара кладёт внутреннюю пару, a.right с b.left, а потом внешнюю, a.left с b.right. Внешняя оказывается сверху, поэтому пары проверяются в том же порядке, что и в рекурсии.',
      'Первая несовпавшая пара сразу возвращает false, а пары, оставшиеся в стеке, мы не смотрим.',
    ],
  },
  complexity: T(
    'Time O(n): each node is in at most one pair, and each pair is pushed and popped once. Memory O(h), where h is the height of the tree: the stack holds the inner pairs waiting along one path of pairs.',
    'Время O(n): каждый узел попадает не больше чем в одну пару, и каждую пару кладём и снимаем один раз. Память O(h), где h — высота дерева: в стеке ждут внутренние пары вдоль одного пути из пар.',
  ),
  code: [
    'function isSymmetric(root):',
    '    stack = [(root.left, root.right)]',
    '    while stack is not empty:',
    '        a, b = stack.pop()',
    '        if a is none and b is none:',
    '            continue',
    '        if a is none or b is none or a.val != b.val:',
    '            return false',
    '        stack.push((a.right, b.left))  // inner pair',
    '        stack.push((a.left, b.right))  // outer, on top',
    '    return true',
  ],
  legend: [
    ['new', T('not checked yet', 'ещё не проверяли')],
    ['fr', T('pair waiting on the stack', 'пара ждёт в стеке')],
    ['cur', T('the pair taken off the stack, a pair just pushed', 'пара, снятая со стека, только что положенная пара')],
    ['done', T('pair mirrored', 'пара зеркальна')],
    ['alt', T('the pair that does not mirror', 'пара, которая не зеркальна')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.view.ret ?? '–',
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.ret;
    const line = ANSWER ? 10 : 7;
    return last?.line === line && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got} on line ${(last?.line ?? -1) + 1}, brute force ${ANSWER}` };
  },
};

export default alt;
