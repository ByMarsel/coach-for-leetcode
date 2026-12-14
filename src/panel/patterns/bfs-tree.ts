import { T, svg, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Steps, Text, Variant } from './core.ts';
import { CHILD, IDS, ROOT, SIDES, TREE_BOTTOM, drawTree, slot } from './tree.ts';
import type { Id, Slot } from './tree.ts';

const VAL: Record<Id, number> = { a: 3, b: 9, c: 20, d: 15, e: 7 };
export type View = { queue: Id[]; cur: Id | null; done: Id[]; looking: Slot | null };

const levelsText = (levels: readonly (readonly number[])[]): string => `[${levels.map((l) => show(l)).join(', ')}]`;
const nodesEn = (n: number): string => `${n} ${n === 1 ? 'node' : 'nodes'}`;
const nodesRu = (n: number): string => `${n} ${n === 1 ? 'узел' : n >= 2 && n <= 4 ? 'узла' : 'узлов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: Id[] = [];
  let result: number[][] | null = null;
  let queue: Id[] | null = null;
  let level: number[] | null = null;
  let size: number | null = null;
  let nodeV: Id | null = null;
  let cur: Id | null = null;
  let looking: Slot | null = null;
  const vars = (): [string, string][] => [
    ['result', result ? levelsText(result) : '–'],
    ['queue', show(queue?.map((id) => VAL[id]))],
    ['level', show(level)],
    ['size', show(size)],
    ['node', show(nodeV && VAL[nodeV])],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { queue: [...(queue ?? [])], cur, done: [...done], looking } });
  };
  const finishNode = (): void => {
    if (cur) done.push(cur);
    cur = null;
  };

  result = [];
  push(1, 'No levels yet: result = []', 'Уровней пока нет: result = []');
  queue = [ROOT];
  push(2, `Put the root, ${VAL[ROOT]}, in the queue`, `Кладём корень, ${VAL[ROOT]}, в очередь`);
  for (;;) {
    if (!queue.length) {
      push(3, 'The queue is empty: every level is done', 'Очередь пуста: все уровни готовы');
      break;
    }
    push(
      3,
      `The queue holds ${nodesEn(queue.length)}: one more level`,
      `В очереди ${nodesRu(queue.length)}: есть ещё уровень`,
    );
    const k = result.length;
    level = [];
    push(4, `Start level ${k}: level = []`, `Начинаем уровень ${k}: level = []`);
    size = queue.length;
    push(5, `Level ${k} is the nodes in the queue now: size = ${size}`, `Уровень ${k} — это узлы, которые сейчас в очереди: size = ${size}`);
    for (let i = 1; i <= size; i++) {
      push(6, `Node ${i} of ${size} on level ${k}`, `Узел ${i} из ${size} на уровне ${k}`);
      const head = queue.shift();
      if (head === undefined) break;
      nodeV = head;
      cur = head;
      const v = VAL[head];
      push(7, `Take ${v} from the front`, `Берём ${v} из начала очереди`);
      level.push(v);
      push(8, `Add ${v} to this level: level = ${show(level)}`, `Добавляем ${v} в уровень: level = ${show(level)}`);
      for (const side of SIDES) {
        const line = side === 'left' ? 9 : 11;
        const child = CHILD[head][side];
        looking = slot(head, side);
        if (!child) {
          push(
            line,
            side === 'left' ? `${v} has no left child: skip` : `${v} has no right child: skip`,
            side === 'left' ? `У ${v} нет левого потомка: пропускаем` : `У ${v} нет правого потомка: пропускаем`,
          );
          continue;
        }
        push(
          line,
          side === 'left' ? `${v} has a left child: ${VAL[child]}` : `${v} has a right child: ${VAL[child]}`,
          side === 'left' ? `У ${v} есть левый потомок: ${VAL[child]}` : `У ${v} есть правый потомок: ${VAL[child]}`,
        );
        queue.push(child);
        push(line + 1, `Put ${VAL[child]} at the back of the queue`, `Кладём ${VAL[child]} в конец очереди`);
      }
      looking = null;
      finishNode();
    }
    result.push(level);
    push(13, `Level ${k} is done: result = ${levelsText(result)}`, `Уровень ${k} готов: result = ${levelsText(result)}`);
  }
  push(14, `Return ${levelsText(result)}`, `Возвращаем ${levelsText(result)}`);
  return f;
}

// The card's default run, so its idea and how are required here.
const variant: Variant<View> & { idea: Text; how: Steps } = {
  id: 'tree',
  label: T('Tree nodes', 'Узлы дерева'),
  example: T(
    'list the values of a binary tree level by level: the root, then its children, then their children. Each node is an object with val, left and right; a missing child is none. Answer: [[3], [9, 20], [15, 7]].',
    'выписать значения двоичного дерева по уровням: корень, потом его детей, потом их детей. Каждый узел — объект с полями val, left и right; отсутствующий потомок — none. Ответ: [[3], [9, 20], [15, 7]].',
  ),
  idea: T(
    'Spread out in waves: first everything next to the start, then everything one step further. So each place is first reached by the shortest path, and no paths have to be tried.',
    'Обходим волнами: сначала всё рядом со стартом, потом всё на шаг дальше. Поэтому до каждого места доходим впервые по самому короткому пути, и перебирать пути не нужно.',
  ),
  how: {
    en: [
      'If the root can be none, return the empty answer first.',
      'Put the root in the queue.',
      'Each round, read size = queue.size and take exactly that many nodes: they are one level.',
      'Put each node\'s left and right child at the back, skipping none. For the rightmost value, an average or a zigzag, change only what you do with each level.',
    ],
    ru: [
      'Если корень может быть none, сразу верни пустой ответ.',
      'Положи корень в очередь.',
      'В начале каждого круга запомни size = queue.size и возьми ровно столько узлов: это один уровень.',
      'Клади левого и правого потомка каждого узла в конец, пропуская none. Для самого правого значения, среднего или зигзага меняется только то, что ты делаешь с уровнем.',
    ],
  },
  code: [
    'function levelOrder(root):',
    '    result = []',
    '    queue = [root]',
    '    while queue is not empty:',
    '        level = []',
    '        size = queue.size',
    '        repeat size times:',
    '            node = queue.popFront()',
    '            level.add(node.val)',
    '            if node.left is not none:',
    '                queue.pushBack(node.left)',
    '            if node.right is not none:',
    '                queue.pushBack(node.right)',
    '        result.add(level)',
    '    return result',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current', 'текущий')],
    ['done', T('done', 'готов')],
    ['out', T('none: an empty child', 'none: пустой потомок')],
  ],
  frames,
  render(view, lang) {
    const reached = (id: Id): boolean => view.done.includes(id) || view.queue.includes(id) || view.cur === id;
    const state = (id: Id): CellState =>
      id === view.cur ? 'cur' : view.done.includes(id) ? 'done' : view.queue.includes(id) ? 'fr' : 'new';
    const pointer = (s: Slot): EdgeKind => {
      if (s === view.looking) return 'cur';
      const [id, side] = s.split('.') as [Id, 'left' | 'right'];
      const child = CHILD[id][side];
      return child && reached(child) ? 'tree' : 'new';
    };
    let s = drawTree({ label: (id) => VAL[id], state, nil: (at) => (at === view.looking ? 'cur' : 'out'), pointer });
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue.map((id) => VAL[id]), TREE_BOTTOM + 14, {
      sub: lang === 'ru' ? 'начало слева' : 'front on the left',
      x0: 112,
    });
    return svg(TREE_BOTTOM + 52, s);
  },
  check(fs) {
    const levels: number[][] = [];
    const walk = (id: Id | null, depth: number): void => {
      if (!id) return;
      (levels[depth] ??= []).push(VAL[id]);
      walk(CHILD[id].left, depth + 1);
      walk(CHILD[id].right, depth + 1);
    };
    walk(ROOT, 0);
    const got = fs.at(-1)?.vars.find(([k]) => k === 'result')?.[1];
    const want = levelsText(levels);
    return got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default variant;
