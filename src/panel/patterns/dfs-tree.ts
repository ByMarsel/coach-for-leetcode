import { T, callStack, svg, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Steps, Text, Variant } from './core.ts';
import { CHILD, IDS, ROOT, SIDES, TREE_BOTTOM, drawTree, slot } from './tree.ts';
import type { Id, Slot } from './tree.ts';

const VAL: Record<Id, number> = { a: 8, b: 4, c: 12, d: 10, e: 14 };
// A call runs on a node, or on an empty child pointer, which arrives as none.
type At = Id | Slot;
export type View = { stack: At[]; returned: Partial<Record<Id, number>>; nilDone: Slot[]; going: Slot | null };

const isNil = (at: At): at is Slot => at.includes('.');
const name = (at: At): string => (isNil(at) ? 'none' : String(VAL[at]));
const childAt = (id: Id, side: 'left' | 'right'): At => CHILD[id][side] ?? slot(id, side);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: { at: At; left: number | null; right: number | null }[] = [];
  const returned: Partial<Record<Id, number>> = {};
  const nilDone: Slot[] = [];
  let going: Slot | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack[stack.length - 1];
    f.push({
      line,
      vars: [['node', top ? name(top.at) : '–'], ['left', show(top?.left)], ['right', show(top?.right)]],
      cap: T(en, ru),
      view: { stack: stack.map((c) => c.at), returned: { ...returned }, nilDone: [...nilDone], going },
      calls: calls.snapshot(),
    });
  };

  const call = (at: At): number => {
    const me = { at, left: null as number | null, right: null as number | null };
    stack.push(me);
    const record = calls.enter('maxDepth', name(at));
    going = null;
    if (isNil(at)) {
      push(1, 'node is none: this subtree is empty', 'node — none: это поддерево пустое');
      record.ret = '0';
      push(2, 'Return 0: an empty tree has depth 0', 'Возвращаем 0: у пустого дерева глубина 0');
      nilDone.push(at);
      stack.pop();
      calls.leave();
      return 0;
    }
    const v = VAL[at];
    push(1, `${v} is a node, not none: keep going`, `${v} — узел, а не none: идём дальше`);
    let left = 0;
    let right = 0;
    for (const side of SIDES) {
      const line = side === 'left' ? 3 : 4;
      const child = childAt(at, side);
      going = slot(at, side);
      if (side === 'left')
        push(
          line,
          isNil(child) ? `${v} has no left child: call maxDepth(none)` : `Go left: maxDepth(${name(child)})`,
          isNil(child) ? `У ${v} нет левого потомка: вызываем maxDepth(none)` : `Идём влево: maxDepth(${name(child)})`,
        );
      else
        push(
          line,
          isNil(child) ? `${v} has no right child: call maxDepth(none)` : `Go right: maxDepth(${name(child)})`,
          isNil(child) ? `У ${v} нет правого потомка: вызываем maxDepth(none)` : `Идём вправо: maxDepth(${name(child)})`,
        );
      const d = call(child);
      going = null;
      if (side === 'left') left = me.left = d;
      else right = me.right = d;
      calls.back(`${side} = ${d}`);
      push(line, `Back in maxDepth(${v}): ${side} = ${d}`, `Снова в maxDepth(${v}): ${side} = ${d}`);
    }
    const d = Math.max(left, right) + 1;
    returned[at] = d;
    record.ret = String(d);
    push(
      5,
      at === ROOT ? `Return max(${left}, ${right}) + 1 = ${d}: the tree is ${d} levels deep` : `Return max(${left}, ${right}) + 1 = ${d}`,
      at === ROOT ? `Возвращаем max(${left}, ${right}) + 1 = ${d}: в дереве ${d} уровня` : `Возвращаем max(${left}, ${right}) + 1 = ${d}`,
    );
    stack.pop();
    calls.leave();
    return d;
  };

  call(ROOT);
  return f;
}

const brute = (id: Id | null): number => (id === null ? 0 : 1 + Math.max(brute(CHILD[id].left), brute(CHILD[id].right)));

// The card's default run, so its idea and how are required here.
const variant: Variant<View> & { idea: Text; how: Steps } = {
  id: 'tree',
  label: T('Tree nodes', 'Узлы дерева'),
  example: T(
    'find the depth of a binary tree: how many nodes lie on the longest path from the root down to a leaf. Each node is an object with val, left and right; a missing child is none. Answer: 3.',
    'найти глубину двоичного дерева — сколько узлов на самом длинном пути от корня до листа. Каждый узел — объект с полями val, left и right; отсутствующий потомок — none. Ответ: 3.',
  ),
  idea: T(
    'Go down one path as deep as you can, and at a dead end go back to the last fork. One walk visits everything connected to the start, and no place twice.',
    'Идём по одному пути как можно глубже, а в тупике возвращаемся к последней развилке. Так за один обход посещаем всё, что связано со стартом, и ни в одно место не заходим дважды.',
  ),
  how: {
    en: [
      'Ask what a node needs from its children to know its own answer: a depth, a sum, a yes or no.',
      'Write f(node). If node is none, return the answer for an empty tree.',
      'Call f(node.left) and f(node.right), then combine the two answers with the node\'s own val.',
      'When information flows down instead (a running sum, the path so far), pass it as an argument.',
    ],
    ru: [
      'Спроси, что узлу нужно от потомков, чтобы получить свой ответ: глубина, сумма, да или нет.',
      'Напиши f(node). Если node — none, верни ответ для пустого дерева.',
      'Вызови f(node.left) и f(node.right) и объедини два ответа со своим val.',
      'Если информация идёт сверху вниз (накопленная сумма, путь до узла), передавай её аргументом.',
    ],
  },
  code: [
    'function maxDepth(node):',
    '    if node is none:',
    '        return 0',
    '    left = maxDepth(node.left)',
    '    right = maxDepth(node.right)',
    '    return max(left, right) + 1',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['done', T('returned, depth beside it', 'вернул глубину, она рядом')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render(view, lang) {
    const top = view.stack[view.stack.length - 1];
    const state = (id: Id): CellState =>
      view.returned[id] !== undefined ? 'done' : id === top ? 'cur' : view.stack.includes(id) ? 'fr' : 'new';
    const pointer = (s: Slot): EdgeKind => {
      if (s === view.going) return 'cur';
      const [id, side] = s.split('.') as [Id, 'left' | 'right'];
      const child = childAt(id, side);
      if (child === top) return 'cur';
      const reached = isNil(child) ? view.nilDone.includes(child) : view.returned[child] !== undefined;
      return reached || view.stack.includes(child) ? 'tree' : 'new';
    };
    let s = drawTree({
      label: (id) => VAL[id],
      state,
      nil: (at) => (at === top ? 'cur' : view.nilDone.includes(at) ? 'done' : 'out'),
      pointer,
      badge: (id) => (view.returned[id] === undefined ? null : `↑${view.returned[id]}`),
    });
    s += row(
      lang === 'ru' ? 'стек вызовов' : 'call stack',
      view.stack.map((at, i): [string, CellState] => [name(at), i === view.stack.length - 1 ? 'cur' : 'fr']),
      TREE_BOTTOM + 14,
      { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112, w: 44 },
    );
    return svg(TREE_BOTTOM + 52, s);
  },
  check(fs) {
    const got = fs.at(-1)?.view.returned ?? {};
    for (const id of IDS)
      if (got[id] !== brute(id)) return { ok: false, msg: `${VAL[id]} returned ${got[id]}, brute force ${brute(id)}` };
    return { ok: true };
  },
};

export default variant;
