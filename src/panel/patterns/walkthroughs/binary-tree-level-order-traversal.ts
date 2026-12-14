// 102. Binary Tree Level Order Traversal, on our own lopsided tree: the queue soon holds nodes of two levels at once,
// and size, read when a level starts, is what tells them apart. Lower levels mix children of different parents.
import { T, row, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, buildTree, drawBinaryTree, levelsOf, treeBottom } from './level-tree-drawing.ts';

const LEVEL_ORDER = [7, 4, 9, 1, null, 6, 12, null, 3, 8];
const TREE = buildTree(LEVEL_ORDER);
const NODES = TREE.nodes;
const val = (id: number): number => NODES[id]?.val ?? NaN;
const depth = (id: number): number => NODES[id]?.depth ?? NaN;
const parentOf = (id: number): number | undefined => NODES.find((n) => n.left === id || n.right === id)?.id;
const childrenOf = (id: number): number[] =>
  SIDES.map((side) => NODES[id]?.[side] ?? null).filter((c): c is number => c !== null);

type View = {
  queue: number[];
  // The level being read: queued nodes of this level and of the next one are drawn apart.
  level: number | null;
  cur: number | null;
  done: number[];
  // The child being put in the queue, by its id.
  looking: number | null;
};

const levelsText = (levels: readonly (readonly number[])[]): string => `[${levels.map((l) => show(l)).join(', ')}]`;
const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;
const and = (xs: readonly (string | number)[], word: string): string =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  let result: number[][] | null = null;
  let queue: number[] | null = null;
  let size: number | null = null;
  let levelVals: number[] | null = null;
  let i: number | null = null;
  let nodeV: number | null = null;
  let child: number | null = null;
  let cur: number | null = null;
  let level: number | null = null;
  let mixedShown = false;
  const vars = (): [string, string][] => [
    ['result', result ? levelsText(result) : '–'],
    ['queue', show(queue?.map(val))],
    ['size', show(size)],
    ['level', show(levelVals)],
    ['i', show(i)],
    ['node', show(nodeV === null ? null : val(nodeV))],
    ['child', show(child === null ? null : val(child))],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { queue: [...(queue ?? [])], level, cur, done: [...done], looking: child } });
  };

  push(1, `The root is ${val(0)}, not none`, `Корень — ${val(0)}, не none`);
  result = [];
  push(3, 'No levels yet: result = []', 'Уровней пока нет: result = []');
  queue = [0];
  push(4, `Put the root, ${val(0)}, in the queue`, `Кладём корень, ${val(0)}, в очередь`);
  for (;;) {
    if (!queue.length) {
      level = null;
      push(5, 'The queue is empty: every level is listed', 'Очередь пуста: все уровни выписаны');
      break;
    }
    const k = depth(queue[0] ?? 0);
    level = k;
    push(5, `The queue holds ${nodesEn(queue.length)}: one more level`, `В очереди ${nodesRu(queue.length)}: есть ещё уровень`);
    size = queue.length;
    const members = queue.map(val);
    const parents = new Set(queue.map(parentOf));
    if (parents.size > 1)
      push(
        6,
        `size = ${size}: level ${k} is ${and(members, 'and')}, children of different parents`,
        `size = ${size}: уровень ${k} — это ${and(members, 'и')}, потомки разных родителей`,
      );
    else
      push(6, `size = ${size}: level ${k} is ${and(members, 'and')}, the whole queue`, `size = ${size}: уровень ${k} — это ${and(members, 'и')}, вся очередь`);
    levelVals = [];
    push(7, `Start level ${k}: level = []`, `Начинаем уровень ${k}: level = []`);
    for (i = 1; i <= size; i++) {
      child = null;
      push(8, `i = ${i}: node ${i} of ${size} on level ${k}`, `i = ${i}: узел ${i} из ${size} на уровне ${k}`);
      const id = queue.shift() ?? 0;
      nodeV = id;
      cur = id;
      push(9, `Take ${val(id)} from the front`, `Берём ${val(id)} из начала очереди`);
      levelVals.push(val(id));
      push(10, `level = ${show(levelVals)}`, `level = ${show(levelVals)}`);
      const kids = childrenOf(id);
      if (!kids.length) push(11, `${val(id)} has no children: nothing to queue`, `У ${val(id)} нет потомков: в очередь ничего`);
      for (const c of kids) {
        child = c;
        push(11, `A child of ${val(id)}: ${val(c)}`, `Потомок ${val(id)}: ${val(c)}`);
        queue.push(c);
        const here = queue.filter((q) => depth(q) === k).map(val);
        const next = queue.filter((q) => depth(q) > k).map(val);
        if (here.length && !mixedShown) {
          mixedShown = true;
          push(
            12,
            `Put ${val(c)} at the back. Now the queue holds two levels: ${and(here, 'and')} on level ${k}, ${and(next, 'and')} on level ${k + 1}. size = ${size} ends the loop after ${here.at(-1)}`,
            `Кладём ${val(c)} в конец. Теперь в очереди два уровня: ${and(here, 'и')} — уровень ${k}, ${and(next, 'и')} — уровень ${k + 1}. size = ${size} закончит цикл на ${here.at(-1)}`,
          );
        } else push(12, `Put ${val(c)} at the back of the queue`, `Кладём ${val(c)} в конец очереди`);
      }
      child = null;
      done.push(id);
      cur = null;
    }
    i = size;
    result.push(levelVals);
    push(13, `Level ${k} is done: result = ${levelsText(result)}`, `Уровень ${k} готов: result = ${levelsText(result)}`);
  }
  push(14, `Return ${levelsText(result)}`, `Возвращаем ${levelsText(result)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const queued = (id: number): CellState => (view.level !== null && depth(id) === view.level ? 'fr' : 'alt');
  const reached = (id: number): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
  const state = (id: number): CellState =>
    id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? queued(id) : 'new';
  const pointer = (c: number): EdgeKind => (c === view.looking ? 'cur' : reached(c) ? 'tree' : 'new');
  let s = drawBinaryTree(TREE, { state, pointer });
  const y = treeBottom(TREE) + 6;
  s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map((id): [number, CellState] => [val(id), queued(id)]), y, {
    sub: lang === 'ru' ? 'начало слева' : 'front on the left',
    x0: 128,
  });
  return svg(y + 38, s, LEVEL_ORDER.map((v) => (v === null ? 'none' : v)).join(', '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-level-order-traversal',
  pattern: 'bfs',
  titleRu: 'Обход двоичного дерева по уровням',
  hook: T('BFS with a queue: read its size when a level starts and take exactly that many nodes, O(n).', 'Обход в ширину: в начале уровня читаем размер очереди и берём ровно столько узлов — O(n).'),
  retold: T(
    `You get the root of a binary tree, possibly none. Return its values level by level: a list per level, from the top down and left to right within a level. Our example is the tree ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} in level order — the answer is ${levelsText(levelsOf(TREE))}.`,
    `Дан корень двоичного дерева, возможно none. Нужно вернуть его значения по уровням: по списку на уровень, сверху вниз, а внутри уровня слева направо. Наш пример — дерево ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} по уровням — ответ ${levelsText(levelsOf(TREE))}.`,
  ),
  example: T(
    'list the values of a lopsided four-level tree level by level.',
    'выписать по уровням значения несимметричного дерева из четырёх уровней.',
  ),
  why: {
    en: [
      'The queue gives nodes out in the order they came in, so a whole level leaves it before any node of the level below.',
      'When a level starts, the queue holds exactly that level. size is read then, so the loop stops at the level’s end, even though children of the next level are already queued behind it.',
      'Children go in left first, so each level comes out left to right, whichever parent a node hangs from.',
    ],
    ru: [
      'Очередь выдаёт узлы в том порядке, в каком они пришли, поэтому весь уровень выходит из неё раньше любого узла уровня ниже.',
      'Когда уровень начинается, в очереди ровно этот уровень. size запоминаем в этот момент, поэтому цикл останавливается на конце уровня, хотя за ним в очереди уже стоят потомки следующего.',
      'Потомков кладём в очередь начиная с левого, поэтому каждый уровень выходит слева направо, от какого бы родителя ни висел узел.',
    ],
  },
  complexity: T(
    'Time O(n): each node enters and leaves the queue once. Memory O(n): the answer holds every value, and the queue up to about two levels.',
    'Время O(n): каждый узел один раз попадает в очередь и один раз из неё выходит. Память O(n): в ответе все значения, а в очереди — до примерно двух уровней.',
  ),
  code: [
    'function levelOrder(root):',
    '    if root is none:',
    '        return []',
    '    result = []',
    '    queue = [root]',
    '    while queue is not empty:',
    '        size = queue.size',
    '        level = []',
    '        for i from 1 to size:',
    '            node = queue.popFront()',
    '            level.add(node.val)',
    '            for each child of node that is not none:',
    '                queue.pushBack(child)',
    '        result.add(level)',
    '    return result',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('in the queue, this level', 'в очереди, этот уровень')],
    ['alt', T('in the queue, next level', 'в очереди, следующий уровень')],
    ['cur', T('current', 'текущий')],
    ['done', T('listed', 'выписан')],
  ],
  frames,
  render,
  check(fs) {
    // Brute force: walk the tree depth first, appending each value to the list of its depth.
    const levels: number[][] = [];
    const walk = (id: number | null, d: number): void => {
      if (id === null) return;
      (levels[d] ??= []).push(val(id));
      walk(NODES[id]?.left ?? null, d + 1);
      walk(NODES[id]?.right ?? null, d + 1);
    };
    walk(0, 0);
    const want = levelsText(levels);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 14 && got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
