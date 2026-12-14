// 46. Permutations, on our own [4, 5, 6]. Unlike the card's variant, which keeps a used array beside a path, this run
// orders the numbers in place: it swaps each candidate to the front of the part still free, and swaps it back after.
import { T, array, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree, treeLabel } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const NUMS = [4, 5, 6];
const N = NUMS.length;
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  nums: number[];
  states: CellState[];
  start: number | null;
  i: number | null;
  results: Item[];
};

// A node id lists the numbers fixed at the front on the way to it, as digits: '' is the root, '65' the front [6, 5].
// The tree is built by the same swaps the run makes, so its branches come in the run's order.
const NODES: TreeNode[] = [];
const build = (a: number[], start: number, id: string, parent: string | null): void => {
  NODES.push({ id, parent, label: treeLabel([...id]) });
  for (let i = start; i < N; i++) {
    const b = [...a];
    [b[start], b[i]] = [b[i] ?? 0, b[start] ?? 0];
    build(b, start + 1, id + b[start], id);
  }
};
build(NUMS, 0, '', null);
export const TREE = layoutTree(NODES, { levelH: 38 });
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nums = [...NUMS];
  const calls: { id: string; start: number; i: number | null }[] = [];
  const finished = new Set<string>();
  const saved: number[][] = [];
  let results: number[][] | null = null;
  let going: string | null = null;
  let swapped: [number, number] | null = null;
  let saving = false;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['start', show(top()?.start)],
    ['i', show(top()?.i)],
    ['nums', show(nums)],
    ['results', showResults(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = id.length === N ? 'done' : 'out';
      ed[id] = 'out';
    }
    calls.forEach(({ id }, k) => {
      st[id] = k === calls.length - 1 ? 'cur' : 'fr';
      ed[id] = 'cur';
    });
    if (going) ed[going] = 'cur';
    const t = top();
    return {
      st,
      ed,
      nums: [...nums],
      states: nums.map((_, k): CellState => {
        if (saving) return 'done';
        if (swapped && (k === swapped[0] || k === swapped[1])) return 'cur';
        return t && k < t.start ? 'fr' : 'new';
      }),
      start: t?.start ?? null,
      i: t?.i ?? null,
      results: (results ?? []).map((s, k, all): Item => [s.join(','), saving && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
  };
  const swap = (a: number, b: number): void => {
    [nums[a], nums[b]] = [nums[b] ?? 0, nums[a] ?? 0];
  };

  const arrange = (id: string, start: number): void => {
    const me = { id, start, i: null as number | null };
    calls.push(me);
    const record = stack.enter('arrange', `nums, ${start}, results`, ['nums', show(nums)]);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (start === N) {
      const first = !saved.length;
      push(6, `In arrange with start = ${N} = len(nums): every position is fixed`, `В arrange с start = ${N} = len(nums): все позиции заняты`);
      saved.push([...nums]);
      record.saved = true;
      saving = true;
      const odd = saved.length === 5;
      push(
        7,
        first
          ? `Save a copy: ${show(nums)} is order 1`
          : odd
            ? `Save ${show(nums)}, order 5: it comes before [6, 4, 5], not sorted, but each order comes exactly once`
            : `Save ${show(nums)}, order ${saved.length}`,
        first
          ? `Сохраняем копию: ${show(nums)} — порядок № 1`
          : odd
            ? `Сохраняем ${show(nums)}, порядок № 5: он идёт раньше [6, 4, 5], не по возрастанию, но каждый порядок встречается ровно один раз`
            : `Сохраняем ${show(nums)}, порядок № ${saved.length}`,
      );
      saving = false;
      push(8, `Go back up from ${show(nums)}`, `Поднимаемся из ${show(nums)}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    push(
      6,
      `In arrange with start = ${start}: ${start} < ${N} = len(nums), position ${start} is still open`,
      `В arrange с start = ${start}: ${start} < ${N} = len(nums), позиция ${start} ещё свободна`,
    );
    for (let i = start; i < N; i++) {
      me.i = i;
      swapped = [start, i];
      swap(start, i);
      const v = nums[start] ?? 0;
      push(
        10,
        i === start
          ? `i = ${i}: swap nums[${start}] with itself, ${v} stays at position ${start}`
          : `i = ${i}: swap nums[${start}] and nums[${i}], ${v} goes to position ${start}: nums = ${show(nums)}`,
        i === start
          ? `i = ${i}: меняем nums[${start}] с самим собой, ${v} остаётся на позиции ${start}`
          : `i = ${i}: меняем nums[${start}] и nums[${i}], ${v} встаёт на позицию ${start}: nums = ${show(nums)}`,
      );
      swapped = null;
      going = id + v;
      push(
        11,
        start + 1 < N
          ? `${v} is fixed at position ${start}: arrange with start = ${start + 1} orders the rest`
          : `${v} is fixed at the last position: arrange with start = ${start + 1}`,
        start + 1 < N
          ? `${v} закреплено на позиции ${start}: arrange с start = ${start + 1} расставит остальные`
          : `${v} закреплено на последней позиции: arrange с start = ${start + 1}`,
      );
      going = null;
      arrange(id + v, start + 1);
      me.i = i;
      // The step back on the call line (MAR-267), then the undo.
      push(
        11,
        `arrange with start = ${start + 1} is done: back on the call line with nums = ${show(nums)}`,
        `arrange с start = ${start + 1} закончил: вернулись на строку вызова, nums = ${show(nums)}`,
      );
      swapped = [start, i];
      swap(start, i);
      push(
        12,
        i === start
          ? `Undo the swap of nums[${start}] with itself, nothing moves`
          : start === 0
            ? `At the root: swap nums[0] and nums[${i}] again, nums = ${show(nums)} as at the start${i + 1 < N ? `, so nums[${i + 1}] is swapped to the front from the same order` : ': the loop is over'}`
            : `Undo: swap nums[${start}] and nums[${i}] again, nums = ${show(nums)}`,
        i === start
          ? `Отменяем обмен nums[${start}] с самим собой, ничего не двигается`
          : start === 0
            ? `В корне: ещё раз меняем nums[0] и nums[${i}], nums = ${show(nums)}, как в начале${i + 1 < N ? `, поэтому nums[${i + 1}] встанет вперёд из того же порядка` : ': цикл закончен'}`
            : `Отменяем: ещё раз меняем nums[${start}] и nums[${i}], nums = ${show(nums)}`,
      );
      swapped = null;
    }
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('permute', show(NUMS));
  push(0, `Find every order of ${show(NUMS)}`, `Ищем все перестановки ${show(NUMS)}`);
  results = saved;
  push(1, 'No orders saved yet', 'Сохранённых порядков пока нет');
  push(2, 'Start with position 0: arrange with start = 0', 'Начинаем с позиции 0: arrange с start = 0');
  arrange('', 0);
  push(2, 'arrange with start = 0 is done: every order is saved', 'arrange с start = 0 закончил: все порядки сохранены');
  root.ret = showResults(results);
  push(3, `Return all ${saved.length} orders`, `Возвращаем все ${saved.length} порядков`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 30;
  s += text(8, y0 + 15, 'nums', 'th', 'start');
  const a = array({
    values: view.nums,
    states: view.states,
    y: y0,
    w: 34,
    h: 30,
    x0: 96,
    ptrs: [
      [view.start, 'start'],
      [view.i, 'i'],
    ],
  });
  s += a.svg;
  const y1 = y0 + 30 + 40;
  s += text(8, y1, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
  if (!view.results.length) s += text(8, y1 + 27, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(8 + k * 58, y1 + 14, 52, 26, st, v)));
  return svg(y1 + 50, s, `orders of ${show(NUMS)}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'permutations',
  pattern: 'backtracking',
  titleRu: 'Перестановки',
  hook: T('Swap each free number into place start, recurse, swap it back: O(n × n!) for all orders.', 'Ставим каждое свободное число на место start обменом, уходим глубже и меняем назад, O(n × n!).'),
  retold: T(
    `You get a list of different numbers. Return every order they can stand in, each once, in any order. Our example: ${show(NUMS)} has 3! = 6 orders, from [4, 5, 6] to [6, 5, 4].`,
    `Дан список разных чисел. Нужно вернуть все порядки, в которых они могут стоять, каждый по разу, в любом порядке. Наш пример: у ${show(NUMS)} 3! = 6 перестановок, от [4, 5, 6] до [6, 5, 4].`,
  ),
  example: T(
    `every order of ${show(NUMS)}, made by swaps in the list itself. Watch the root: after each branch the second swap puts the list back to [4, 5, 6], and swapping 4 with 6 gives [6, 5, 4] before [6, 4, 5].`,
    `все перестановки ${show(NUMS)}, собранные обменами в самом списке. Смотрите на корень: после каждой ветки второй обмен возвращает список к [4, 5, 6], а обмен 4 и 6 даёт [6, 5, 4] раньше, чем [6, 4, 5].`,
  ),
  why: {
    en: [
      'The part before start is fixed; swapping each of nums[start..] into position start tries every number still free there, once each, so every order is built exactly once.',
      'The second swap undoes the first: when a call comes back, the list is exactly as it was, so the next i swaps from the same order and no number is lost or repeated.',
      'When start reaches the end, every position is fixed and the list itself is one order: a copy of it is saved.',
    ],
    ru: [
      'Часть до start закреплена; обмен каждого из nums[start..] на позицию start пробует там каждое ещё свободное число по одному разу, поэтому каждый порядок собирается ровно один раз.',
      'Второй обмен отменяет первый: когда вызов вернулся, список ровно такой, каким был, поэтому следующий i меняет числа в том же порядке, и ни одно число не теряется и не повторяется.',
      'Когда start доходит до конца, все позиции закреплены и сам список — один из порядков: сохраняется его копия.',
    ],
  },
  complexity: T(
    'Time O(n × n!): n! orders, each copied in n steps; the calls above the leaves add fewer than that again. Memory O(n) besides the answer: the swaps work in the list itself, and the call stack is n deep.',
    'Время O(n × n!): n! порядков, каждый копируется за n шагов; вызовы над листьями добавляют меньше этого. Память O(n) помимо ответа: обмены идут в самом списке, а стек вызовов глубиной n.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/permutations.ts') },
  code: [
    'function permute(nums):',
    '    results = []',
    '    arrange(nums, 0, results)',
    '    return results',
    '',
    'function arrange(nums, start, results):  // fix nums[start]',
    '    if start == len(nums):',
    '        results.add(copy(nums))',
    '        return',
    '    for i from start to len(nums) - 1:',
    '        swap nums[start], nums[i]  // nums[i] to start',
    '        arrange(nums, start + 1, results)',
    '        swap nums[start], nums[i]  // undo',
  ],
  legend: [
    ['new', T('not reached yet; position still free', 'ещё не были; позиция свободна')],
    ['fr', T('on the way here; position fixed', 'по пути сюда; позиция закреплена')],
    ['cur', T('this step; the two numbers swapped', 'этот шаг; два числа, которые меняем')],
    ['done', T('saved order', 'сохранённый порядок')],
    ['out', T('finished', 'завершено')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: every sequence of n picks, kept when no number repeats.
    const want: number[][] = [];
    for (let code = 0; code < N ** N; code++) {
      const seq = Array.from({ length: N }, (_, k) => NUMS[Math.floor(code / N ** (N - 1 - k)) % N] ?? 0);
      if (new Set(seq).size === N) want.push(seq);
    }
    const key = (all: readonly number[][]): string => all.map((s) => s.join()).sort().join('|');
    return got.length === want.length && new Set(got.map((s) => s.join())).size === got.length && key(got) === key(want)
      ? { ok: true }
      : { ok: false, msg: `results ${shown}` };
  },
};

export default walkthrough;
