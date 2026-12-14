// 101. Symmetric Tree, on our own tree: the pairs cross. mirror sends the far left 5 to meet the far right 5, the
// outer pair, and they match; then the inner pair, the two nodes next to the middle, is 7 and 9, and that is where
// the tree stops being symmetric.
import { T, callStack, row, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, circle, layout, link, nilBox, nilLink, nilOf } from './tree-drawing.ts';
import type { Kids, Nil, Tree } from './tree-drawing.ts';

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

// A call's argument: a node, or the empty child it reached.
type At = number | Nil;
const isNode = (at: At): at is number => typeof at === 'number';
const name = (at: At): string => (isNode(at) ? String(TREE.vals[at]) : 'none');
const childAt = (i: number, side: 'left' | 'right'): At => (TREE.kids[i] as Kids)[side] ?? nilOf(i, side);

// rootResult: what isSymmetric returned, once it has.
type View = { stack: [At, At][]; result: Record<string, boolean>; rootResult: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: [At, At][] = [];
  const result: Record<string, boolean> = {};
  let rootResult: boolean | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack.at(-1);
    f.push({
      line,
      vars: [
        ['root', name(0)],
        ['a', top ? name(top[0]) : '–'],
        ['b', top ? name(top[1]) : '–'],
      ],
      cap: T(en, ru),
      view: { stack: stack.map(([a, b]): [At, At] => [a, b]), result: { ...result }, rootResult },
      calls: calls.snapshot(),
    });
  };

  // What each pair is, for the captions: the outer one goes to the far sides, the inner one to the middle.
  const call = (a: At, b: At, what: { en: string; ru: string } | null): boolean => {
    stack.push([a, b]);
    const x = name(a);
    const y = name(b);
    const me = calls.enter('mirror', `${x}, ${y}`);
    const finish = (ok: boolean, line: number, en: string, ru: string): boolean => {
      me.ret = String(ok);
      result[String(a)] = ok;
      result[String(b)] = ok;
      push(line, en, ru);
      stack.pop();
      calls.leave();
      return ok;
    };
    if (!isNode(a) && !isNode(b)) {
      push(4, 'a and b are both none: two empty sides', 'a и b — оба none: две пустые стороны');
      return finish(true, 5, 'Return true: two empty sides mirror each other', 'Возвращаем true: две пустые стороны зеркальны');
    }
    push(
      4,
      what ? `a is ${x}, b is ${y}: ${what.en}. Not both none` : `a is ${x}, b is ${y}: not both none`,
      what ? `a — ${x}, b — ${y}: ${what.ru}. Не оба none` : `a — ${x}, b — ${y}: не оба none`,
    );
    if (!isNode(a) || !isNode(b)) {
      push(6, 'Only one side is empty: they cannot mirror each other', 'Пуста только одна сторона: зеркальными они быть не могут');
      return finish(false, 7, 'Return false', 'Возвращаем false');
    }
    if (TREE.vals[a] !== TREE.vals[b]) {
      const inner = what?.en === 'the inner pair';
      push(
        6,
        inner ? `${x} ≠ ${y}: the two nodes next to the middle differ, though the outer pair matched` : `${x} ≠ ${y}: the values differ`,
        inner ? `${x} ≠ ${y}: два узла у середины разные, хотя внешняя пара совпала` : `${x} ≠ ${y}: значения разные`,
      );
      return finish(false, 7, `Return false: ${x} and ${y} do not mirror each other`, `Возвращаем false: ${x} и ${y} не зеркальны`);
    }
    push(6, `Neither is none, and ${x} = ${y}: go down`, `Ни один не none, и ${x} = ${y}: идём вниз`);
    const oa = childAt(a, 'left');
    const ob = childAt(b, 'right');
    const outer = isNode(oa) && isNode(ob);
    push(
      8,
      outer
        ? `The outer pair first: a.left with b.right, ${name(oa)} on the far left with ${name(ob)} on the far right — not with the ${name(childAt(b, 'left'))} right across`
        : `The outer pair first: a.left with b.right, mirror(${name(oa)}, ${name(ob)})`,
      outer
        ? `Сначала внешняя пара: a.left с b.right, ${name(oa)} с левого края с ${name(ob)} с правого — а не с ${name(childAt(b, 'left'))} напротив`
        : `Сначала внешняя пара: a.left с b.right, mirror(${name(oa)}, ${name(ob)})`,
    );
    const okOuter = call(oa, ob, outer ? { en: 'the outer pair', ru: 'внешняя пара' } : null);
    calls.back(String(okOuter));
    if (!okOuter) {
      push(8, `Back in mirror(${x}, ${y}): the outer pair differs`, `Снова в mirror(${x}, ${y}): внешняя пара не совпала`);
      return finish(false, 9, 'Return false: the inner pair is not needed', 'Возвращаем false: внутреннюю пару можно не смотреть');
    }
    push(8, `Back in mirror(${x}, ${y}): the outer pair mirrors`, `Снова в mirror(${x}, ${y}): внешняя пара зеркальна`);
    const ia = childAt(a, 'right');
    const ib = childAt(b, 'left');
    const inner = isNode(ia) && isNode(ib);
    push(
      10,
      inner
        ? `Now the inner pair: a.right with b.left, the two nodes next to the middle — return mirror(${name(ia)}, ${name(ib)})`
        : `Now the inner pair: return mirror(${name(ia)}, ${name(ib)})`,
      inner
        ? `Теперь внутренняя пара: a.right с b.left, два узла у середины — возвращаем mirror(${name(ia)}, ${name(ib)})`
        : `Теперь внутренняя пара: возвращаем mirror(${name(ia)}, ${name(ib)})`,
    );
    const okInner = call(ia, ib, inner ? { en: 'the inner pair', ru: 'внутренняя пара' } : null);
    calls.back(String(okInner));
    return finish(
      okInner,
      10,
      `Back in mirror(${x}, ${y}): the inner pair returned ${okInner}, so ${x} and ${y} ${okInner ? 'mirror each other' : 'do not mirror each other'}`,
      `Снова в mirror(${x}, ${y}): внутренняя пара вернула ${okInner}, значит, ${x} и ${y} ${okInner ? 'зеркальны' : 'не зеркальны'}`,
    );
  };

  const root = calls.enter('isSymmetric', name(0));
  const l = childAt(0, 'left');
  const r = childAt(0, 'right');
  push(
    1,
    `Fold the tree along the middle: compare the two halves under ${name(0)}, mirror(${name(l)}, ${name(r)})`,
    `Сгибаем дерево по середине: сравниваем две половины под ${name(0)}, mirror(${name(l)}, ${name(r)})`,
  );
  const ok = call(l, r, null);
  calls.back(String(ok));
  root.ret = String(ok);
  rootResult = ok;
  push(
    1,
    ok
      ? `Return true: the two halves mirror each other, so the tree is symmetric`
      : `Return false: the outer 5s matched, but 7 and 9 by the middle did not, so the tree is not symmetric`,
    ok
      ? `Возвращаем true: половины зеркальны, значит, дерево симметрично`
      : `Возвращаем false: внешние пятёрки совпали, а 7 и 9 у середины — нет, значит, дерево не симметрично`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1);
  const state = (at: At): CellState => {
    const r = view.result[String(at)];
    if (r !== undefined) return r ? 'done' : 'alt';
    if (top && (top[0] === at || top[1] === at)) return 'cur';
    if (view.stack.some(([a, b]) => a === at || b === at)) return 'fr';
    // The root is in no pair: isSymmetric runs on it.
    if (at === 0) return view.rootResult !== null ? (view.rootResult ? 'done' : 'alt') : view.stack.length ? 'fr' : 'cur';
    return isNode(at) ? 'new' : 'out';
  };
  const kind = (at: At): EdgeKind => {
    const st = state(at);
    return st === 'cur' ? 'cur' : st === 'new' || st === 'out' ? 'new' : 'tree';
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
  // One column per call of mirror: its a above its b, the running call on the right.
  const cells = (col: 0 | 1): [unknown, CellState][] =>
    view.stack.map((pair, k): [unknown, CellState] => [name(pair[col]), k === view.stack.length - 1 ? 'cur' : 'fr']);
  s += text(8, y + 6, lang === 'ru' ? 'стек вызовов mirror, вершина справа' : 'mirror call stack, top on the right', 'ts', 'start');
  s += row(lang === 'ru' ? 'a, слева' : 'a, left', cells(0), y + 18, { x0: 112, w: 44 });
  s += row(lang === 'ru' ? 'b, справа' : 'b, right', cells(1), y + 54, { x0: 112, w: 44 });
  return svg(y + 92, s, 'a tree folded along the middle');
}

// The definition by brute force: the left half written out equals the right half written out mirrored.
const write = (i: number | null, flip: boolean): string => {
  if (i === null) return '#';
  const k = TREE.kids[i] as Kids;
  const [first, second] = flip ? [k.right, k.left] : [k.left, k.right];
  return `${TREE.vals[i]}(${write(first, flip)},${write(second, flip)})`;
};
const ANSWER = write(TREE.kids[0]?.left ?? null, false) === write(TREE.kids[0]?.right ?? null, true);

const walkthrough: Walkthrough<View> = {
  slug: 'symmetric-tree',
  pattern: 'dfs',
  titleRu: 'Симметричное дерево',
  hook: T('Walk both halves at once, pairing left.left with right.right and left.right with right.left: O(n).', 'Обходим обе половины разом, сравнивая left.left с right.right и left.right с right.left, — O(n).'),
  retold: T(
    `You get the root of a binary tree. Say whether it is symmetric: folded along a vertical line through the root, its left half lands exactly on its right half, value on value and empty on empty. Our tree: 8 with two children 6; the left 6 has children 5 and 7, the right 6 has children 9 and 5 — the answer is ${ANSWER}: the outer 5s mirror each other, but 7 and 9 do not.`,
    `Дан корень двоичного дерева. Нужно сказать, симметрично ли оно: если сложить его по вертикали через корень, левая половина ляжет точно на правую — значение на значение, пустое на пустое. Наше дерево: 8 с двумя потомками 6; у левой 6 потомки 5 и 7, у правой 6 — 9 и 5 — ответ ${ANSWER}: крайние пятёрки зеркальны, а 7 и 9 — нет.`,
  ),
  example: T(
    'check whether a binary tree is a mirror image of itself: walk its two halves at once, the left one left to right and the right one right to left.',
    'проверить, зеркально ли двоичное дерево само себе: идём по двум его половинам сразу, по левой слева направо, по правой справа налево.',
  ),
  why: {
    en: [
      'Two sides mirror each other exactly when their roots are equal, the left side\'s left child mirrors the right side\'s right child, and the left side\'s right child mirrors the right side\'s left child.',
      'So the pairs cross: 5 on the far left meets 5 on the far right, the outer pair, and 7 meets 9 by the middle, the inner pair. A node is never compared with the one in the same place under the other 6.',
      'The first pair that differs returns false straight up, so the rest is never compared.',
    ],
    ru: [
      'Две стороны зеркальны ровно тогда, когда равны их корни, левый потомок левой стороны зеркален правому потомку правой, а правый потомок левой — левому потомку правой.',
      'Поэтому пары перекрещиваются: 5 с левого края встречается с 5 с правого — это внешняя пара, а 7 с 9 у середины — внутренняя. Узел никогда не сравнивается с тем, что стоит на том же месте под другой 6.',
      'Первая несовпавшая пара сразу возвращает false наверх, поэтому остальное не сравниваем.',
    ],
  },
  complexity: T(
    'Time O(n): each node is in at most one pair, and each pair is compared once. Memory O(h), where h is the height of the tree: the call stack holds one path of pairs.',
    'Время O(n): каждый узел попадает не больше чем в одну пару, и каждую пару сравниваем один раз. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь из пар.',
  ),
  code: [
    'function isSymmetric(root):',
    '    return mirror(root.left, root.right)',
    '',
    'function mirror(a, b):',
    '    if a is none and b is none:',
    '        return true',
    '    if a is none or b is none or a.val != b.val:',
    '        return false',
    '    if not mirror(a.left, b.right):',
    '        return false',
    '    return mirror(a.right, b.left)',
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
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/symmetric-tree.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 1 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
