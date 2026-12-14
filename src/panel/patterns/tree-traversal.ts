import { T, callStack, edge, node, svg, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern, Run, Text } from './core.ts';
import { CHILD, ROOT, TREE_BOTTOM, drawTree, slot } from './tree.ts';
import type { Id, Side, Slot } from './tree.ts';

type Order = 'in' | 'pre' | 'post';
type Step = Side | 'add';
// A call runs on a node, or on an empty child pointer, which arrives as none.
type At = Id | Slot;
type View = { stack: At[]; out: Id[]; nilDone: Slot[]; going: Slot | null };

// A binary search tree: everything left of a node is smaller, everything right is larger.
const VAL: Record<Id, number> = { a: 8, b: 4, c: 12, d: 10, e: 14 };
const FN: Record<Order, string> = { in: 'inorder', pre: 'preorder', post: 'postorder' };
const BODY: Record<Order, Step[]> = { in: ['left', 'add', 'right'], pre: ['add', 'left', 'right'], post: ['left', 'right', 'add'] };
const LABEL: Record<Order, Text> = { in: T('In-order', 'Симметричный'), pre: T('Pre-order', 'Прямой'), post: T('Post-order', 'Обратный') };
const EXAMPLE: Record<Order, Text> = {
  in: T(
    'list the values of a binary search tree in ascending order. Each node is an object with val, left and right; everything in the left subtree is smaller than the node, everything in the right one is larger. Answer: 4, 8, 10, 12, 14.',
    'вывести значения двоичного дерева поиска (BST) по возрастанию. Каждый узел — объект с полями val, left и right; всё в левом поддереве меньше узла, всё в правом — больше. Ответ: 4, 8, 10, 12, 14.',
  ),
  pre: T(
    'save a binary search tree to a list so the same tree can be built back from it: write each node before its subtrees. Answer: 8, 4, 12, 10, 14.',
    'сохранить двоичное дерево поиска в список так, чтобы по нему можно было собрать дерево той же формы: каждый узел записать раньше его поддеревьев. Ответ: 8, 4, 12, 10, 14.',
  ),
  post: T(
    'in what order can you delete the nodes of a tree, if a node may go only after both of its subtrees (otherwise you lose the way to them)? Answer: 4, 10, 14, 12, 8.',
    'в каком порядке удалять узлы дерева, если узел можно удалить только после обоих его поддеревьев (иначе к ним потеряется доступ)? Ответ: 4, 10, 14, 12, 8.',
  ),
};

const isNil = (at: At): at is Slot => at.includes('.');
const name = (at: At): string => (isNil(at) ? 'none' : String(VAL[at]));
const childAt = (id: Id, side: Side): At => CHILD[id][side] ?? slot(id, side);
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const brute = (order: Order, id: Id | null): number[] => {
  if (id === null) return [];
  const l = brute(order, CHILD[id].left);
  const r = brute(order, CHILD[id].right);
  return order === 'pre' ? [VAL[id], ...l, ...r] : order === 'in' ? [...l, VAL[id], ...r] : [...l, ...r, VAL[id]];
};

function run(order: Order): Run<View> {
  const fn = FN[order];
  const frames = (): Frame<View>[] => {
    const f: Frame<View>[] = [];
    const stack: At[] = [];
    const out: Id[] = [];
    const nilDone: Slot[] = [];
    let going: Slot | null = null;
    const calls = callStack();
    const outText = (): string => show(out.map((id) => VAL[id]));
    const push = (line: number, en: string, ru: string): void => {
      const top = stack[stack.length - 1];
      f.push({
        line,
        vars: [['node', top ? name(top) : '–'], ['out', outText()]],
        cap: T(en, ru),
        view: { stack: [...stack], out: [...out], nilDone: [...nilDone], going },
        calls: calls.snapshot(),
      });
    };

    const call = (at: At): void => {
      stack.push(at);
      calls.enter(fn, name(at));
      going = null;
      if (isNil(at)) {
        push(1, 'node is none: nothing to visit', 'node — none: обходить нечего');
        push(2, 'Return to the caller', 'Возвращаемся к вызвавшему');
        nilDone.push(at);
        stack.pop();
        calls.leave();
        return;
      }
      const v = VAL[at];
      push(1, `${v} is a node, not none: visit it`, `${v} — узел, а не none: обходим его`);
      const last = BODY[order].length - 1;
      BODY[order].forEach((step, j) => {
        const line = 3 + j;
        if (step === 'add') {
          out.push(at);
          push(line, `Add ${v}: out = ${outText()}`, `Добавляем ${v}: out = ${outText()}`);
          return;
        }
        const child = childAt(at, step);
        going = slot(at, step);
        if (step === 'left')
          push(
            line,
            isNil(child) ? `${v} has no left child: call ${fn}(none)` : `Go left: ${fn}(${name(child)})`,
            isNil(child) ? `У ${v} нет левого потомка: вызываем ${fn}(none)` : `Идём влево: ${fn}(${name(child)})`,
          );
        else
          push(
            line,
            isNil(child) ? `${v} has no right child: call ${fn}(none)` : `Go right: ${fn}(${name(child)})`,
            isNil(child) ? `У ${v} нет правого потомка: вызываем ${fn}(none)` : `Идём вправо: ${fn}(${name(child)})`,
          );
        call(child);
        going = null;
        // Back on the line that made the call (MAR-267), before the next line of this call.
        const side = step === 'left' ? T('left', 'левое') : T('right', 'правое');
        if (j === last)
          push(
            line,
            at === ROOT ? `Back in ${fn}(${v}): the whole tree is done, out = ${outText()}` : `Back in ${fn}(${v}): both subtrees done, return`,
            at === ROOT ? `Снова в ${fn}(${v}): всё дерево пройдено, out = ${outText()}` : `Снова в ${fn}(${v}): оба поддерева пройдены, возвращаемся`,
          );
        else
          push(
            line,
            isNil(child) ? `Back in ${fn}(${v}): nothing on the ${side.en}` : `Back in ${fn}(${v}): the ${side.en} subtree is done`,
            isNil(child) ? `Снова в ${fn}(${v}): ${step === 'left' ? 'слева' : 'справа'} ничего нет` : `Снова в ${fn}(${v}): ${side.ru} поддерево пройдено`,
          );
      });
      stack.pop();
      calls.leave();
    };

    call(ROOT);
    return f;
  };

  return {
    example: EXAMPLE[order],
    code: [
      `function ${fn}(node, out):`,
      '    if node is none:',
      '        return',
      ...BODY[order].map((step) => (step === 'add' ? '    out.add(node.val)' : `    ${fn}(node.${step}, out)`)),
    ],
    legend: [
      ['new', T('not visited yet', 'ещё не посещён')],
      ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
      ['cur', T('current call', 'текущий вызов')],
      ['done', T('finished, #n is its place in out', 'пройден, #n — его место в out')],
      ['out', T('none: an empty child', 'none: пустой потомок')],
    ],
    frames,
    render(view, lang) {
      const top = view.stack[view.stack.length - 1];
      const state = (id: Id): CellState =>
        id === top ? 'cur' : view.stack.includes(id) ? 'fr' : view.out.includes(id) ? 'done' : 'new';
      const pointer = (s: Slot): EdgeKind => {
        if (s === view.going) return 'cur';
        const [id, side] = s.split('.') as [Id, Side];
        const child = childAt(id, side);
        if (child === top) return 'cur';
        const reached = isNil(child) ? view.nilDone.includes(child) : view.out.includes(child);
        return reached || view.stack.includes(child) ? 'tree' : 'new';
      };
      let s = drawTree({
        label: (id) => VAL[id],
        state,
        nil: (at) => (at === top ? 'cur' : view.nilDone.includes(at) ? 'done' : 'out'),
        pointer,
        badge: (id) => {
          const i = view.out.indexOf(id);
          return i < 0 ? null : `#${i + 1}`;
        },
      });
      s += row('out', view.out.map((id) => VAL[id]), TREE_BOTTOM + 14, { x0: 112, state: 'done' });
      s += row(
        lang === 'ru' ? 'стек вызовов' : 'call stack',
        view.stack.map((at, i): [string, CellState] => [name(at), i === view.stack.length - 1 ? 'cur' : 'fr']),
        TREE_BOTTOM + 52,
        { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112, w: 44 },
      );
      return svg(TREE_BOTTOM + 90, s);
    },
    check(fs) {
      const want = brute(order, ROOT);
      if (order === 'in' && want.join() !== [...want].sort((x, y) => x - y).join()) return { ok: false, msg: 'the tree is not a BST' };
      const got = fs.at(-1)?.vars.find(([k]) => k === 'out')?.[1];
      return got === show(want) ? { ok: true } : { ok: false, msg: `out ${got}, brute force ${show(want)}` };
    },
  };
}

const pattern: Pattern<View> = {
  ...run('in'),
  id: 'tree-traversal',
  group: 'graphs',
  order: 3,
  name: T('Tree traversals', 'Обходы дерева'),
  label: LABEL.in,
  variants: [
    { ...run('pre'), id: 'pre', label: LABEL.pre },
    { ...run('post'), id: 'post', label: LABEL.post },
  ],
  short: T('Visit every node of a tree in the right order', 'Обойти все узлы дерева в нужном порядке'),
  recognise: T(
    'a tree problem where the order you meet the nodes matters: sorted values or the k-th smallest in a BST (in-order), copying or saving a tree (pre-order), sizes, heights and deleting (post-order).',
    'задача на дереве, где важен порядок, в котором встречаются узлы: значения по возрастанию или k-й наименьший в BST (симметричный), копирование или сохранение дерева (прямой), размеры, высоты и удаление (обратный).',
  ),
  idea: T(
    'Walk the tree with recursion: left subtree, right subtree and the node itself. The three walks differ only in when the node is handled: before its children, between them or after them.',
    'Обходим дерево рекурсией: левое поддерево, правое и сам узел. Три обхода отличаются только тем, когда обработать узел: до детей, между ними или после.',
  ),
  how: {
    en: [
      'Pick the order by when a node needs its work done: before its children (pre), between them (in) or after them (post).',
      'Write f(node). If node is none, return.',
      'Put the node\'s own work before, between or after the calls f(node.left) and f(node.right).',
      'In a BST, in-order gives the values sorted: use it for the k-th smallest, to check that a tree is a BST, or to compare neighbours.',
    ],
    ru: [
      'Выбери порядок по тому, когда узлу нужна своя работа: до потомков (прямой), между ними (симметричный) или после них (обратный).',
      'Напиши f(node). Если node — none, просто вернись.',
      'Поставь работу самого узла до, между или после вызовов f(node.left) и f(node.right).',
      'В BST симметричный обход выдаёт значения по возрастанию: так находят k-й наименьший, проверяют, что дерево — BST, и сравнивают соседей.',
    ],
  },
  uses: [
    {
      name: T('Deleting a folder', 'Удаление папки'),
      text: T(
        'rm -r cannot delete a folder while something is in it, so it deletes the contents first and the folder after. That is post-order.',
        'rm -r не может удалить папку, пока в ней что-то есть, поэтому сначала удаляет содержимое, а папку — после. Это обратный обход.',
      ),
    },
    {
      name: T('Web pages', 'Веб-страницы'),
      text: T(
        'document.querySelectorAll returns elements in document order: an element, then its children in turn. That is a pre-order walk of the HTML tree.',
        'document.querySelectorAll возвращает элементы в порядке документа: сначала элемент, потом его дети по очереди. Это прямой обход дерева HTML.',
      ),
    },
    {
      name: T('Compilers', 'Компиляторы'),
      text: T(
        'To work out (2 + 3) × 4 you need both operands before the operation, so the expression tree is walked in post-order. Python bytecode looks just like that: load the operands, then the operation.',
        'Чтобы посчитать (2 + 3) × 4, сначала нужны оба операнда, потом операция, поэтому дерево выражения обходят обратным обходом. Байт-код Python так и выглядит: сначала загрузить операнды, потом операция.',
      ),
    },
  ],
  thumb() {
    const e = (x1: number, y1: number, x2: number, y2: number, kind: EdgeKind): string => edge(x1, y1, x2, y2, kind, { r1: 4, r2: 4 });
    return `<svg viewBox="0 0 48 32">${e(24, 6, 12, 17, 'tree')}${e(24, 6, 36, 17, 'tree')}${e(36, 17, 29, 27, 'cur')}${e(36, 17, 43, 27, 'new')}${node(24, 6, 4, 'done', '')}${node(12, 17, 4, 'done', '')}${node(36, 17, 4, 'fr', '')}${node(29, 27, 4, 'cur', '')}${node(43, 27, 4, 'new', '')}</svg>`;
  },
};

export default pattern;
