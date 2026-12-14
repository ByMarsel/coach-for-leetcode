// 637. Average of Levels in Binary Tree, on our own example: BFS level by level, with size read before the level's
// nodes put their children in the queue. The queue soon holds more nodes than the level, and the sum is divided by size.
import { T, row, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, buildTree, drawBinaryTree, levelsOf, treeBottom } from './level-tree-drawing.ts';

const LEVEL_ORDER = [5, 3, 8, 2, 6, null, 10];
const TREE = buildTree(LEVEL_ORDER);
const NODES = TREE.nodes;
const val = (id: number): number => NODES[id]?.val ?? NaN;
const depth = (id: number): number => NODES[id]?.depth ?? NaN;

type View = {
  queue: number[];
  // The level being read: queued nodes of this level and of the next one are drawn apart.
  level: number | null;
  cur: number | null;
  done: number[];
  // The child pointer being checked, by the child's id.
  looking: number | null;
};

const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;
const averages = (): number[] => levelsOf(TREE).map((l) => l.reduce((a, b) => a + b, 0) / l.length);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  let result: number[] | null = null;
  let queue: number[] | null = null;
  let size: number | null = null;
  let sum: number | null = null;
  let nodeV: number | null = null;
  let cur: number | null = null;
  let level: number | null = null;
  let looking: number | null = null;
  let mixedShown = false;
  let remarkLevel: number | null = null;
  const vars = (): [string, string][] => [
    ['result', show(result)],
    ['queue', show(queue?.map(val))],
    ['size', show(size)],
    ['sum', show(sum)],
    ['node', show(nodeV === null ? null : val(nodeV))],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { queue: [...(queue ?? [])], level, cur, done: [...done], looking } });
  };

  result = [];
  push(1, 'No averages yet: result = []', 'Средних пока нет: result = []');
  queue = [0];
  push(2, `Put the root, ${val(0)}, in the queue`, `Кладём корень, ${val(0)}, в очередь`);
  for (;;) {
    if (!queue.length) {
      level = null;
      push(3, 'The queue is empty: every level has its average', 'Очередь пуста: у каждого уровня есть среднее');
      break;
    }
    const k = depth(queue[0] ?? 0);
    level = k;
    push(3, `The queue holds ${nodesEn(queue.length)}: level ${k}`, `В очереди ${nodesRu(queue.length)}: уровень ${k}`);
    size = queue.length;
    push(
      4,
      `Read size = ${size} before anything is added: level ${k} has ${nodesEn(size)}`,
      `Запоминаем size = ${size}, пока ничего не добавили: столько узлов на уровне ${k}`,
    );
    sum = 0;
    push(5, `Start the sum of level ${k}: sum = 0`, `Начинаем сумму уровня ${k}: sum = 0`);
    for (let i = 1; i <= size; i++) {
      push(6, `Node ${i} of ${size} on level ${k}`, `Узел ${i} из ${size} на уровне ${k}`);
      const id = queue.shift() ?? 0;
      nodeV = id;
      cur = id;
      push(7, `Take ${val(id)} from the front`, `Берём ${val(id)} из начала очереди`);
      const before = sum;
      sum += val(id);
      push(8, `sum = ${before} + ${val(id)} = ${sum}`, `sum = ${before} + ${val(id)} = ${sum}`);
      for (const side of SIDES) {
        const line = side === 'left' ? 9 : 11;
        const child = NODES[id]?.[side] ?? null;
        if (child === null) {
          push(
            line,
            side === 'left' ? `${val(id)} has no left child: skip` : `${val(id)} has no right child: skip`,
            side === 'left' ? `У ${val(id)} нет левого потомка: пропускаем` : `У ${val(id)} нет правого потомка: пропускаем`,
          );
          continue;
        }
        looking = child;
        const c = val(child);
        push(
          line,
          side === 'left' ? `${val(id)} has a left child: ${c}` : `${val(id)} has a right child: ${c}`,
          side === 'left' ? `У ${val(id)} есть левый потомок: ${c}` : `У ${val(id)} есть правый потомок: ${c}`,
        );
        queue.push(child);
        const mixed = queue.some((q) => depth(q) === k) && queue.length > size;
        if (mixed && !mixedShown) {
          mixedShown = true;
          remarkLevel = k;
          const next = queue.filter((q) => depth(q) > k).map(val);
          push(
            line + 1,
            `Put ${c} at the back. The queue holds ${nodesEn(queue.length)}, but size = ${size}: ${next.join(' and ')} are level ${k + 1}`,
            `Кладём ${c} в конец. В очереди ${nodesRu(queue.length)}, но size = ${size}: ${next.join(' и ')} — уже уровень ${k + 1}`,
          );
        } else push(line + 1, `Put ${c} at the back of the queue`, `Кладём ${c} в конец очереди`);
        looking = null;
      }
      done.push(id);
      cur = null;
    }
    const avg = sum / size;
    result.push(avg);
    if (remarkLevel === k)
      push(
        13,
        `Level ${k}: ${sum} / ${size} = ${avg}. Divide by size, not by the ${nodesEn(queue.length)} now in the queue`,
        `Уровень ${k}: ${sum} / ${size} = ${avg}. Делим на size, а не на ${nodesRu(queue.length)} в очереди`,
      );
    else push(13, `Level ${k}: ${sum} / ${size} = ${avg}, result = ${show(result)}`, `Уровень ${k}: ${sum} / ${size} = ${avg}, result = ${show(result)}`);
  }
  push(14, `Return ${show(result)}`, `Возвращаем ${show(result)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const queued = (id: number): CellState => (view.level !== null && depth(id) === view.level ? 'fr' : 'alt');
  const reached = (id: number): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
  const state = (id: number): CellState =>
    id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? queued(id) : 'new';
  const pointer = (child: number): EdgeKind => (child === view.looking ? 'cur' : reached(child) ? 'tree' : 'new');
  let s = drawBinaryTree(TREE, { state, pointer });
  const y = treeBottom(TREE) + 6;
  s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map((id): [number, CellState] => [val(id), queued(id)]), y, {
    sub: lang === 'ru' ? 'начало слева' : 'front on the left',
    x0: 128,
  });
  return svg(y + 38, s, LEVEL_ORDER.map((v) => (v === null ? 'none' : v)).join(', '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'average-of-levels-in-binary-tree',
  pattern: 'bfs',
  titleRu: 'Среднее по уровням двоичного дерева',
  hook: T('BFS level by level: read the queue size, sum that many nodes and divide, O(n) time.', 'Обход в ширину по уровням: берём размер очереди, суммируем столько узлов и делим — O(n).'),
  retold: T(
    `You get the root of a binary tree. For every level, from the top down, find the average of its values and return the averages as a list. Our example is the tree ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} in level order: 5 on top, 3 and 8 below it, then 2, 6 and 10 — the answer is ${show(averages())}.`,
    `Дан корень двоичного дерева. Для каждого уровня сверху вниз нужно найти среднее его значений и вернуть средние списком. Наш пример — дерево ${show(LEVEL_ORDER.map((v) => (v === null ? 'none' : v)))} по уровням: сверху 5, под ним 3 и 8, ниже 2, 6 и 10 — ответ ${show(averages())}.`,
  ),
  example: T(
    'find the average of each level of the tree 5 / 3, 8 / 2, 6, 10.',
    'найти среднее каждого уровня дерева 5 / 3, 8 / 2, 6, 10.',
  ),
  why: {
    en: [
      'When a level starts, the queue holds exactly that level: the level above is all taken out, and none of the level below is in yet.',
      'size is read before the level puts its children in the queue, so the loop takes exactly the level and the sum is divided by its own count.',
      'Each node adds its value to the sum of its own level once, so every average is over the right values.',
    ],
    ru: [
      'Когда уровень начинается, в очереди ровно этот уровень: уровень выше весь вынут, а из уровня ниже ещё никого нет.',
      'size запоминаем до того, как уровень положит в очередь своих потомков, поэтому цикл берёт ровно этот уровень, а сумма делится на его собственное число узлов.',
      'Каждый узел добавляет своё значение в сумму своего уровня один раз, поэтому каждое среднее считается по нужным значениям.',
    ],
  },
  complexity: T(
    'Time O(n): each node enters and leaves the queue once. Memory O(w): the queue holds at most about two levels, w is the widest one.',
    'Время O(n): каждый узел один раз попадает в очередь и один раз из неё выходит. Память O(w): в очереди не больше примерно двух уровней, w — самый широкий.',
  ),
  code: [
    'function averageOfLevels(root):',
    '    result = []',
    '    queue = [root]',
    '    while queue is not empty:',
    '        size = queue.size',
    '        sum = 0',
    '        repeat size times:',
    '            node = queue.popFront()',
    '            sum = sum + node.val',
    '            if node.left is not none:',
    '                queue.pushBack(node.left)',
    '            if node.right is not none:',
    '                queue.pushBack(node.right)',
    '        result.add(sum / size)',
    '    return result',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('in the queue, this level', 'в очереди, этот уровень')],
    ['alt', T('in the queue, next level', 'в очереди, следующий уровень')],
    ['cur', T('current', 'текущий')],
    ['done', T('added to its sum', 'учтён в сумме')],
  ],
  frames,
  render,
  check(fs) {
    // Brute force: walk the tree depth first, adding each value to its depth.
    const sums: number[] = [];
    const counts: number[] = [];
    const walk = (id: number | null, d: number): void => {
      if (id === null) return;
      sums[d] = (sums[d] ?? 0) + val(id);
      counts[d] = (counts[d] ?? 0) + 1;
      walk(NODES[id]?.left ?? null, d + 1);
      walk(NODES[id]?.right ?? null, d + 1);
    };
    walk(0, 0);
    const want = show(sums.map((s, d) => s / (counts[d] ?? 1)));
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 14 && got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
