import { T, callStack, svg, text, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';
import { CHILD, IDS, ROOT, SIDES, TREE_BOTTOM, drawTree, slot } from './tree.ts';
import type { Id, Slot } from './tree.ts';

const VAL: Record<Id, number> = { a: 5, b: 4, c: 2, d: 3, e: 6 };
const TARGET = 13;
// rest: what is left of the target after each entered node; result: what a finished call returned.
type View = { stack: Id[]; rest: Partial<Record<Id, number>>; result: Partial<Record<Id, boolean>>; going: Slot | null };

const isLeaf = (id: Id): boolean => CHILD[id].left === null && CHILD[id].right === null;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: { id: Id; remaining: number; found: boolean | null }[] = [];
  const rest: Partial<Record<Id, number>> = {};
  const result: Partial<Record<Id, boolean>> = {};
  let going: Slot | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack[stack.length - 1];
    f.push({
      line,
      vars: [['node', top ? String(VAL[top.id]) : '–'], ['remaining', show(top?.remaining)], ['found', show(top?.found)]],
      cap: T(en, ru),
      view: { stack: stack.map((c) => c.id), rest: { ...rest }, result: { ...result }, going },
      calls: calls.snapshot(),
    });
  };

  const call = (id: Id, remaining: number): boolean => {
    const me = { id, remaining, found: null as boolean | null };
    stack.push(me);
    const record = calls.enter('hasPathSum', `${VAL[id]}, ${remaining}`);
    going = null;
    const v = VAL[id];
    me.remaining = remaining - v;
    rest[id] = me.remaining;
    push(
      1,
      `Enter ${v} with ${remaining} still to collect: ${remaining} − ${v} = ${me.remaining}`,
      `Входим в ${v}, собрать осталось ${remaining}: ${remaining} − ${v} = ${me.remaining}`,
    );
    if (isLeaf(id)) {
      push(2, `${v} has no children: a leaf, the path ends here`, `У ${v} нет потомков: это лист, путь закончился`);
      const ok = me.remaining === 0;
      result[id] = ok;
      record.ret = String(ok);
      push(
        3,
        ok ? `remaining is 0: this path adds up to ${TARGET}, return true` : `remaining is ${me.remaining}, not 0: this path misses, return false`,
        ok ? `remaining равно 0: сумма пути ровно ${TARGET}, возвращаем true` : `remaining равно ${me.remaining}, а не 0: путь не подходит, возвращаем false`,
      );
      stack.pop();
      calls.leave();
      return ok;
    }
    push(2, `${v} has children: not a leaf, go down`, `У ${v} есть потомки: это не лист, идём вниз`);
    me.found = false;
    push(4, 'No path found below yet: found = false', 'Ниже пути пока не нашли: found = false');
    for (const side of SIDES) {
      const child = CHILD[id][side];
      if (!child) continue;
      going = slot(id, side);
      push(
        5,
        side === 'left' ? `Left child ${VAL[child]}: pass remaining = ${me.remaining} down` : `Right child ${VAL[child]}: pass remaining = ${me.remaining} down`,
        side === 'left' ? `Левый потомок ${VAL[child]}: передаём вниз remaining = ${me.remaining}` : `Правый потомок ${VAL[child]}: передаём вниз remaining = ${me.remaining}`,
      );
      // The call line first, so the call starts from it and its return lands back on it (MAR-267).
      push(6, `Go down: hasPathSum(${VAL[child]}, ${me.remaining})`, `Спускаемся: hasPathSum(${VAL[child]}, ${me.remaining})`);
      const got = call(child, me.remaining);
      going = null;
      calls.back(String(got));
      if (!got) {
        push(6, `Back in ${v}: the call on ${VAL[child]} returned false`, `Снова в ${v}: вызов для ${VAL[child]} вернул false`);
        continue;
      }
      push(6, `Back in ${v}: the call on ${VAL[child]} returned true`, `Снова в ${v}: вызов для ${VAL[child]} вернул true`);
      me.found = true;
      push(7, `A path through ${VAL[child]} works: found = true`, `Путь через ${VAL[child]} подходит: found = true`);
    }
    result[id] = me.found;
    record.ret = String(me.found);
    push(
      8,
      id === ROOT
        ? `Return ${me.found}: ${me.found ? 'some' : 'no'} root-to-leaf path adds up to ${TARGET}`
        : `Return ${me.found} to the parent`,
      id === ROOT
        ? `Возвращаем ${me.found}: ${me.found ? 'есть путь' : 'нет пути'} от корня до листа с суммой ${TARGET}`
        : `Возвращаем ${me.found} родителю`,
    );
    stack.pop();
    calls.leave();
    return me.found;
  };

  call(ROOT, TARGET);
  return f;
}

const sums = (id: Id, above: number): number[] => {
  const s = above + VAL[id];
  const kids = SIDES.flatMap((side) => CHILD[id][side] ?? []);
  return kids.length ? kids.flatMap((k) => sums(k, s)) : [s];
};

const variant: Variant<View> = {
  id: 'tree-down',
  label: T('Top-down', 'Сверху вниз'),
  example: T(
    `is there a path from the root down to a leaf whose numbers add up to ${TARGET}? Answer: yes, 5 → 2 → 6.`,
    `есть ли в дереве путь от корня до листа, числа на котором в сумме дают ${TARGET}? Ответ: да, 5 → 2 → 6.`,
  ),
  idea: T(
    'The same, but information flows downwards: a node gets what is known about the path from the root and passes it on to its children. Handy when the question is about the path from the root, not about a subtree.',
    'То же, но сведения передаём сверху вниз: узел получает от родителя то, что известно о пути от корня, и передаёт детям дальше. Так удобно, когда вопрос про путь от корня, а не про поддерево.',
  ),
  how: {
    en: [
      'Ask what a node needs to know about the path above it: the sum so far, the number built so far, the allowed range.',
      'Pass it as an argument, updated with the node\'s own val, to both children.',
      'Decide at the leaves, then send the answer up: true if any child said true. You may return as soon as one does.',
      'Sum Root to Leaf Numbers passes number × 10 + val down and adds the numbers at the leaves.',
      'To validate a BST, pass the bounds down: the left child gets (low, node.val), the right one (node.val, high), and every val must fit its bounds.',
    ],
    ru: [
      'Спроси, что узлу нужно знать о пути над ним: сумму на данный момент, число, собранное из цифр, допустимый диапазон.',
      'Передавай это аргументом обоим потомкам, учтя свой val.',
      'Решай в листьях, а ответ отправляй вверх: true, если хоть один потомок сказал true. Можно вернуться сразу, как только он скажет.',
      'В задаче про сумму чисел от корня до листьев вниз передают number × 10 + val, а числа в листьях складывают.',
      'Чтобы проверить дерево поиска, передавай вниз границы: левый потомок получает (low, node.val), правый — (node.val, high), и каждый val должен в них попадать.',
    ],
  },
  code: [
    'function hasPathSum(node, remaining):',
    '    remaining = remaining - node.val',
    '    if node.left is none and node.right is none:',
    '        return remaining == 0',
    '    found = false',
    '    for each child of node that is not none:',
    '        if hasPathSum(child, remaining):',
    '            found = true',
    '    return found',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не посещён')],
    ['fr', T('on the path, waiting', 'на пути, ждёт')],
    ['cur', T('current call', 'текущий вызов')],
    ['out', T('returned false', 'вернул false')],
    ['done', T('returned true', 'вернул true')],
  ],
  frames,
  render(view, lang) {
    const top = view.stack[view.stack.length - 1];
    const state = (id: Id): CellState => {
      const r = view.result[id];
      if (r !== undefined) return r ? 'done' : 'out';
      return id === top ? 'cur' : view.stack.includes(id) ? 'fr' : 'new';
    };
    const pointer = (s: Slot): EdgeKind => {
      if (s === view.going) return 'cur';
      const [id, side] = s.split('.') as [Id, 'left' | 'right'];
      const child = CHILD[id][side];
      if (!child) return 'new';
      if (child === top) return 'cur';
      if (view.result[child] === false) return 'out';
      return view.stack.includes(child) || view.result[child] ? 'tree' : 'new';
    };
    let s = text(8, 14, `target = ${TARGET}`, 'th', 'start');
    s += drawTree({
      label: (id) => VAL[id],
      state,
      nil: () => 'out',
      pointer,
      badge: (id) => (view.rest[id] === undefined ? null : `${view.rest[id]}`),
    });
    s += text(8, 32, lang === 'ru' ? 'рядом — остаток' : 'beside: remaining', 'ts', 'start');
    s += row(
      lang === 'ru' ? 'стек вызовов' : 'call stack',
      view.stack.map((id, i): [string, CellState] => [String(VAL[id]), i === view.stack.length - 1 ? 'cur' : 'fr']),
      TREE_BOTTOM + 14,
      { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112, w: 44 },
    );
    return svg(TREE_BOTTOM + 52, s);
  },
  check(fs) {
    const want = sums(ROOT, 0).includes(TARGET);
    const last = fs.at(-1);
    const got = last?.view.result[ROOT];
    if (last?.line !== 8 || got !== want) return { ok: false, msg: `returned ${got}, brute force ${want}` };
    for (const id of IDS) if (last.view.result[id] === undefined) return { ok: false, msg: `${VAL[id]} never returned` };
    return { ok: true };
  },
};

export default variant;
