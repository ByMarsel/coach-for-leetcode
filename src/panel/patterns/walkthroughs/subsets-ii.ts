// 90. Subsets II, on our own [3, 1, 3]. Sorting puts the two 3s side by side; then, within one call, a number equal to
// the one just before it starts the same branch again and is skipped, while deeper down the second 3 may still follow
// the first, which gives [3, 3].
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree, treeLabel } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const INPUT = [3, 1, 3];
export const SORTED = [...INPUT].sort((a, b) => a - b);
const N = SORTED.length;
type Item = [string | number, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  nums: number[];
  numsSt: CellState[];
  path: Item[];
  results: Item[];
};

// A node id lists the indices taken on the way to it, as digits: '' is the root, '12' the path [3, 3].
const values = (id: string): number[] => [...id].map((d) => SORTED[Number(d)] ?? 0);
// A repeat: within one call, an index past start whose number equals the one before it.
const repeat = (start: number, i: number): boolean => i > start && SORTED[i] === SORTED[i - 1];
const NODES: TreeNode[] = [];
const grow = (id: string, parent: string | null, cut = false): void => {
  NODES.push({ id, parent, label: treeLabel(values(id)), cut });
  if (cut) return;
  const start = id ? Number(id.at(-1)) + 1 : 0;
  for (let i = start; i < N; i++) grow(id + i, id, repeat(start, i));
};
grow('', null);
export const TREE = layoutTree(NODES, { levelH: 38 });
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...INPUT];
  const calls: { id: string; start: number; i: number | null }[] = [];
  const finished = new Set<string>();
  const skipped = new Set<string>();
  const chosen: number[] = [];
  const saved: number[][] = [];
  let path: number[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let skipNow = false;
  let grew: 'path' | 'results' | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['nums', show(nums)],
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
    for (const id of skipped) {
      st[id] = 'alt';
      ed[id] = 'alt';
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
      nums: [...nums],
      numsSt: nums.map((_, k): CellState => (!t ? 'new' : k === t.i ? (skipNow ? 'alt' : 'cur') : k < t.start ? 'out' : 'new')),
      path: p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']),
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
    const record = stack.enter('buildSubsets', `${show(SORTED)}, ${start}, path, results`, ['path', show(chosen)]);
    saved.push([...chosen]);
    record.saved = true;
    grew = 'results';
    push(
      8,
      chosen.length ? `Save a copy of ${show(path)}: it is subset ${saved.length}` : 'Save a copy of [ ]: the empty set is a subset too',
      chosen.length ? `Сохраняем копию ${show(path)}: это подмножество № ${saved.length}` : 'Сохраняем копию [ ]: пустое множество — тоже подмножество',
    );
    if (start === N)
      push(9, `start = ${start}: no index comes after the last one, the loop does not run. Go back up`, `start = ${start}: индексов дальше нет, цикл не выполняется. Поднимаемся`);
    for (let i = start; i < N; i++) {
      me.i = i;
      const v = SORTED[i] ?? 0;
      const prev = SORTED[i - 1];
      if (i > start) {
        if (repeat(start, i)) {
          skipNow = true;
          skipped.add(id + i);
          const again = show([...chosen, v]);
          push(
            10,
            !id
              ? `i = ${i}: nums[${i}] = ${v} equals nums[${i - 1}], and i > start. The branch from the first ${v} already made every subset that starts with ${v}: ${again} again would only repeat them. Skip`
              : `i = ${i}: nums[${i}] = ${v} equals nums[${i - 1}], and i > start: ${again} was already built with the first ${v}. Skip`,
            !id
              ? `i = ${i}: nums[${i}] = ${v} равно nums[${i - 1}], и i > start. Ветка первой ${v} уже собрала все подмножества, которые начинаются с ${v}: ещё раз ${again} только повторила бы их. Пропускаем`
              : `i = ${i}: nums[${i}] = ${v} равно nums[${i - 1}], и i > start: ${again} уже собрано с первой ${v}. Пропускаем`,
          );
          skipNow = false;
          continue;
        }
        push(
          10,
          `i = ${i}: nums[${i}] = ${v} differs from nums[${i - 1}] = ${prev}: not a repeat`,
          `i = ${i}: nums[${i}] = ${v} не равно nums[${i - 1}] = ${prev}: не повтор`,
        );
      }
      chosen.push(v);
      grew = 'path';
      // The second 3 right after the first one, at i == start: no check, so [.., 3, 3] is built.
      const both = i > 0 && i === start && prev === v;
      push(
        11,
        both
          ? `i = ${i} = start: the first number this call may take, so no repeat check. The second ${v} joins the first: path = ${show(path)}`
          : `i = ${i}: add ${v}, path = ${show(path)}`,
        both
          ? `i = ${i} = start: это первое число, которое может взять этот вызов, поэтому проверки на повтор нет. Вторая ${v} встаёт за первой: path = ${show(path)}`
          : `i = ${i}: добавляем ${v}, path = ${show(path)}`,
      );
      going = id + i;
      push(12, `Go down: buildSubsets with start = ${i + 1}, only numbers after index ${i} may join`, `Спускаемся: buildSubsets с start = ${i + 1}, добавлять можно только числа после индекса ${i}`);
      going = null;
      explore(id + i, i + 1);
      me.i = i;
      // The step back on the call line (MAR-267), then the line after it.
      push(
        12,
        `buildSubsets with start = ${i + 1} is done: back on the call line with path = ${show(path)}`,
        `buildSubsets с start = ${i + 1} закончил: вернулись на строку вызова, path = ${show(path)}`,
      );
      chosen.pop();
      push(13, `Remove ${v}: path = ${show(path)}`, `Убираем ${v}: path = ${show(path)}`);
    }
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('subsetsWithDup', show(INPUT));
  push(0, `Find every different subset of ${show(INPUT)}: 3 appears twice`, `Ищем все разные подмножества ${show(INPUT)}: 3 встречается дважды`);
  nums.splice(0, N, ...SORTED);
  push(1, `Sort: ${show(INPUT)} → ${show(SORTED)}. Equal numbers now stand side by side`, `Сортируем: ${show(INPUT)} → ${show(SORTED)}. Равные числа теперь стоят рядом`);
  path = chosen;
  push(2, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(3, 'No subsets saved yet', 'Сохранённых подмножеств пока нет');
  push(4, 'Start at the root: buildSubsets with start = 0', 'Начинаем с корня: buildSubsets с start = 0');
  explore('', 0);
  push(4, 'buildSubsets with start = 0 is done: every subset is saved', 'buildSubsets с start = 0 закончил: все подмножества сохранены');
  root.ret = showResults(results);
  push(
    5,
    `Return ${saved.length} subsets: two branches were skipped, so none repeats`,
    `Возвращаем ${saved.length} подмножеств: две ветки пропущены, поэтому повторов нет`,
  );
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line('nums', y0);
  view.numsSt.forEach((st, k) => (s += text(84 + k * 36 + 15, y0 - 7, k, 'ts') + cell(84 + k * 36, y0 + 4, 30, 26, st, view.nums[k])));
  s += line(lang === 'ru' ? 'путь' : 'path', y0 + 36);
  if (!view.path.length) s += text(84, y0 + 51, '—', 'ts', 'start');
  view.path.forEach(([v, st], k) => (s += cell(84 + k * 36, y0 + 38, 30, 26, st, v)));
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 70);
  if (!view.results.length) s += text(8, y0 + 105, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(8 + (k % 6) * 58, y0 + 92 + Math.floor(k / 6) * 32, 52, 26, st, v)));
  return svg(y0 + 124, s, `subsets of ${show(INPUT)} without repeats`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'subsets-ii',
  pattern: 'backtracking',
  titleRu: 'Подмножества II',
  hook: T('Sort, then backtrack and skip a number equal to the previous one in the same loop: O(n × 2ⁿ).', 'Сортируем и перебираем с возвратом, пропуская в одном цикле число, равное предыдущему, — O(n × 2ⁿ).'),
  retold: T(
    `You get a list of numbers, and some of them may repeat. Return every different subset: every group you can pick, from none of the numbers to all of them, with no group twice, even when equal numbers make it in another way. Our example: ${show(INPUT)} has 6 such subsets: [ ], [1], [1, 3], [1, 3, 3], [3] and [3, 3].`,
    `Дан список чисел, и некоторые могут повторяться. Нужно вернуть все разные подмножества: все наборы, которые можно выбрать, от пустого до всех чисел, и ни один набор дважды, даже если равные числа дают его другим способом. Наш пример: у ${show(INPUT)} 6 таких подмножеств: [ ], [1], [1, 3], [1, 3, 3], [3] и [3, 3].`,
  ),
  example: T(
    `every different subset of ${show(INPUT)}. Watch the second 3: at the root it is skipped, since [3] is already there, but right after the first 3 it is allowed, and gives [3, 3].`,
    `все разные подмножества ${show(INPUT)}. Смотрите на вторую 3: в корне её пропускаем, ведь [3] уже есть, а сразу после первой 3 её берём, и получается [3, 3].`,
  ),
  why: {
    en: [
      'After sorting, equal numbers stand side by side, so a repeat is easy to see: it equals the number just before it.',
      'Within one call, a branch that starts with a repeat would build the same subsets as the branch of the first copy, so i > start with nums[i] == nums[i - 1] is skipped.',
      'At i == start the number follows the one just taken, not a sibling branch, so a second 3 after the first one is new: that is how [3, 3] and [1, 3, 3] appear exactly once.',
    ],
    ru: [
      'После сортировки равные числа стоят рядом, поэтому повтор легко заметить: он равен числу прямо перед ним.',
      'В одном вызове ветка, которая начинается с повтора, собрала бы те же подмножества, что ветка первой копии, поэтому i > start при nums[i] == nums[i - 1] пропускаем.',
      'При i == start число встаёт за только что взятым, а не начинает соседнюю ветку, поэтому вторая 3 после первой даёт новое: так [3, 3] и [1, 3, 3] появляются ровно один раз.',
    ],
  },
  complexity: T(
    'Time O(n × 2ⁿ): sorting is O(n log n), then at most 2ⁿ calls, each copying a path of up to n numbers. Memory O(n) besides the answer: the path and the call stack are at most n deep.',
    'Время O(n × 2ⁿ): сортировка — O(n log n), потом не больше 2ⁿ вызовов, и каждый копирует путь длиной до n. Память O(n) помимо ответа: путь и стек вызовов не глубже n.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/subsets-ii.ts') },
  code: [
    'function subsetsWithDup(nums):',
    '    sort(nums)  // equal numbers side by side',
    '    path = []',
    '    results = []',
    '    buildSubsets(nums, 0, path, results)',
    '    return results',
    '',
    'function buildSubsets(nums, start, path, results):',
    '    results.add(copy(path))',
    '    for i from start to len(nums) - 1:',
    '        if i > start and nums[i] == nums[i-1]: continue',
    '        path.add(nums[i])',
    '        buildSubsets(nums, i + 1, path, results)',
    '        path.removeLast()',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('saved subset', 'сохранённое подмножество')],
    ['alt', T('skipped: repeats the branch before it', 'пропущено: повторяет ветку перед ним')],
    ['out', T('before start: out of reach', 'до start: недоступно')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: one pick per bit mask, kept once per different sorted content.
    const want = new Set<string>();
    for (let mask = 0; mask < 2 ** N; mask++)
      want.add(
        INPUT.filter((_, j) => (mask >> j) & 1)
          .sort((a, b) => a - b)
          .join(),
      );
    const keys = got.map((s) => [...s].sort((a, b) => a - b).join());
    const ok = keys.length === want.size && new Set(keys).size === keys.length && keys.every((k) => want.has(k));
    return ok ? { ok: true } : { ok: false, msg: `results ${shown}, want ${[...want].join(' | ')}` };
  },
};

export default walkthrough;
