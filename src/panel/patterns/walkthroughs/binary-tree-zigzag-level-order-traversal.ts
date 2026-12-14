// 103. Binary Tree Zigzag Level Order Traversal, on our own example: the queue is read left to right on every level,
// as in plain level order; only the writing of a level turns around, with addFront on every other level.
import { T, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { SIDES, buildTree, drawBinaryTree, levelsOf, nodeY, treeBottom } from './level-tree-drawing.ts';

const LEVEL_ORDER = [7, 4, 9, null, 5, 1, 11];
const TREE = buildTree(LEVEL_ORDER);
const NODES = TREE.nodes;
const val = (id: number): number => NODES[id]?.val ?? NaN;
const listText = LEVEL_ORDER.map((v) => (v === null ? 'none' : v)).join(', ');
const levelsText = (levels: readonly (readonly number[])[]): string => `[${levels.map((l) => show(l)).join(', ')}]`;
const ZIGZAG = levelsOf(TREE).map((l, d) => (d % 2 ? [...l].reverse() : l));

type View = {
  queue: number[];
  cur: number | null;
  done: number[];
  pushing: number | null;
  level: number[] | null;
  // Where the value just written sits in level.
  added: number | null;
  // The direction the level in the row is written in, which stays until the next level starts.
  levelLeftToRight: boolean;
  // The depth being read, for the arrow beside it.
  depth: number | null;
};

const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;
const dirEn = (ltr: boolean): string => (ltr ? 'left to right' : 'right to left');
const dirRu = (ltr: boolean): string => (ltr ? 'слева направо' : 'справа налево');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  let result: number[][] | null = null;
  let queue: number[] | null = null;
  let leftToRight: boolean | null = null;
  let level: number[] | null = null;
  let size: number | null = null;
  let nodeV: number | null = null;
  let cur: number | null = null;
  let pushing: number | null = null;
  let added: number | null = null;
  let depth: number | null = null;
  let levelLeftToRight = true;
  const vars = (): [string, string][] => [
    ['result', result ? levelsText(result) : '–'],
    ['queue', show(queue?.map(val))],
    ['leftToRight', show(leftToRight)],
    ['level', show(level)],
    ['size', show(size)],
    ['node', show(nodeV === null ? null : val(nodeV))],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        queue: [...(queue ?? [])],
        cur,
        done: [...done],
        pushing,
        level: level ? [...level] : null,
        added,
        levelLeftToRight,
        depth,
      },
    });
  };

  push(1, 'The tree is not empty', 'Дерево не пустое');
  result = [];
  push(3, 'No levels yet: result = []', 'Уровней пока нет: result = []');
  queue = [0];
  push(4, `Put the root, ${val(0)}, in the queue`, `Кладём корень, ${val(0)}, в очередь`);
  leftToRight = true;
  push(5, 'The first level is written left to right', 'Первый уровень пишем слева направо');
  for (let k = 0; ; k++) {
    if (!queue.length) {
      depth = null;
      push(6, 'The queue is empty: every level is written', 'Очередь пуста: все уровни записаны');
      break;
    }
    push(6, `The queue holds ${nodesEn(queue.length)}: one more level`, `В очереди ${nodesRu(queue.length)}: есть ещё уровень`);
    depth = k;
    levelLeftToRight = leftToRight;
    level = [];
    added = null;
    push(7, `Start level ${k}: level = []`, `Начинаем уровень ${k}: level = []`);
    size = queue.length;
    push(8, `Level ${k} is the nodes in the queue now: size = ${size}`, `Уровень ${k} — это узлы, которые сейчас в очереди: size = ${size}`);
    for (let i = 1; i <= size; i++) {
      push(9, `Node ${i} of ${size} on level ${k}`, `Узел ${i} из ${size} на уровне ${k}`);
      const id = queue.shift();
      if (id === undefined) break;
      nodeV = id;
      cur = id;
      added = null;
      const v = val(id);
      push(10, `Take ${v} from the front`, `Берём ${v} из начала очереди`);
      if (leftToRight) {
        push(11, `Level ${k} goes left to right`, `Уровень ${k} идёт слева направо`);
        level.push(v);
        added = level.length - 1;
        push(12, `addBack: ${v} goes at the end, level = ${show(level)}`, `addBack: ${v} встаёт в конец, level = ${show(level)}`);
      } else {
        push(11, `Level ${k} goes right to left`, `Уровень ${k} идёт справа налево`);
        const first = level[0];
        level.unshift(v);
        added = 0;
        push(
          14,
          first === undefined
            ? `addFront: level = ${show(level)}`
            : `addFront: ${v} goes in front of ${first}, level = ${show(level)}. The queue was still read left to right`,
          first === undefined
            ? `addFront: level = ${show(level)}`
            : `addFront: ${v} встаёт перед ${first}, level = ${show(level)}. Очередь при этом читали слева направо`,
        );
      }
      added = null;
      const n = NODES[id];
      if (!n) break;
      const kids = SIDES.map((side) => n[side]).filter((c): c is number => c !== null);
      push(
        15,
        kids.length === 0
          ? `${v} has no children: nothing to queue`
          : kids.length === 1
            ? `${v} has one child: ${val(kids[0] ?? -1)}`
            : `${v}'s children, left first: ${kids.map(val).join(', ')}`,
        kids.length === 0
          ? `У ${v} нет потомков: в очередь ничего`
          : kids.length === 1
            ? `У ${v} один потомок: ${val(kids[0] ?? -1)}`
            : `Потомки ${v}, сначала левый: ${kids.map(val).join(', ')}`,
      );
      for (const c of kids) {
        queue.push(c);
        pushing = c;
        push(16, `Put ${val(c)} at the back of the queue`, `Кладём ${val(c)} в конец очереди`);
        pushing = null;
      }
      done.push(id);
      cur = null;
    }
    result.push(level);
    push(17, `Level ${k} is done: result = ${levelsText(result)}`, `Уровень ${k} готов: result = ${levelsText(result)}`);
    leftToRight = !leftToRight;
    push(
      18,
      `The next level goes ${dirEn(leftToRight)}: leftToRight = ${leftToRight}`,
      `Следующий уровень идёт ${dirRu(leftToRight)}: leftToRight = ${leftToRight}`,
    );
  }
  push(19, `Return ${levelsText(result)}`, `Возвращаем ${levelsText(result)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  const reached = (id: number): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
  const state = (id: number): CellState =>
    id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? 'fr' : 'new';
  const pointer = (child: number): EdgeKind => (child === view.pushing ? 'cur' : reached(child) ? 'tree' : 'new');
  let s = drawBinaryTree(TREE, { state, pointer });
  // The direction of the level being read, at the left edge of its row of nodes.
  const atDepth = NODES.find((n) => n.depth === view.depth);
  if (atDepth) s += text(10, nodeY(atDepth), view.levelLeftToRight ? '→' : '←', 'th', 'start');
  const y = treeBottom(TREE) + 6;
  const items = (view.level ?? []).map((v, i): [number, CellState] => [v, i === view.added ? 'cur' : 'done']);
  s += row(lang === 'ru' ? 'уровень' : 'level', items, y, { sub: lang === 'ru' ? dirRu(view.levelLeftToRight) : dirEn(view.levelLeftToRight), x0: 128 });
  s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map(val), y + 40, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128 });
  return svg(y + 78, s, listText);
}

const walkthrough: Walkthrough<View> = {
  slug: 'binary-tree-zigzag-level-order-traversal',
  pattern: 'bfs',
  titleRu: 'Зигзагообразный обход двоичного дерева',
  hook: T('Plain BFS, but on every other level each value goes to the front of the level list: O(n).', 'Обычный обход в ширину, но на каждом втором уровне значение ставим в начало списка — O(n).'),
  retold: T(
    `Write down the values of a binary tree level by level, turning direction on every level: the top level left to right, the next one right to left, and so on. Our example: the tree [${listText}] in level order — the answer is ${levelsText(ZIGZAG)}.`,
    `Нужно выписать значения двоичного дерева по уровням, на каждом уровне меняя направление: верхний уровень слева направо, следующий справа налево и так далее. Наш пример: дерево [${listText}] по уровням — ответ ${levelsText(ZIGZAG)}.`,
  ),
  example: T(`read [${listText}] level by level, turning on every level.`, `прочитать [${listText}] по уровням, разворачиваясь на каждом уровне.`),
  why: {
    en: [
      'The queue is never turned around: children always go in left first, so each level comes out of it left to right, as in plain level order.',
      'On a right-to-left level each value is put in front of the ones before it, so the level is written reversed at no extra cost.',
      'leftToRight flips after every level, so the directions alternate starting with left to right.',
    ],
    ru: [
      'Очередь никогда не разворачиваем: потомков всегда кладём начиная с левого, поэтому каждый уровень выходит из неё слева направо, как в обычном обходе по уровням.',
      'На уровне справа налево каждое значение ставим перед уже записанными, поэтому уровень получается развёрнутым без лишней работы.',
      'leftToRight меняется после каждого уровня, поэтому направления чередуются, а первый уровень идёт слева направо.',
    ],
  },
  complexity: T(
    'Time O(n): each node enters and leaves the queue once, and addFront takes one step on a double-ended list. Memory O(n): the answer holds every value, the queue at most about two levels.',
    'Время O(n): каждый узел один раз попадает в очередь и один раз выходит, а addFront на двусторонней очереди — один шаг. Память O(n): в ответе все значения, в очереди не больше двух уровней.',
  ),
  code: [
    'function zigzagLevelOrder(root):',
    '    if root is none:',
    '        return []',
    '    result = []',
    '    queue = [root]',
    '    leftToRight = true',
    '    while queue is not empty:',
    '        level = []',
    '        size = queue.size',
    '        repeat size times:',
    '            node = queue.popFront()',
    '            if leftToRight:',
    '                level.addBack(node.val)',
    '            else:',
    '                level.addFront(node.val)',
    '            for each child of node, left first:',
    '                queue.pushBack(child)',
    '        result.add(level)',
    '        leftToRight = not leftToRight',
    '    return result',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current, just written', 'текущий, только что записан')],
    ['done', T('done', 'готов')],
  ],
  frames,
  render,
  check(fs) {
    // Brute force: collect the values by depth with a walk, then reverse every odd depth.
    const byDepth: number[][] = [];
    const walk = (id: number | null, depth: number): void => {
      if (id === null) return;
      const n = NODES[id];
      if (!n) return;
      (byDepth[depth] ??= []).push(n.val);
      walk(n.left, depth + 1);
      walk(n.right, depth + 1);
    };
    walk(0, 0);
    const want = levelsText(byDepth.map((l, d) => (d % 2 ? [...l].reverse() : l)));
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 19 && got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
