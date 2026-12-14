// 39. Combination Sum, on our own candidates [4, 5, 3] and target 8. A call may take the same candidate again (it passes
// i, not i + 1), never one before it (so [5, 3] cannot follow [3, 5]), and since the candidates are sorted, the first
// one bigger than what is left ends the loop: all the rest are bigger still.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree, treeLabel } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const INPUT = [4, 5, 3];
export const TARGET = 8;
const SORTED = [...INPUT].sort((a, b) => a - b);
const N = SORTED.length;
type Item = [string | number, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  cands: number[];
  candsSt: CellState[];
  path: Item[];
  left: number | null;
  results: Item[];
};

// A node id lists the indices taken on the way to it, as digits: '' is the root, '02' the path [3, 5].
const values = (id: string): number[] => [...id].map((d) => SORTED[Number(d)] ?? 0);
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
const NODES: TreeNode[] = [];
const grow = (id: string, parent: string | null, cut = false): void => {
  NODES.push({ id, parent, label: treeLabel(values(id)), cut });
  const left = TARGET - sum(values(id));
  if (cut || left === 0) return;
  for (let i = id ? Number(id.at(-1)) : 0; i < N; i++) {
    const big = (SORTED[i] ?? 0) > left;
    grow(id + i, id, big);
    if (big) break;
  }
};
grow('', null);
export const TREE = layoutTree(NODES, { levelH: 38 });
export const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const candidates = [...INPUT];
  const calls: { id: string; start: number; left: number; i: number | null }[] = [];
  const finished = new Set<string>();
  const found = new Set<string>();
  const cuts = new Set<string>();
  const chosen: number[] = [];
  const saved: number[][] = [];
  let path: number[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let breaking = false;
  let grew: 'path' | 'results' | null = null;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => [
    ['candidates', show(candidates)],
    ['target', show(TARGET)],
    ['start', show(top()?.start)],
    ['left', show(top()?.left)],
    ['i', show(top()?.i)],
    ['path', show(path)],
    ['results', showResults(results)],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = found.has(id) ? 'done' : 'out';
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
      cands: [...candidates],
      candsSt: candidates.map((_, k): CellState => {
        if (!t || t.i === null) return t && k < t.start ? 'out' : 'new';
        if (breaking && k >= t.i) return 'alt';
        return k === t.i ? 'cur' : k < t.start ? 'out' : 'new';
      }),
      path: p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']),
      left: t ? t.left : null,
      results: (results ?? []).map((s, k, all): Item => [treeLabel(s), grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };

  // found: the calls that saved an answer or have one below them, for the colour of their box once finished.
  const findSums = (id: string, start: number, left: number): void => {
    const me = { id, start, left, i: null as number | null };
    calls.push(me);
    const record = stack.enter('findSums', `candidates, ${start}, ${left}, path, results`, ['path', show(chosen)]);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (left === 0) {
      push(8, `In findSums with left = 0: ${show(path)} adds up to exactly ${TARGET}`, `В findSums с left = 0: ${show(path)} в сумме даёт ровно ${TARGET}`);
      saved.push([...chosen]);
      record.saved = true;
      found.add(id);
      grew = 'results';
      push(9, `Save a copy of ${show(path)}`, `Сохраняем копию ${show(path)}`);
      push(10, `Go back up from ${show(path)}`, `Поднимаемся из ${show(path)}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    push(8, `In findSums with left = ${left}: ${left} more is still needed`, `В findSums с left = ${left}: нужно набрать ещё ${left}`);
    for (let i = start; i < N; i++) {
      me.i = i;
      const v = SORTED[i] ?? 0;
      if (v > left) {
        breaking = true;
        cuts.add(id + i);
        const rest = SORTED.slice(i + 1);
        push(
          12,
          rest.length
            ? `${v} > ${left}: too big, and ${rest.join(' and ')} after it ${rest.length > 1 ? 'are' : 'is'} bigger still. Break: the whole rest of the loop is cut off`
            : `${v} > ${left}: too big, and it is the last candidate. Break`,
          rest.length
            ? `${v} > ${left}: слишком много, а ${rest.join(' и ')} после него ещё больше. Выходим из цикла: весь его остаток отрезан`
            : `${v} > ${left}: слишком много, и это последний кандидат. Выходим из цикла`,
        );
        breaking = false;
        break;
      }
      chosen.push(v);
      grew = 'path';
      const again = chosen.length > 1 && chosen.at(-2) === v;
      push(
        13,
        again
          ? `${v} ≤ ${left}: take ${v} once more, path = ${show(path)}. The call above passed its own i, so ${v} is still allowed`
          : `${v} ≤ ${left}: take ${v}, path = ${show(path)}`,
        again
          ? `${v} ≤ ${left}: берём ${v} ещё раз, path = ${show(path)}. Вызов выше передал свой i, поэтому ${v} всё ещё можно брать`
          : `${v} ≤ ${left}: берём ${v}, path = ${show(path)}`,
      );
      going = id + i;
      // At the root, a later candidate starts its own branch: the smaller ones are out of reach below it.
      const late = !id && i === N - 1;
      const smaller = SORTED.slice(0, i);
      push(
        14,
        late
          ? `Go down: findSums with start = ${i}, left = ${left - v}. It starts at ${v}, so ${smaller.join(' and ')} never come after ${v}: [${v}, ${SORTED[0]}] would be [${SORTED[0]}, ${v}] again`
          : `Go down: findSums with start = i = ${i}, not i + 1, so ${v} may be taken again; left = ${left} − ${v} = ${left - v}`,
        late
          ? `Спускаемся: findSums с start = ${i}, left = ${left - v}. Он начинает с ${v}, поэтому ${smaller.join(' и ')} после ${v} не встанут: [${v}, ${SORTED[0]}] — это снова [${SORTED[0]}, ${v}]`
          : `Спускаемся: findSums с start = i = ${i}, а не i + 1, поэтому ${v} можно взять ещё раз; left = ${left} − ${v} = ${left - v}`,
      );
      going = null;
      findSums(id + i, i, left - v);
      if (found.has(id + i)) found.add(id);
      me.i = i;
      // The step back on the call line (MAR-267), then the line after it.
      push(
        14,
        `findSums with left = ${left - v} is done: back on the call line with left = ${left}`,
        `findSums с left = ${left - v} закончил: вернулись на строку вызова, left = ${left}`,
      );
      chosen.pop();
      push(15, `Remove ${v}: path = ${show(path)}`, `Убираем ${v}: path = ${show(path)}`);
    }
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  const root = stack.enter('combinationSum', `${show(INPUT)}, ${TARGET}`);
  push(0, `Find every way to add up to ${TARGET} with ${show(INPUT)}, each number as often as you like`, `Ищем все способы набрать ${TARGET} из ${show(INPUT)}, каждое число сколько угодно раз`);
  candidates.splice(0, N, ...SORTED);
  push(1, `Sort: ${show(INPUT)} → ${show(SORTED)}. Now the first candidate that is too big means all after it are too`, `Сортируем: ${show(INPUT)} → ${show(SORTED)}. Теперь, если кандидат слишком большой, то и все после него тоже`);
  path = chosen;
  push(2, 'The path starts empty', 'Путь пока пуст');
  results = saved;
  push(3, 'No sums found yet', 'Найденных сумм пока нет');
  push(4, `Start at the root: findSums with start = 0, left = ${TARGET}, the sum still needed`, `Начинаем с корня: findSums с start = 0, left = ${TARGET} — сколько ещё нужно набрать`);
  findSums('', 0, TARGET);
  push(4, `findSums with left = ${TARGET} is done: every sum is found`, `findSums с left = ${TARGET} закончил: все суммы найдены`);
  root.ret = showResults(results);
  push(5, `Return ${showResults(results)}: the only ways to make ${TARGET}`, `Возвращаем ${showResults(results)}: других способов набрать ${TARGET} нет`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line(lang === 'ru' ? 'кандидаты' : 'candidates', y0);
  view.candsSt.forEach((st, k) => (s += text(108 + k * 36 + 15, y0 - 7, k, 'ts') + cell(108 + k * 36, y0 + 4, 30, 26, st, view.cands[k])));
  s += line(lang === 'ru' ? 'путь' : 'path', y0 + 36);
  if (!view.path.length) s += text(108, y0 + 51, '—', 'ts', 'start');
  view.path.forEach(([v, st], k) => (s += cell(108 + k * 36, y0 + 38, 30, 26, st, v)));
  if (view.left !== null) s += text(250, y0 + 51, `left = ${view.left}`, 'th', 'start');
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 70);
  if (!view.results.length) s += text(108, y0 + 85, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(108 + k * 58, y0 + 72, 52, 26, st, v)));
  return svg(y0 + 104, s, `sums of ${show(INPUT)} that make ${TARGET}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'combination-sum',
  pattern: 'backtracking',
  titleRu: 'Комбинации с заданной суммой',
  hook: T('Backtrack on sorted candidates, reuse index i, break once one exceeds left: O(n^(t / m) × t / m).', 'Перебор с возвратом по сортированным числам, i берём снова, break на большем, — O(n^(t / m) × t / m).'),
  label: T('Pick with repeats', 'Выбор с повтором'),
  retold: T(
    `You get a list of different positive numbers, the candidates, and a target. Return every combination of candidates that adds up to the target, where a candidate may be used any number of times; two combinations with the same numbers in another order count as one. Our example: ${show(INPUT)} and ${TARGET} give [3, 5] and [4, 4].`,
    `Дан список разных положительных чисел, кандидатов, и целевая сумма. Нужно вернуть все наборы кандидатов, которые в сумме дают цель, причём кандидата можно брать сколько угодно раз; наборы из тех же чисел в другом порядке считаются одним. Наш пример: ${show(INPUT)} и ${TARGET} дают [3, 5] и [4, 4].`,
  ),
  example: T(
    `the sums to ${TARGET} from ${show(INPUT)}. Watch [3, 3] with 2 left: 3 is too big, so the loop breaks at once, since 4 and 5 after it are bigger still.`,
    `суммы ${TARGET} из ${show(INPUT)}. Смотрите на [3, 3], когда осталось 2: 3 уже слишком много, поэтому цикл сразу прерывается — 4 и 5 после неё ещё больше.`,
  ),
  why: {
    en: [
      'The call below gets i, not i + 1, so the same candidate may be taken again, as in [4, 4]; it never gets an index before i, so every combination is built in one order only, smallest first, and [5, 3] never repeats [3, 5].',
      'All candidates are positive, so left only shrinks: at left = 0 the path is an answer, and a path whose next candidate is bigger than left can never reach it.',
      'After sorting, the first candidate bigger than left means every later one is bigger too, so break cuts the whole rest of the loop instead of checking each.',
    ],
    ru: [
      'Вызов ниже получает i, а не i + 1, поэтому тот же кандидат можно взять ещё раз, как в [4, 4]; индекса меньше i он не получает, поэтому каждый набор собирается в одном порядке, от меньшего к большему, и [5, 3] не повторяет [3, 5].',
      'Все кандидаты положительные, поэтому left только уменьшается: при left = 0 путь — это ответ, а путь, у которого следующий кандидат больше left, до цели уже не дойдёт.',
      'После сортировки первый кандидат больше left означает, что и все следующие больше, поэтому break отрезает весь остаток цикла, а не проверяет каждого.',
    ],
  },
  complexity: T(
    'Time O(n^(t / m) × t / m) in the worst case, where t is the target and m the smallest candidate: a path holds at most t / m numbers, each picked from at most n, and each answer is copied. Memory O(t / m) besides the answer: the path and the call stack.',
    'Время O(n^(t / m) × t / m) в худшем случае, где t — цель, а m — наименьший кандидат: в пути не больше t / m чисел, каждое выбирается из не более чем n, и каждый ответ копируется. Память O(t / m) помимо ответа: путь и стек вызовов.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/combination-sum.ts') },
  code: [
    'function combinationSum(candidates, target):',
    '    sort(candidates)',
    '    path = []',
    '    results = []',
    '    findSums(candidates, 0, target, path, results)',
    '    return results',
    '',
    'function findSums(candidates, start, left, path, results):',
    '    if left == 0:  // left: sum still needed',
    '        results.add(copy(path))',
    '        return',
    '    for i from start to len(candidates) - 1:',
    '        if candidates[i] > left: break  // rest bigger',
    '        path.add(candidates[i])',
    '        findSums(candidates, i, left - candidates[i], path, results)',
    '        path.removeLast()',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('adds up to the target, or leads to a sum that does', 'даёт цель или ведёт к набору, который даёт')],
    ['alt', T('cut off: bigger than what is left', 'отрезано: больше, чем осталось')],
    ['out', T('dead end, or before start: out of reach', 'тупик, или до start: недоступно')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: every count of each candidate up to target / candidate, kept when the sum is the target.
    const want: string[] = [];
    const counts = (k: number, acc: number[]): void => {
      if (k === INPUT.length) {
        if (sum(acc) === TARGET) want.push([...acc].sort((a, b) => a - b).join());
        return;
      }
      const c = INPUT[k] ?? 1;
      for (let m = 0; m * c <= TARGET; m++) counts(k + 1, [...acc, ...Array<number>(m).fill(c)]);
    };
    counts(0, []);
    const keys = got.map((s) => [...s].sort((a, b) => a - b).join());
    const ok = keys.length === want.length && new Set(keys).size === keys.length && keys.every((k) => want.includes(k));
    return ok ? { ok: true } : { ok: false, msg: `results ${shown}, want ${want.join(' | ')}` };
  },
};

export default walkthrough;
