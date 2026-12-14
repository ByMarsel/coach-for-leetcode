// 78. Subsets, on our own [2, 5, 8]. Unlike the card, which decides take or skip for each number, every call here is a
// subset: it saves its path at once, then grows it only with numbers after the last one taken, so no subset comes twice.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree, treeLabel } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const NUMS = [2, 5, 8];
const N = NUMS.length;
type Item = [string | number, CellState];
type View = { st: Record<string, CellState>; ed: Record<string, EdgeKind>; nums: CellState[]; path: Item[]; results: Item[] };

// A node id lists the indices taken on the way to it, as digits: '' is the root, '02' the path [2, 8].
const values = (id: string): number[] => [...id].map((d) => NUMS[Number(d)] ?? 0);
const NODES: TreeNode[] = [];
const grow = (id: string, parent: string | null): void => {
  NODES.push({ id, parent, label: treeLabel(values(id)) });
  for (let i = id ? Number(id.at(-1)) + 1 : 0; i < N; i++) grow(id + i, id);
};
grow('', null);
export const TREE = layoutTree(NODES, { levelH: 38 });
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { id: string; start: number; i: number | null }[] = [];
  const finished = new Set<string>();
  const chosen: number[] = [];
  const saved: number[][] = [];
  let path: number[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let dropped: number | null = null;
  let grew: 'path' | 'results' | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['nums', show(NUMS)],
    ['start', show(top()?.start)],
    ['i', show(top()?.i)],
    ['path', show(path)],
    ['results', showResults(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = 'done';
      ed[id] = 'out';
    }
    calls.forEach(({ id }, k) => {
      st[id] = k === calls.length - 1 ? 'cur' : 'fr';
      ed[id] = 'cur';
    });
    if (going) ed[going] = 'cur';
    const t = top();
    const p = path ?? [];
    return {
      st,
      ed,
      nums: NUMS.map((_, k): CellState => (!t ? 'new' : k === t.i ? 'cur' : k < t.start ? 'out' : 'new')),
      path: [...p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']), ...(dropped === null ? [] : [[dropped, 'out'] as Item])],
      results: (results ?? []).map((s, k, all): Item => [treeLabel(s), grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };

  const explore = (id: string, start: number): void => {
    const me = { id, start, i: null as number | null };
    calls.push(me);
    const record = stack.enter('buildSubsets', `${show(NUMS)}, ${start}, path, results`, ['path', show(chosen)]);
    saved.push([...chosen]);
    record.saved = true;
    grew = 'results';
    push(
      7,
      chosen.length ? `Save a copy of ${show(path)}: it is subset ${saved.length}` : 'Save a copy of [ ]: the empty set is a subset too',
      chosen.length ? `Сохраняем копию ${show(path)}: это подмножество № ${saved.length}` : 'Сохраняем копию [ ]: пустое множество — тоже подмножество',
    );
    if (start === N) {
      push(
        8,
        `start = ${start}: no number comes after ${NUMS[N - 1]}, the loop does not run. Go back up`,
        `start = ${start}: после ${NUMS[N - 1]} чисел нет, цикл не выполняется. Поднимаемся`,
      );
    }
    for (let i = start; i < N; i++) {
      me.i = i;
      const v = NUMS[i] ?? 0;
      chosen.push(v);
      grew = 'path';
      push(9, `i = ${i}: add ${v}, path = ${show(path)}`, `i = ${i}: добавляем ${v}, path = ${show(path)}`);
      going = id + i;
      // Back at the root the second number starts its own branch: the numbers before it are out of reach from now on.
      const late = !id && i === 1;
      push(
        10,
        late
          ? `Go down: buildSubsets with start = ${i + 1}. It looks only after ${v}, so ${NUMS[0]} never joins ${v} here: [${v}, ${NUMS[0]}] would be [${NUMS[0]}, ${v}] again`
          : i + 1 < N
            ? `Go down: buildSubsets with start = ${i + 1}, only numbers after ${v} may join`
            : `Go down: buildSubsets with start = ${i + 1}, ${v} is the last number`,
        late
          ? `Спускаемся: buildSubsets с start = ${i + 1}. Он смотрит только после ${v}, поэтому ${NUMS[0]} здесь к ${v} не добавится: [${v}, ${NUMS[0]}] — это снова [${NUMS[0]}, ${v}]`
          : i + 1 < N
            ? `Спускаемся: buildSubsets с start = ${i + 1}, добавлять можно только числа после ${v}`
            : `Спускаемся: buildSubsets с start = ${i + 1}, ${v} — последнее число`,
      );
      going = null;
      explore(id + i, i + 1);
      me.i = i;
      // The step back on the call line (MAR-267), then the line after it.
      push(
        10,
        `buildSubsets with start = ${i + 1} is done: back on the call line with path = ${show(path)}`,
        `buildSubsets с start = ${i + 1} закончил: вернулись на строку вызова, path = ${show(path)}`,
      );
      dropped = chosen.pop() ?? null;
      push(11, `Remove ${v}: path = ${show(path)}`, `Убираем ${v}: path = ${show(path)}`);
      dropped = null;
    }
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('subsets', show(NUMS));
  push(0, `Find every subset of ${show(NUMS)}`, `Ищем все подмножества ${show(NUMS)}`);
  path = chosen;
  push(1, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(2, 'No subsets saved yet', 'Сохранённых подмножеств пока нет');
  push(3, 'Start at the root: buildSubsets with start = 0, any number may come first', 'Начинаем с корня: buildSubsets с start = 0, первым может быть любое число');
  explore('', 0);
  push(3, 'buildSubsets with start = 0 is done: every subset is saved', 'buildSubsets с start = 0 закончил: все подмножества сохранены');
  root.ret = showResults(results);
  push(4, `Return all ${saved.length} subsets: each call saved one`, `Возвращаем все ${saved.length} подмножеств: каждый вызов сохранил одно`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line('nums', y0);
  view.nums.forEach((st, k) => (s += text(84 + k * 36 + 15, y0 - 7, k, 'ts') + cell(84 + k * 36, y0 + 4, 30, 26, st, NUMS[k])));
  s += line(lang === 'ru' ? 'путь' : 'path', y0 + 36);
  if (!view.path.length) s += text(84, y0 + 51, '—', 'ts', 'start');
  view.path.forEach(([v, st], k) => (s += cell(84 + k * 36, y0 + 38, 30, 26, st, v)));
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 70);
  if (!view.results.length) s += text(8, y0 + 105, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(8 + (k % 6) * 58, y0 + 92 + Math.floor(k / 6) * 32, 52, 26, st, v)));
  return svg(y0 + 156, s, `subsets of ${show(NUMS)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'subsets',
  pattern: 'backtracking',
  titleRu: 'Подмножества',
  hook: T('Backtrack, adding only numbers after the last one taken and saving every path: O(n × 2ⁿ).', 'Перебор с возвратом: берём только числа после последнего взятого и сохраняем каждый путь — O(n × 2ⁿ).'),
  retold: T(
    `You get a list of different numbers. Return every subset of it: every group you can pick, from none of the numbers to all of them, each group once, in any order. Our example: ${show(NUMS)} has 2³ = 8 subsets, [ ] and [2] through [2, 5, 8].`,
    `Дан список разных чисел. Нужно вернуть все его подмножества: все наборы, которые можно выбрать, от пустого до всех чисел сразу, каждый набор один раз, в любом порядке. Наш пример: у ${show(NUMS)} 2³ = 8 подмножеств, от [ ] и [2] до [2, 5, 8].`,
  ),
  example: T(
    `every subset of ${show(NUMS)}. Watch the root move on to 5: from there only 8 can join, so [5, 2], the same as [2, 5], never comes up.`,
    `все подмножества ${show(NUMS)}. Смотрите, как корень переходит к 5: дальше к ней может добавиться только 8, поэтому [5, 2] — то же, что [2, 5], — не появится.`,
  ),
  why: {
    en: [
      'Every call stands for one subset, the path that led to it, so saving at the start of each call saves every subset; the tree has exactly 2ⁿ calls.',
      'A call adds only numbers after the last one taken (start = i + 1). Each subset is then built in one order only, smallest index first, so none is saved twice.',
      'Removing the number after the call comes back leaves the path as it was before it, so the next number of the loop starts from the same subset.',
    ],
    ru: [
      'Каждый вызов — это одно подмножество, путь, который к нему привёл, поэтому сохранение в начале вызова сохраняет все подмножества; в дереве ровно 2ⁿ вызовов.',
      'Вызов добавляет только числа после последнего взятого (start = i + 1). Тогда каждое подмножество собирается в одном порядке, по возрастанию индексов, и ни одно не сохраняется дважды.',
      'Число убирается, когда вызов вернулся, и путь становится прежним, поэтому следующее число цикла начинает с того же подмножества.',
    ],
  },
  complexity: T(
    'Time O(n × 2ⁿ): 2ⁿ calls, and each copies a path of up to n numbers. Memory O(n) besides the answer: the path and the call stack are at most n deep.',
    'Время O(n × 2ⁿ): 2ⁿ вызовов, и каждый копирует путь длиной до n. Память O(n) помимо ответа: путь и стек вызовов не глубже n.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/subsets.ts') },
  code: [
    'function subsets(nums):',
    '    path = []',
    '    results = []',
    '    buildSubsets(nums, 0, path, results)',
    '    return results',
    '',
    'function buildSubsets(nums, start, path, results):',
    '    results.add(copy(path))  // each call is one',
    '    for i from start to len(nums) - 1:',
    '        path.add(nums[i])',
    '        buildSubsets(nums, i + 1, path, results)',
    '        path.removeLast()',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('saved subset', 'сохранённое подмножество')],
    ['out', T('out of reach (before start) or just removed', 'недоступно (до start) или только что убрано')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: one subset per bit mask.
    const want: number[][] = [];
    for (let mask = 0; mask < 2 ** N; mask++) want.push(NUMS.filter((_, j) => (mask >> j) & 1));
    const key = (all: readonly number[][]): string => all.map((s) => [...s].sort((a, b) => a - b).join()).sort().join('|');
    return got.length === want.length && key(got) === key(want) ? { ok: true } : { ok: false, msg: `results ${shown}` };
  },
};

export default walkthrough;
