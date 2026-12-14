// 117. Populating Next Right Pointers in Each Node II, on our own example: the queue is read level by level, and
// while a level is not finished the front of the queue is the node to the right on the same level, even across a gap.
import { T, edge, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { R, SIDES, buildTree, drawBinaryTree, levelsOf, nodeX, nodeY, treeBottom } from './level-tree-drawing.ts';

const LEVEL_ORDER = [6, 2, 9, 1, 4, null, 8];
const TREE = buildTree(LEVEL_ORDER);
const NODES = TREE.nodes;
const val = (id: number): number => NODES[id]?.val ?? NaN;
const listText = LEVEL_ORDER.map((v) => (v === null ? 'none' : v)).join(', ');
const chains = levelsOf(TREE).map((l) => `${l.join(' → ')} → none`);

type View = {
  queue: number[];
  cur: number | null;
  done: number[];
  // next pointers set so far: from id to id.
  next: [number, number][];
  // Nodes known to keep next = none: the last of their level.
  ends: number[];
  // The next pointer being set at this step.
  hot: number | null;
  // The child being put in the queue at this step.
  pushing: number | null;
};

const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  const next = new Map<number, number>();
  const ends: number[] = [];
  const parent = new Map<number, number>();
  for (const n of NODES) for (const side of SIDES) if (n[side] !== null) parent.set(n[side] as number, n.id);
  let queue: number[] | null = null;
  let size: number | null = null;
  let i: number | null = null;
  let nodeV: number | null = null;
  let cur: number | null = null;
  let hot: number | null = null;
  let pushing: number | null = null;
  const vars = (): [string, string][] => [
    ['queue', show(queue?.map(val))],
    ['size', show(size)],
    ['i', show(i)],
    ['node', show(nodeV === null ? null : val(nodeV))],
    ['node.next', nodeV === null ? '–' : next.has(nodeV) ? String(val(next.get(nodeV) ?? -1)) : 'none'],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { queue: [...(queue ?? [])], cur, done: [...done], next: [...next], ends: [...ends], hot, pushing },
    });
  };

  push(1, 'The tree is not empty', 'Дерево не пустое');
  queue = [0];
  push(3, `Put the root, ${val(0)}, in the queue`, `Кладём корень, ${val(0)}, в очередь`);
  let k = 0;
  for (;;) {
    if (!queue.length) {
      push(4, 'The queue is empty: every level is linked', 'Очередь пуста: все уровни связаны');
      break;
    }
    push(4, `The queue holds ${nodesEn(queue.length)}: level ${k}`, `В очереди ${nodesRu(queue.length)}: уровень ${k}`);
    size = queue.length;
    push(5, `Level ${k} is the nodes in the queue now: size = ${size}`, `Уровень ${k} — это узлы, которые сейчас в очереди: size = ${size}`);
    for (let j = 1; j <= size; j++) {
      i = j;
      push(6, `Node ${i} of ${size} on level ${k}`, `Узел ${i} из ${size} на уровне ${k}`);
      const id = queue.shift();
      if (id === undefined) break;
      nodeV = id;
      cur = id;
      push(7, `Take ${val(id)} from the front`, `Берём ${val(id)} из начала очереди`);
      if (i < size) {
        const front = queue[0] ?? -1;
        push(
          8,
          `${i} < ${size}: another node of level ${k} waits at the front`,
          `${i} < ${size}: в начале очереди ждёт ещё один узел уровня ${k}`,
        );
        next.set(id, front);
        hot = id;
        const cousin = parent.get(front) !== parent.get(id);
        push(
          9,
          cousin
            ? `${val(id)}.next = ${val(front)}. ${val(front)} is a child of ${val(parent.get(front) ?? -1)}, not of ${val(parent.get(id) ?? -1)}: the queue links across the gap`
            : `${val(id)}.next = queue.front = ${val(front)}, its neighbour on the right`,
          cousin
            ? `${val(id)}.next = ${val(front)}. ${val(front)} — потомок ${val(parent.get(front) ?? -1)}, а не ${val(parent.get(id) ?? -1)}: очередь связывает через пропуск`
            : `${val(id)}.next = queue.front = ${val(front)}, сосед справа`,
        );
        hot = null;
      } else {
        ends.push(id);
        const front = queue[0];
        push(
          8,
          front === undefined
            ? `i = size: ${val(id)} is the last on level ${k}, next stays none`
            : `i = size: ${val(id)} is the last on level ${k}. The front, ${val(front)}, is the next level: next stays none`,
          front === undefined
            ? `i = size: ${val(id)} — последний на уровне ${k}, next остаётся none`
            : `i = size: ${val(id)} — последний на уровне ${k}. Впереди ${val(front)}, но это следующий уровень: next остаётся none`,
        );
      }
      const n = NODES[id];
      if (!n) break;
      for (const side of SIDES) {
        const line = side === 'left' ? 10 : 12;
        const child = n[side];
        if (child === null) {
          push(
            line,
            side === 'left' ? `${val(id)} has no left child` : `${val(id)} has no right child`,
            side === 'left' ? `У ${val(id)} нет левого потомка` : `У ${val(id)} нет правого потомка`,
          );
          continue;
        }
        push(
          line,
          side === 'left' ? `${val(id)} has a left child: ${val(child)}` : `${val(id)} has a right child: ${val(child)}`,
          side === 'left' ? `У ${val(id)} есть левый потомок: ${val(child)}` : `У ${val(id)} есть правый потомок: ${val(child)}`,
        );
        queue.push(child);
        pushing = child;
        push(line + 1, `Put ${val(child)} at the back of the queue`, `Кладём ${val(child)} в конец очереди`);
        pushing = null;
      }
      done.push(id);
      cur = null;
    }
    k++;
  }
  push(14, `Return root: ${chains.join('; ')}`, `Возвращаем root: ${chains.join('; ')}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const reached = (id: number): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
  const state = (id: number): CellState =>
    id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? 'fr' : 'new';
  const pointer = (child: number): EdgeKind => (child === view.pushing ? 'cur' : reached(child) ? 'tree' : 'new');
  let s = drawBinaryTree(TREE, { state, pointer });
  for (const [a, b] of view.next) {
    const na = NODES[a];
    const nb = NODES[b];
    if (na && nb) s += edge(nodeX(na), nodeY(na), nodeX(nb), nodeY(nb), a === view.hot ? 'cur' : 'alt', { r1: R, r2: R, arrow: true });
  }
  for (const id of view.ends) {
    const n = NODES[id];
    if (!n) continue;
    const x = nodeX(n) + R;
    s += edge(x, nodeY(n), x + 12, nodeY(n), 'alt', { arrow: true }) + text(x + 14, nodeY(n), 'none', 'ts', 'start');
  }
  const y = treeBottom(TREE) + 6;
  s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map(val), y, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128 });
  return svg(y + 38, s, listText);
}

const walkthrough: Walkthrough<View> = {
  slug: 'populating-next-right-pointers-in-each-node-ii',
  pattern: 'bfs',
  titleRu: 'Заполнение указателей на правого соседа II',
  hook: T('Read the queue level by level; inside a level each node points to the new queue front, O(n).', 'Читаем очередь по уровням; внутри уровня узел указывает на новый первый в очереди, O(n).'),
  retold: T(
    `Every node of a binary tree has one more pointer, next, which starts as none. Point each node's next at the node to its right on the same level; the rightmost node of a level keeps none. The tree need not be full, so a level may have gaps. Return the root. Our example: the tree [${listText}] in level order — after the run the levels read ${chains.join('; ')}.`,
    `У каждого узла двоичного дерева есть ещё один указатель, next, сначала он none. Нужно направить next каждого узла на соседа справа на том же уровне; у самого правого узла уровня остаётся none. Дерево не обязательно полное, на уровне бывают пропуски. Вернуть корень. Наш пример: дерево [${listText}] по уровням — после прогона уровни читаются так: ${chains.join('; ')}.`,
  ),
  example: T(`link each node of [${listText}] to its right neighbour on the level.`, `связать каждый узел [${listText}] с соседом справа на его уровне.`),
  why: {
    en: [
      'The queue holds the nodes in level order: the children go to the back, behind every node of the level still waiting.',
      'So while i < size, the front of the queue is the next node on the same level, whichever parent it hangs from.',
      'The last node of a level (i = size) sees the next level at the front, so its next is left as none.',
    ],
    ru: [
      'Очередь хранит узлы по уровням: потомки встают в конец, за всеми ещё не взятыми узлами уровня.',
      'Поэтому пока i < size, в начале очереди — следующий узел того же уровня, от какого бы родителя он ни был.',
      'Последний узел уровня (i = size) видит впереди уже следующий уровень, поэтому его next остаётся none.',
    ],
  },
  complexity: T(
    'Time O(n): each node enters and leaves the queue once. Memory O(w): the queue holds at most about two levels, w is the widest level.',
    'Время O(n): каждый узел один раз попадает в очередь и один раз выходит. Память O(w): в очереди не больше двух уровней, w — самый широкий уровень.',
  ),
  code: [
    'function connect(root):',
    '    if root is none:',
    '        return none',
    '    queue = [root]',
    '    while queue is not empty:',
    '        size = queue.size',
    '        for i from 1 to size:',
    '            node = queue.popFront()',
    '            if i < size:',
    '                node.next = queue.front',
    '            if node.left is not none:',
    '                queue.pushBack(node.left)',
    '            if node.right is not none:',
    '                queue.pushBack(node.right)',
    '    return root',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current', 'текущий')],
    ['done', T('done', 'готов')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const next = new Map(last.view.next);
    const got = levelsOf(TREE).map((level) => {
      const start = NODES.find((n) => n.val === level[0]);
      const chain: number[] = [];
      for (let id = start?.id; id !== undefined && chain.length <= NODES.length; id = next.get(id)) chain.push(val(id));
      return chain;
    });
    // Brute force: by depth, left to right, from the tree's own shape.
    const want: number[][] = [];
    const walk = (id: number | null, depth: number): void => {
      if (id === null) return;
      const n = NODES[id];
      if (!n) return;
      (want[depth] ??= []).push(n.val);
      walk(n.left, depth + 1);
      walk(n.right, depth + 1);
    };
    walk(0, 0);
    const a = JSON.stringify(got);
    const b = JSON.stringify(want);
    return last.line === 14 && a === b ? { ok: true } : { ok: false, msg: `next chains ${a}, brute force ${b}` };
  },
};

export default walkthrough;
