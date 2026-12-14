// 77. Combinations, on our own n = 4, k = 3. Numbers go into the path in increasing order, each call starting after the
// last one taken, and the loop stops early: a start that leaves fewer numbers than places still to fill is never tried.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree, treeLabel } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const N = 4;
export const K = 3;
const NUMBERS = Array.from({ length: N }, (_, j) => j + 1);
type Item = [string | number, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  numsSt: CellState[];
  path: Item[];
  results: Item[];
};

// A node id is its path written as digits: '' is the root, '13' the path [1, 3].
const values = (id: string): number[] => [...id].map(Number);
// The last x a call may try: after it there must be room for the numbers still to place.
const last = (pathLen: number): number => N - (K - pathLen) + 1;
const NODES: TreeNode[] = [];
const grow = (id: string, parent: string | null, cut = false): void => {
  NODES.push({ id, parent, label: treeLabel(values(id)), cut });
  if (cut || id.length === K) return;
  const start = id ? Number(id.at(-1)) + 1 : 1;
  for (let x = start; x <= N; x++) grow(id + x, id, x > last(id.length));
};
grow('', null);
// Eight leaves share 360 px: narrow boxes.
export const TREE = layoutTree(NODES, { levelH: 38, left: 2, right: 358, minW: 26, charW: 6 });
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { id: string; start: number; need: number | null; x: number | null }[] = [];
  const finished = new Set<string>();
  const cuts = new Set<string>();
  const chosen: number[] = [];
  const saved: number[][] = [];
  let path: number[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let grew: 'path' | 'results' | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['n', show(N)],
    ['k', show(K)],
    ['start', show(top()?.start)],
    ['need', show(top()?.need)],
    ['x', show(top()?.x)],
    ['path', show(path)],
    ['results', showResults(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = id.length === K ? 'done' : 'out';
      ed[id] = 'out';
    }
    for (const id of cuts) {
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
      numsSt: NUMBERS.map((v): CellState => {
        if (!t) return 'new';
        if (v === t.x) return 'cur';
        if (v < t.start) return 'out';
        return t.need !== null && v > N - t.need + 1 ? 'alt' : 'new';
      }),
      path: p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']),
      results: (results ?? []).map((s, k, all): Item => [treeLabel(s), grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };

  const choose = (id: string, start: number): void => {
    const me = { id, start, need: null as number | null, x: null as number | null };
    calls.push(me);
    const record = stack.enter('choose', `${N}, ${K}, ${start}, path, results`, ['path', show(chosen)]);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (chosen.length === K) {
      push(7, `In choose with start = ${start}: path ${show(path)} holds k = ${K} numbers`, `В choose с start = ${start}: в path ${show(path)} уже k = ${K} числа`);
      saved.push([...chosen]);
      record.saved = true;
      grew = 'results';
      push(8, `Save a copy of ${show(path)}`, `Сохраняем копию ${show(path)}`);
      push(9, `Go back up from ${show(path)}`, `Поднимаемся из ${show(path)}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    push(
      7,
      `In choose with start = ${start}: path ${show(path)} holds ${chosen.length} of k = ${K} numbers`,
      `В choose с start = ${start}: в path ${show(path)} ${chosen.length} из k = ${K} чисел`,
    );
    const need = K - chosen.length;
    me.need = need;
    const end = N - need + 1;
    const never = NUMBERS.filter((v) => v >= start && v > end);
    for (const v of never) cuts.add(id + v);
    const word = (m: number): string => (m === 1 ? 'number' : 'numbers');
    const wordRu = (m: number): string => (m === 1 ? 'число' : m < 5 ? 'числа' : 'чисел');
    push(
      10,
      never.length
        ? `need = ${need}: ${need} more ${word(need)} to place, so x goes from ${start} only to ${N} − ${need} + 1 = ${end}. ` +
            (!id
              ? `Starting at ${end + 1} would leave just ${never.join(' and ')}: ${never.length} ${word(never.length)} for ${need} places. Those branches are never tried`
              : `${never.join(' and ')} would leave no room for the rest: never tried`)
        : `need = ${need}: one place left, so x goes from ${start} to ${N} − ${need} + 1 = ${end}: any number left may fill it`,
      never.length
        ? `need = ${need}: поставить ещё ${need} ${wordRu(need)}, поэтому x идёт от ${start} только до ${N} − ${need} + 1 = ${end}. ` +
            (!id
              ? `Если начать с ${end + 1}, останутся только ${never.join(' и ')}: ${never.length} ${wordRu(never.length)} на ${need} места. Эти ветки даже не пробуем`
              : `После ${never.join(' и ')} не хватит чисел на остальные места: не пробуем`)
        : `need = ${need}: осталось одно место, поэтому x идёт от ${start} до ${N} − ${need} + 1 = ${end}: его может занять любое оставшееся число`,
    );
    for (let x = start; x <= end; x++) {
      me.x = x;
      chosen.push(x);
      grew = 'path';
      push(12, `x = ${x}: add ${x}, path = ${show(path)}`, `x = ${x}: добавляем ${x}, path = ${show(path)}`);
      going = id + x;
      push(13, `Go down: choose with start = ${x + 1}, only numbers after ${x}`, `Спускаемся: choose с start = ${x + 1}, только числа после ${x}`);
      going = null;
      choose(id + x, x + 1);
      me.x = x;
      // The step back on the call line (MAR-267), then the line after it.
      push(
        13,
        `choose with start = ${x + 1} is done: back on the call line with path = ${show(path)}`,
        `choose с start = ${x + 1} закончил: вернулись на строку вызова, path = ${show(path)}`,
      );
      chosen.pop();
      push(14, `Remove ${x}: path = ${show(path)}`, `Убираем ${x}: path = ${show(path)}`);
    }
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('combine', `${N}, ${K}`);
  push(0, `Find every way to pick ${K} of the numbers 1 to ${N}`, `Ищем все способы выбрать ${K} числа из чисел от 1 до ${N}`);
  path = chosen;
  push(1, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(2, 'No combinations saved yet', 'Сохранённых сочетаний пока нет');
  push(3, 'Start at the root: choose with start = 1, the smallest number may be 1', 'Начинаем с корня: choose с start = 1, наименьшее число может быть 1');
  choose('', 1);
  push(3, 'choose with start = 1 is done: every combination is saved', 'choose с start = 1 закончил: все сочетания сохранены');
  root.ret = showResults(results);
  push(4, `Return all ${saved.length} combinations`, `Возвращаем все ${saved.length} сочетания`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line(lang === 'ru' ? 'числа' : 'numbers', y0);
  view.numsSt.forEach((st, k) => (s += cell(108 + k * 36, y0 + 4, 30, 26, st, NUMBERS[k])));
  s += line(lang === 'ru' ? 'путь' : 'path', y0 + 36);
  if (!view.path.length) s += text(108, y0 + 51, '—', 'ts', 'start');
  view.path.forEach(([v, st], k) => (s += cell(108 + k * 36, y0 + 38, 30, 26, st, v)));
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 70);
  if (!view.results.length) s += text(108, y0 + 85, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(108 + k * 58, y0 + 72, 52, 26, st, v)));
  return svg(y0 + 104, s, `${K} of the numbers 1 to ${N}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'combinations',
  pattern: 'backtracking',
  titleRu: 'Сочетания',
  hook: T('Backtrack in increasing order, loop only up to n − need + 1 so every path ends: O(k × C(n, k)).', 'Перебор с возвратом по возрастанию, цикл до n − need + 1, и каждый путь доходит до k, — O(k × C(n, k)).'),
  label: T('Combinations', 'Сочетания'),
  retold: T(
    `You get two numbers, n and k. Return every way to choose k different numbers from 1 to n, where order does not matter: [1, 2] and [2, 1] are the same choice. Our example: n = ${N}, k = ${K} gives 4 choices, [1, 2, 3], [1, 2, 4], [1, 3, 4] and [2, 3, 4].`,
    `Даны два числа, n и k. Нужно вернуть все способы выбрать k разных чисел от 1 до n, причём порядок не важен: [1, 2] и [2, 1] — один и тот же выбор. Наш пример: n = ${N}, k = ${K} даёт 4 выбора: [1, 2, 3], [1, 2, 4], [1, 3, 4] и [2, 3, 4].`,
  ),
  example: T(
    `${K} of the numbers 1 to ${N}. Watch the root: x stops at 2, because starting at 3 leaves only 3 and 4, two numbers for three places.`,
    `${K} числа из чисел от 1 до ${N}. Смотрите на корень: x останавливается на 2, потому что с 3 остались бы только 3 и 4 — два числа на три места.`,
  ),
  why: {
    en: [
      'Each call takes only numbers after the last one in the path, so every combination is built once, in increasing order, and [2, 1] never repeats [1, 2].',
      'A path is saved exactly when it holds k numbers; then removing the last number lets the loop put the next one in its place.',
      'With need places left, a start above n − need + 1 leaves fewer than need numbers, so that branch cannot finish: the loop bound skips it without going down.',
    ],
    ru: [
      'Каждый вызов берёт только числа после последнего в пути, поэтому каждое сочетание собирается один раз, по возрастанию, и [2, 1] не повторяет [1, 2].',
      'Путь сохраняется ровно тогда, когда в нём k чисел; потом последнее число убирается, и цикл ставит на его место следующее.',
      'Если осталось need мест, то начало больше n − need + 1 оставляет меньше need чисел, и ветка не может закончиться: граница цикла пропускает её, не спускаясь.',
    ],
  },
  complexity: T(
    'Time O(k × C(n, k)): the bound lets every path that is started reach k numbers, so the calls are at most k per answer, and each answer is a copy of k numbers. Memory O(k) besides the answer: the path and the call stack.',
    'Время O(k × C(n, k)): граница цикла даёт каждому начатому пути дойти до k чисел, поэтому вызовов не больше k на ответ, и каждый ответ — копия k чисел. Память O(k) помимо ответа: путь и стек вызовов.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/combinations.ts') },
  code: [
    'function combine(n, k):',
    '    path = []',
    '    results = []',
    '    choose(n, k, 1, path, results)',
    '    return results',
    '',
    'function choose(n, k, start, path, results):',
    '    if len(path) == k:',
    '        results.add(copy(path))',
    '        return',
    '    need = k - len(path)',
    '    for x from start to n - need + 1:  // leave room',
    '        path.add(x)',
    '        choose(n, k, x + 1, path, results)',
    '        path.removeLast()',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('saved combination', 'сохранённое сочетание')],
    ['alt', T('never tried: no room for the rest after it', 'не пробуем: после него не хватит чисел')],
    ['out', T('finished, or before start: out of reach', 'закончено, или до start: недоступно')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: every bit mask over 1..n with exactly k bits.
    const want: string[] = [];
    for (let mask = 0; mask < 2 ** N; mask++) {
      const pick = NUMBERS.filter((_, j) => (mask >> j) & 1);
      if (pick.length === K) want.push(pick.join());
    }
    const keys = got.map((s) => [...s].sort((a, b) => a - b).join());
    const ok = keys.length === want.length && new Set(keys).size === keys.length && keys.every((k) => want.includes(k));
    return ok ? { ok: true } : { ok: false, msg: `results ${shown}, want ${want.join(' | ')}` };
  },
};

export default walkthrough;
