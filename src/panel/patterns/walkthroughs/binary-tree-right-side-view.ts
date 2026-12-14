// 199. Binary Tree Right Side View, on our own example: BFS level by level keeps the last node of each level.
// The right edge of the tree ends early, so on the deepest level the node seen from the right hangs in the left subtree.
import { T, row, show, svg } from '../core.ts';
import type { CellState, ContentLang, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, buildTree, drawBinaryTree, levelsOf, treeBottom } from './level-tree-drawing.ts';

const LEVEL_ORDER = [6, 2, 9, 5, 4, null, 11, null, null, 8];
const TREE = buildTree(LEVEL_ORDER);
const NODES = TREE.nodes;
const val = (id: number): number => NODES[id]?.val ?? NaN;
const depth = (id: number): number => NODES[id]?.depth ?? NaN;
// The right edge: from the root, right child after right child.
const SPINE: number[] = [];
for (let id: number | null = 0; id !== null; id = NODES[id]?.right ?? null) SPINE.push(id);

type View = {
  queue: number[];
  level: number | null;
  cur: number | null;
  done: number[];
  // Nodes seen from the right so far.
  seen: number[];
  looking: number | null;
};

const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  const seen: number[] = [];
  let result: number[] | null = null;
  let queue: number[] | null = null;
  let size: number | null = null;
  let i: number | null = null;
  let nodeV: number | null = null;
  let cur: number | null = null;
  let level: number | null = null;
  let looking: number | null = null;
  const vars = (): [string, string][] => [
    ['result', show(result)],
    ['queue', show(queue?.map(val))],
    ['size', show(size)],
    ['i', show(i)],
    ['node', show(nodeV === null ? null : val(nodeV))],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { queue: [...(queue ?? [])], level, cur, done: [...done], seen: [...seen], looking } });
  };

  push(1, `The root is ${val(0)}, not none`, `Корень — ${val(0)}, не none`);
  result = [];
  push(3, 'Nothing seen yet: result = []', 'Пока ничего не видно: result = []');
  queue = [0];
  push(4, `Put the root, ${val(0)}, in the queue`, `Кладём корень, ${val(0)}, в очередь`);
  for (;;) {
    if (!queue.length) {
      level = null;
      push(5, 'The queue is empty: every level is done', 'Очередь пуста: все уровни пройдены');
      break;
    }
    const k = depth(queue[0] ?? 0);
    level = k;
    push(5, `The queue holds ${nodesEn(queue.length)}: level ${k}`, `В очереди ${nodesRu(queue.length)}: уровень ${k}`);
    size = queue.length;
    push(6, `size = ${size}: level ${k} has ${nodesEn(size)}`, `size = ${size}: столько узлов на уровне ${k}`);
    for (i = 1; i <= size; i++) {
      push(7, `i = ${i}: node ${i} of ${size} on level ${k}`, `i = ${i}: узел ${i} из ${size} на уровне ${k}`);
      const id = queue.shift() ?? 0;
      nodeV = id;
      cur = id;
      push(8, `Take ${val(id)} from the front`, `Берём ${val(id)} из начала очереди`);
      const v = val(id);
      if (i === size) {
        push(9, `i = size = ${size}: ${v} is the last node of level ${k}`, `i = size = ${size}: ${v} — последний узел уровня ${k}`);
        result.push(v);
        seen.push(id);
        if (!SPINE.includes(id)) {
          const edge = SPINE.map(val).join(' → ');
          push(
            10,
            `Seen from the right: ${v}, though it hangs in the left subtree. The right edge ${edge} ended a level higher`,
            `Виден справа: ${v}, хотя висит в левом поддереве. Правый край ${edge} кончился уровнем выше`,
          );
        } else push(10, `Seen from the right: result = ${show(result)}`, `Виден справа: result = ${show(result)}`);
      } else {
        const right = queue.filter((q) => depth(q) === k).map(val);
        push(
          9,
          `i = ${i}, size = ${size}: ${v} is not last, it is hidden behind ${right.join(' and ')}`,
          `i = ${i}, size = ${size}: ${v} не последний, его ${right.length === 1 ? 'закрывает' : 'закрывают'} ${right.join(' и ')}`,
        );
      }
      for (const side of SIDES) {
        const line = side === 'left' ? 11 : 13;
        const c = NODES[id]?.[side] ?? null;
        if (c === null) {
          push(
            line,
            side === 'left' ? `${v} has no left child: skip` : `${v} has no right child: skip`,
            side === 'left' ? `У ${v} нет левого потомка: пропускаем` : `У ${v} нет правого потомка: пропускаем`,
          );
          continue;
        }
        looking = c;
        push(
          line,
          side === 'left' ? `${v} has a left child: ${val(c)}` : `${v} has a right child: ${val(c)}`,
          side === 'left' ? `У ${v} есть левый потомок: ${val(c)}` : `У ${v} есть правый потомок: ${val(c)}`,
        );
        queue.push(c);
        push(line + 1, `Put ${val(c)} at the back of the queue`, `Кладём ${val(c)} в конец очереди`);
        looking = null;
      }
      done.push(id);
      cur = null;
    }
    i = size;
  }
  push(15, `Return ${show(result)}: the last node of each level`, `Возвращаем ${show(result)}: последний узел каждого уровня`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  const queued = (id: number): CellState => (view.level !== null && depth(id) === view.level ? 'fr' : 'alt');
  const reached = (id: number): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
  const state = (id: number): CellState =>
    id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? queued(id) : 'new';
  const pointer = (c: number): EdgeKind => (c === view.looking ? 'cur' : reached(c) ? 'tree' : 'new');
  const badge = (id: number): string | null => (view.seen.includes(id) ? (lang === 'ru' ? 'виден' : 'seen') : null);
  let s = drawBinaryTree(TREE, { state, pointer, badge });
  const y = treeBottom(TREE) + 6;
  s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map((id): [number, CellState] => [val(id), queued(id)]), y, {
    sub: lang === 'ru' ? 'начало слева' : 'front on the left',
    x0: 128,
  });
  return svg(y + 38, s, LEVEL_ORDER.map((v) => (v === null ? 'none' : v)).join(', '));
}

const answer = levelsOf(TREE).map((l) => l.at(-1) ?? NaN);

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-right-side-view',
  pattern: 'bfs',
  titleRu: 'Вид двоичного дерева справа',
  hook: T('BFS level by level, keeping the last node of each level, the one where i == size: O(n).', 'Обход в ширину по уровням, берём последний узел каждого уровня, где i == size, — O(n).'),
  retold: T(
    `You get the root of a binary tree, possibly none. Imagine standing to the right of it: list the values you can see, from the top down. On each level only the rightmost node is visible. Our example is the tree ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} in level order — the answer is ${show(answer)}.`,
    `Дан корень двоичного дерева, возможно none. Представь, что стоишь справа от дерева: выпиши значения, которые видно, сверху вниз. На каждом уровне видно только самый правый узел. Наш пример — дерево ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} по уровням — ответ ${show(answer)}.`,
  ),
  example: T(
    'list what is seen from the right of a tree whose right edge ends one level early.',
    'выписать, что видно справа у дерева, правый край которого кончается на уровень раньше.',
  ),
  why: {
    en: [
      'BFS takes a level left to right, and size says how many nodes it has, so i == size marks its rightmost node.',
      'Looking from the right, you see the rightmost node of each level, whichever subtree it hangs in: following right children alone would miss 8.',
      'Every level gets exactly one value, in order from the top, so the list is the view.',
    ],
    ru: [
      'BFS проходит уровень слева направо, а size говорит, сколько в нём узлов, поэтому i == size отмечает его самый правый узел.',
      'Справа видно самый правый узел каждого уровня, в каком бы поддереве он ни висел: если идти только по правым потомкам, 8 потеряется.',
      'Каждый уровень даёт ровно одно значение, по порядку сверху, поэтому список и есть вид справа.',
    ],
  },
  complexity: T(
    'Time O(n): each node enters and leaves the queue once. Memory O(w): the queue holds at most about two levels, w is the widest one.',
    'Время O(n): каждый узел один раз попадает в очередь и один раз из неё выходит. Память O(w): в очереди не больше примерно двух уровней, w — самый широкий.',
  ),
  code: [
    'function rightSideView(root):',
    '    if root is none:',
    '        return []',
    '    result = []',
    '    queue = [root]',
    '    while queue is not empty:',
    '        size = queue.size',
    '        for i from 1 to size:',
    '            node = queue.popFront()',
    '            if i == size:',
    '                result.add(node.val)',
    '            if node.left is not none:',
    '                queue.pushBack(node.left)',
    '            if node.right is not none:',
    '                queue.pushBack(node.right)',
    '    return result',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('in the queue, this level', 'в очереди, этот уровень')],
    ['alt', T('in the queue, next level', 'в очереди, следующий уровень')],
    ['cur', T('current', 'текущий')],
    ['done', T('done', 'пройден')],
  ],
  frames,
  render,
  check(fs) {
    // Brute force: walk depth first, right child before left; the first node met at each depth is the one seen.
    const view: number[] = [];
    const walk = (id: number | null, d: number): void => {
      if (id === null) return;
      if (view[d] === undefined) view[d] = val(id);
      walk(NODES[id]?.right ?? null, d + 1);
      walk(NODES[id]?.left ?? null, d + 1);
    };
    walk(0, 0);
    const want = show(view);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 15 && got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
