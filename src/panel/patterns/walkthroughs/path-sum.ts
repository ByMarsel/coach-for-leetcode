// 112. Path Sum, on our own example: 6 → 4 already adds up to the target 10, but 4 is not a leaf. Its empty left
// child gets rest = 0 and still returns false; only 6 → 3 → 1 reaches 10 at a leaf, and 2 is never visited.
import { T, callStack, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, badge, circle, layout, link, nilBox, nilLink, nilOf, valOf } from './tree-drawing.ts';
import type { Kids, Nil, Tree } from './tree-drawing.ts';

//        6
//      /   \
//     4     3
//      \   / \
//       5 1   2
const TREE: Tree = {
  vals: [6, 4, 3, 5, 1, 2],
  kids: [
    { left: 1, right: 2 },
    { left: null, right: 3 },
    { left: 4, right: 5 },
    { left: null, right: null },
    { left: null, right: null },
    { left: null, right: null },
  ],
};
const TARGET = 10;
const L = layout(TREE);

const kidsOf = (i: number): Kids => TREE.kids[i] as Kids;
const valAt = (i: number): number => TREE.vals[i] as number;
const isLeaf = (i: number): boolean => kidsOf(i).left === null && kidsOf(i).right === null;

// By brute force: the sum of every root-to-leaf path.
const leafSums = (i: number, above: number): number[] => {
  const s = above + valAt(i);
  const below = SIDES.flatMap((side) => {
    const j = kidsOf(i)[side];
    return j === null ? [] : leafSums(j, s);
  });
  return isLeaf(i) ? [s] : below;
};
const ANSWER = leafSums(0, 0).includes(TARGET);

type View = {
  stack: number[];
  curNil: Nil | null;
  seenNil: Nil[];
  // The arrow the next call goes down: to a node, or to an empty child.
  going: number | Nil | null;
  rest: Record<number, number>;
  result: Record<number, boolean>;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: number[] = [];
  const seenNil: Nil[] = [];
  const rest: Record<number, number> = {};
  const result: Record<number, boolean> = {};
  let curNil: Nil | null = null;
  let going: number | Nil | null = null;
  // The running calls with what they hold: node (null for none), target and rest.
  const live: { i: number | null; target: number; rest: number | null }[] = [];
  const calls = callStack();
  const v = (i: number | null): string => valOf(TREE, i);
  const path = (): string => stack.map((i) => valAt(i)).join(' → ');
  const push = (line: number, en: string, ru: string): void => {
    const top = live.at(-1);
    f.push({
      line,
      vars: [
        ['node', top ? v(top.i) : '–'],
        ['target', show(top?.target)],
        ['rest', show(top?.rest)],
      ],
      cap: T(en, ru),
      view: { stack: [...stack], curNil, seenNil: [...seenNil], going, rest: { ...rest }, result: { ...result } },
      calls: calls.snapshot(),
    });
  };

  const call = (i: number | null, target: number, nil: Nil): boolean => {
    going = null;
    if (i === null) {
      curNil = nil;
      live.push({ i: null, target, rest: null });
      const me = calls.enter('hasPathSum', `none, ${target}`);
      const [from, side] = nil.split('.');
      const parent = v(Number(from));
      push(
        1,
        side === 'left'
          ? `node is none: ${parent} has no left child, and target here is ${target}`
          : `node is none: ${parent} has no right child, and target here is ${target}`,
        side === 'left'
          ? `node — none: у ${parent} нет левого потомка, а target здесь ${target}`
          : `node — none: у ${parent} нет правого потомка, а target здесь ${target}`,
      );
      me.ret = 'false';
      push(
        2,
        target === 0
          ? `Return false, although target is 0: an empty child is not a leaf. The path ${path()} ends at ${parent}, which still has a child, so it does not count`
          : 'Return false: an empty child is not a leaf, no path ends here',
        target === 0
          ? `Возвращаем false, хотя target равен 0: пустой потомок — не лист. Путь ${path()} кончается в ${parent}, а у него есть потомок, так что он не считается`
          : 'Возвращаем false: пустой потомок — не лист, путь здесь не кончается',
      );
      seenNil.push(nil);
      curNil = null;
      live.pop();
      calls.leave();
      return false;
    }
    stack.push(i);
    const me = { i, target, rest: null as number | null };
    live.push(me);
    const record = calls.enter('hasPathSum', `${v(i)}, ${target}`);
    const x = valAt(i);
    const done = (ok: boolean): boolean => {
      result[i] = ok;
      stack.pop();
      live.pop();
      calls.leave();
      return ok;
    };
    push(
      1,
      target === 0 ? `${x} is a node, not none: nothing is left to collect, and ${x} still adds to the path` : `${x} is a node, not none: ${target} is still to collect`,
      target === 0 ? `${x} — узел, а не none: собирать уже нечего, а ${x} всё равно добавится к пути` : `${x} — узел, а не none: собрать осталось ${target}`,
    );
    me.rest = target - x;
    rest[i] = me.rest;
    push(3, `rest = ${target} − ${x} = ${me.rest}`, `rest = ${target} − ${x} = ${me.rest}`);
    if (isLeaf(i)) {
      push(4, `${x} has no children: a leaf, the path ${path()} ends here`, `У ${x} нет потомков: это лист, путь ${path()} кончается здесь`);
      const ok = me.rest === 0;
      record.ret = String(ok);
      push(
        5,
        ok
          ? `rest is 0: ${path()} adds up to exactly ${TARGET}, return true`
          : `rest is ${me.rest}, not 0: ${path()} adds up to ${TARGET - me.rest}, return false`,
        ok
          ? `rest равен 0: ${path()} в сумме ровно ${TARGET}, возвращаем true`
          : `rest равен ${me.rest}, а не 0: ${path()} в сумме ${TARGET - me.rest}, возвращаем false`,
      );
      return done(ok);
    }
    push(
      4,
      me.rest === 0
        ? `rest is already 0: ${path()} adds up to ${TARGET}. But ${x} has a child, so it is not a leaf, and the path is not over`
        : `${x} has children: not a leaf, go on down`,
      me.rest === 0
        ? `rest уже 0: ${path()} в сумме ${TARGET}. Но у ${x} есть потомок, это не лист, и путь не закончен`
        : `У ${x} есть потомки: это не лист, идём ниже`,
    );
    const left = kidsOf(i).left;
    going = left ?? nilOf(i, 'left');
    push(
      6,
      left === null ? `${x} has no left child: hasPathSum(none, ${me.rest})` : `Go left: hasPathSum(${v(left)}, ${me.rest})`,
      left === null ? `У ${x} нет левого потомка: hasPathSum(none, ${me.rest})` : `Идём влево: hasPathSum(${v(left)}, ${me.rest})`,
    );
    const okLeft = call(left, me.rest, nilOf(i, 'left'));
    calls.back(String(okLeft));
    if (okLeft) {
      push(6, `Back in ${x}: the left side found a path`, `Снова в ${x}: слева путь нашёлся`);
      record.ret = 'true';
      const right = kidsOf(i).right;
      push(
        7,
        right === null
          ? 'Return true at once'
          : `Return true at once: ${v(right)}, on the right, is never visited`,
        right === null
          ? 'Сразу возвращаем true'
          : `Сразу возвращаем true: до ${v(right)} справа даже не доходим`,
      );
      return done(true);
    }
    push(6, `Back in ${x}: nothing on the left`, `Снова в ${x}: слева ничего`);
    const right = kidsOf(i).right;
    going = right ?? nilOf(i, 'right');
    push(
      8,
      right === null ? `${x} has no right child: return hasPathSum(none, ${me.rest})` : `Return what the right side says: hasPathSum(${v(right)}, ${me.rest})`,
      right === null ? `У ${x} нет правого потомка: возвращаем hasPathSum(none, ${me.rest})` : `Возвращаем то, что скажет правая сторона: hasPathSum(${v(right)}, ${me.rest})`,
    );
    const okRight = call(right, me.rest, nilOf(i, 'right'));
    calls.back(String(okRight));
    record.ret = String(okRight);
    push(
      8,
      i === 0
        ? `Back in ${x}: the right side returned ${okRight}, so ${okRight ? `some root-to-leaf path adds up to ${TARGET}` : `no root-to-leaf path adds up to ${TARGET}`}`
        : `Back in ${x}: the right side returned ${okRight}, pass it up`,
      i === 0
        ? `Снова в ${x}: справа пришло ${okRight}, значит, ${okRight ? `путь от корня до листа с суммой ${TARGET} есть` : `пути от корня до листа с суммой ${TARGET} нет`}`
        : `Снова в ${x}: справа пришло ${okRight}, передаём выше`,
    );
    return done(okRight);
  };

  call(0, TARGET, nilOf(0, 'left'));
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.curNil ? null : (view.stack.at(-1) ?? null);
  const state = (i: number): CellState => {
    const r = view.result[i];
    if (r !== undefined) return r ? 'done' : 'out';
    return i === top ? 'cur' : view.stack.includes(i) ? 'fr' : 'new';
  };
  let s = text(8, 14, `target = ${TARGET}`, 'th', 'start');
  s += text(8, 32, lang === 'ru' ? 'рядом — rest' : 'beside: rest', 'ts', 'start');
  TREE.vals.forEach((_, i) => {
    for (const side of SIDES) {
      const j = kidsOf(i)[side];
      if (j !== null) {
        const kind: EdgeKind =
          j === view.going || j === top ? 'cur' : view.result[j] === false ? 'out' : view.stack.includes(j) || view.result[j] ? 'tree' : 'new';
        s += link(L, i, j, kind);
      } else if (!isLeaf(i)) {
        // A leaf answers before it looks at its children, so only an inner node ever calls on an empty child.
        const nil = nilOf(i, side);
        const kind: EdgeKind = nil === view.going || nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'out' : 'new';
        s += nilLink(L, nil, kind);
        s += nilBox(L, nil, nil === view.curNil ? 'cur' : view.seenNil.includes(nil) ? 'out' : 'new');
      }
    }
  });
  TREE.vals.forEach((x, i) => {
    s += circle(L, i, state(i), x);
    const r = view.rest[i];
    if (r !== undefined) s += badge(L, i, String(r));
  });
  const stackItems: [unknown, CellState][] = [...view.stack.map((i) => valAt(i)), ...(view.curNil ? ['none'] : [])].map((x, k, all) => [
    x,
    k === all.length - 1 ? 'cur' : 'fr',
  ]);
  s += row(lang === 'ru' ? 'стек вызовов' : 'call stack', stackItems, L.nodesBottom + 8, {
    sub: lang === 'ru' ? 'вершина справа' : 'top on the right',
    x0: 124,
    w: 44,
  });
  return svg(L.nodesBottom + 46, s, `path sum ${TARGET}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'path-sum',
  pattern: 'dfs',
  titleRu: 'Путь с заданной суммой',
  hook: T('Each call subtracts its value and passes the rest down; a leaf checks rest == 0, in O(n).', 'Каждый вызов вычитает своё значение и передаёт остаток вниз; лист проверяет rest == 0, O(n).'),
  retold: T(
    `You get the root of a binary tree and a target number. Say whether some path from the root down to a leaf, a node without children, adds up to the target. Our tree: 6 with children 4 and 3; 4 has only a right child 5, and 3 has children 1 and 2. Target ${TARGET} — the answer is ${ANSWER}: 6 → 3 → 1. 6 → 4 also makes 10, but 4 is not a leaf.`,
    `Дан корень двоичного дерева и число target. Нужно сказать, есть ли путь от корня вниз до листа — узла без потомков, — сумма которого равна target. Наше дерево: 6 с потомками 4 и 3; у 4 только правый потомок 5, у 3 — потомки 1 и 2. target = ${TARGET} — ответ ${ANSWER}: 6 → 3 → 1. 6 → 4 тоже даёт 10, но 4 — не лист.`,
  ),
  example: T(
    `check whether some root-to-leaf path adds up to ${TARGET}: each call takes off its own value and passes what is left down.`,
    `проверить, есть ли путь от корня до листа с суммой ${TARGET}: каждый вызов вычитает своё значение и передаёт остаток вниз.`,
  ),
  why: {
    en: [
      'Every call gets what the path above it still has to collect, so a leaf only has to check that nothing is left: rest == 0.',
      'The check happens only at a leaf. Reaching 0 at an inner node, or at its empty child, does not count, because the path has not reached a leaf yet.',
      'As soon as one side returns true, the call returns true as well, so the rest of the tree is not visited.',
    ],
    ru: [
      'Каждый вызов получает, сколько пути над ним ещё осталось собрать, поэтому листу достаточно проверить, что не осталось ничего: rest == 0.',
      'Проверка — только в листе. Ноль во внутреннем узле или в его пустом потомке не считается: путь ещё не дошёл до листа.',
      'Как только одна сторона вернула true, вызов тоже сразу возвращает true, и остальное дерево не обходим.',
    ],
  },
  complexity: T(
    'Time O(n): each node is visited at most once. Memory O(h), where h is the height of the tree: the call stack holds one path.',
    'Время O(n): каждый узел посещаем не больше одного раза. Память O(h), где h — высота дерева: в стеке вызовов лежит один путь.',
  ),
  code: [
    'function hasPathSum(node, target):',
    '    if node is none:',
    '        return false',
    '    rest = target - node.val',
    '    if node.left is none and node.right is none:',
    '        return rest == 0       // only a leaf ends a path',
    '    if hasPathSum(node.left, rest):',
    '        return true',
    '    return hasPathSum(node.right, rest)',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('on the path, waiting', 'на пути, ждёт')],
    ['cur', T('current call', 'текущий вызов')],
    ['done', T('returned true', 'вернул true')],
    ['out', T('returned false', 'вернул false')],
  ],
  // Without recursion, a stack of our own (MAR-286): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/path-sum.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.calls?.stack[0]?.ret;
    return last?.line === 8 && got === String(ANSWER) ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${ANSWER}` };
  },
};

export default walkthrough;
