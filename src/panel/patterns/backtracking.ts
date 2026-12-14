import { T, callStack, svg, text, cell, node, edge, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';
import perms from './backtracking-perms.ts';
import grid from './backtracking-grid.ts';

type Item = [number | string, CellState];
type View = { st: Record<string, CellState>; ed: Record<string, EdgeKind>; path: Item[]; results: Item[] };

const NUMS = [1, 2, 3];
const NODE_W = 40;
const NODE_H = 22;
const LEAF_GAP = 44;
const LEVEL_Y = [14, 58, 102, 146];

// A node id spells the decisions on the way to it: T took the number, S skipped it.
const ids = [''];
for (let d = 0; d < NUMS.length; d++) for (const id of ids.filter((x) => x.length === d)) ids.push(`${id}T`, `${id}S`);
const pos = (id: string): [number, number] => {
  const span = 2 ** (NUMS.length - id.length);
  const k = [...id].reduce((a, c) => a * 2 + (c === 'S' ? 1 : 0), 0);
  return [26 + LEAF_GAP * (k * span + (span - 1) / 2), LEVEL_Y[id.length] ?? 0];
};
const taken = (id: string): number[] => NUMS.filter((_, j) => id[j] === 'T');
const label = (list: readonly number[]): string => (list.length ? list.join(',') : '[ ]');
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { i: number; id: string }[] = [];
  const finished = new Set<string>();
  const chosen: number[] = [];
  const saved: number[][] = [];
  let path: number[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let dropped: number | null = null;
  let grew: 'path' | 'results' | null = null;
  const vars = (): [string, string][] => [
    ['nums', show(NUMS)],
    ['i', show(calls.at(-1)?.i)],
    ['path', show(path)],
    ['results', showResults(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = id.length === NUMS.length ? 'done' : 'out';
      ed[id] = 'out';
    }
    calls.forEach(({ id }, k) => {
      st[id] = k === calls.length - 1 ? 'cur' : 'fr';
      ed[id] = 'cur';
    });
    if (going) ed[going] = 'cur';
    const p = path ?? [];
    const undone: Item[] = dropped === null ? [] : [[dropped, 'out']];
    return {
      st,
      ed,
      path: [...p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']), ...undone],
      results: (results ?? []).map((s, k, all): Item => [label(s), grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string) => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };

  // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
  const explore = (i: number, id: string) => {
    calls.push({ i, id });
    const record = stack.enter('explore', String(i), ['path', show(chosen)]);
    const v = NUMS[i];
    if (v === undefined) {
      push(1, `In explore(${i}): i = len(nums), nothing left to decide`, `В explore(${i}): i = len(nums), решать больше нечего`);
      saved.push([...chosen]);
      record.saved = true;
      grew = 'results';
      push(2, `Save a copy of ${show(path)}`, `Сохраняем копию ${show(path)}`);
      push(3, `Go back up from ${show(path)}`, `Поднимаемся из ${show(path)}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    push(1, `In explore(${i}): ${v} is still to decide`, `В explore(${i}): ещё решаем про ${v}`);
    chosen.push(v);
    grew = 'path';
    push(4, `Choose ${v}: path = ${show(path)}`, `Выбираем ${v}: path = ${show(path)}`);
    going = `${id}T`;
    push(5, `Go down with ${v}: explore(${i + 1})`, `Спускаемся с ${v}: explore(${i + 1})`);
    going = null;
    explore(i + 1, `${id}T`);
    // The step back on the call line (MAR-267), then the line after it.
    push(5, `explore(${i + 1}) with ${v} is done: back on the call line`, `explore(${i + 1}) с ${v} закончил: вернулись на строку вызова`);
    dropped = chosen.pop() ?? null;
    push(6, `Un-choose ${dropped}: path = ${show(path)}`, `Отменяем выбор ${dropped}: path = ${show(path)}`);
    dropped = null;
    going = `${id}S`;
    push(7, `Go down without ${v}: explore(${i + 1})`, `Спускаемся без ${v}: explore(${i + 1})`);
    going = null;
    explore(i + 1, `${id}S`);
    push(7, `explore(${i + 1}) without ${v} is done: back on the call line, explore(${i}) is over`, `explore(${i + 1}) без ${v} закончил: вернулись на строку вызова, explore(${i}) завершён`);
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('subsets', show(NUMS));
  push(9, `Find every subset of ${show(NUMS)}`, `Ищем все подмножества ${show(NUMS)}`);
  path = chosen;
  push(10, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(11, 'No subsets saved yet', 'Сохранённых подмножеств пока нет');
  push(12, 'Start at the root: explore(0)', 'Начинаем с корня: explore(0)');
  explore(0, '');
  push(12, 'explore(0) is done: every subset is saved', 'explore(0) закончил: все подмножества сохранены');
  root.ret = showResults(results);
  push(13, `All ${results.length} subsets are found`, `Найдены все ${results.length} подмножеств`);
  return f;
}

const block = (title: string, items: readonly Item[], x0: number, perLine: number, w: number): string => {
  let s = text(x0, 174, title, 'th', 'start');
  if (!items.length) s += text(x0, 198, '—', 'ts', 'start');
  items.forEach(([v, st], k) => (s += cell(x0 + (k % perLine) * (w + 6), 184 + Math.floor(k / perLine) * 34, w, 28, st, v)));
  return s;
};

const pattern: Pattern<View> = {
  id: 'backtracking',
  group: 'choices',
  order: 1,
  name: T('Backtracking', 'Поиск с возвратом (backtracking)'),
  short: T('All subsets, permutations, combinations', 'Все подмножества, перестановки, сочетания'),
  label: T('Subsets', 'Подмножества'),
  variants: [perms, grid],
  example: T(
    `list every subset of ${show(NUMS)}: every way to pick some of the numbers, including none. Answer: 8 subsets, from [] to [1, 2, 3].`,
    `выписать все подмножества ${show(NUMS)} — все способы выбрать несколько чисел, включая ни одного. Ответ: 8 штук, от [] до [1, 2, 3].`,
  ),
  recognise: T(
    'list every subset, permutation or combination, or place things under rules (N-Queens, Sudoku); the input is small, often n ≤ 20.',
    'перечислить все подмножества, перестановки или сочетания, или расставить что-то по правилам (ферзи, судоку); ввод маленький, часто n ≤ 20.',
  ),
  idea: T(
    'Build the answer one choice at a time, and as soon as a choice leads to a dead end, undo it and try the next. Every option is covered, but branches that cannot work are cut off at once.',
    'Строим ответ по одному выбору, а как только выбор ведёт в тупик, отменяем его и пробуем следующий. Перебираем все варианты, но ветки, которые точно не подойдут, отрезаем сразу.',
  ),
  how: {
    en: [
      'Define the state: what is chosen so far and what is left to decide.',
      'List the choices at each step. Drop the ones that break a rule.',
      'For each choice: choose it, explore deeper, then undo it.',
      'When nothing is left to decide, save a copy of the path.',
    ],
    ru: [
      'Определи состояние: что уже выбрано и что осталось решить.',
      'Перечисли варианты на каждом шаге. Отбрось те, что нарушают правила.',
      'Для каждого варианта: выбери его, иди глубже, потом отмени выбор.',
      'Когда решать больше нечего, сохрани копию пути.',
    ],
  },
  code: [
    'function explore(i):',
    '    if i == len(nums):',
    '        add copy of path to results',
    '        return',
    '    add nums[i] to path    // choose',
    '    explore(i + 1)         // with it',
    '    remove last from path  // un-choose',
    '    explore(i + 1)         // without it',
    '',
    'function subsets(nums):',
    '    path = []',
    '    results = []',
    '    explore(0)',
    '    return results',
  ],
  legend: [
    ['new', T('not visited yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('saved subset', 'сохранённое подмножество')],
    ['out', T('finished or undone', 'завершено или отменено')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (const id of ids.slice(1)) {
      const [x1, y1] = pos(id.slice(0, -1));
      const [x2, y2] = pos(id);
      s += edge(x1, y1 + NODE_H / 2, x2, y2 - NODE_H / 2, view.ed[id] || 'new');
    }
    for (const id of ids) {
      const [x, y] = pos(id);
      s += cell(x - NODE_W / 2, y - NODE_H / 2, NODE_W, NODE_H, view.st[id] || 'new', label(taken(id)));
    }
    s += block(lang === 'ru' ? 'путь' : 'path', view.path, 8, 3, 30);
    s += block(lang === 'ru' ? 'результаты' : 'results', view.results, 124, 4, 50);
    return svg(252, s);
  },
  uses: [
    {
      name: T('Regular expressions', 'Регулярные выражения'),
      text: T(
        'The regex engines in Python, Perl and PCRE try one way to match, and if it fails further on, they back up and try the next. That is why a badly written pattern can run for a very long time.',
        'Движки регулярных выражений в Python, Perl и PCRE пробуют один вариант совпадения, а если дальше не сходится, откатываются и пробуют следующий. Поэтому неудачное выражение может работать очень долго.',
      ),
    },
    {
      name: T('Installing packages', 'Установка пакетов'),
      text: T(
        'dnf and zypper pick package versions with a SAT solver (libsolv): it chooses a version, and on a conflict undoes the choice and tries another.',
        'dnf и zypper подбирают версии пакетов SAT-решателем (libsolv): он выбирает версию, а при конфликте отменяет выбор и пробует другую.',
      ),
    },
    {
      name: T('Prolog', 'Пролог'),
      text: T(
        'A Prolog program searches with backtracking by itself: if a rule fails, the runtime goes back to the last choice and tries the next option.',
        'Программа на Прологе сама перебирает варианты с возвратом: если правило не сработало, исполнитель возвращается к последнему выбору и пробует следующий вариант.',
      ),
    },
  ],
  thumb() {
    const P = [[24, 6, 'fr'], [13, 17, 'fr'], [35, 17, 'new'], [7, 27, 'done'], [19, 27, 'cur'], [29, 27, 'new'], [41, 27, 'new']] as const;
    const E = [[0, 1, 'cur'], [0, 2, 'new'], [1, 3, 'out'], [1, 4, 'cur'], [2, 5, 'new'], [2, 6, 'new']] as const;
    const lines = E.map(([a, b, k]) => edge(P[a][0], P[a][1], P[b][0], P[b][1], k, { r1: 4, r2: 4 })).join('');
    return `<svg viewBox="0 0 48 32">${lines}${P.map(([x, y, st]) => node(x, y, 4, st, '')).join('')}</svg>`;
  },
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    const want: number[][] = [];
    for (let mask = 0; mask < 2 ** NUMS.length; mask++) want.push(NUMS.filter((_, j) => (mask >> j) & 1));
    const key = (all: readonly number[][]): string => all.map((s) => s.join()).sort().join('|');
    return got.length === want.length && key(got) === key(want) ? { ok: true } : { ok: false, msg: `results ${JSON.stringify(got)}` };
  },
};

export default pattern;
