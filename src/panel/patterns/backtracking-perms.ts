import { T, callStack, svg, text, cell, edge, row, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

type Item = [number | string, CellState];
type View = { st: Record<string, CellState>; ed: Record<string, EdgeKind>; path: Item[]; used: Item[]; results: Item[] };

const NUMS = [1, 2, 3];
const N = NUMS.length;
const LEVEL_Y = [12, 48, 84, 120];
const NODE_H = 22;
const LEAF_W = 50;
const SLOT = 58;

// A node id spells the numbers chosen on the way to it, in order: '' is the root, '213' a leaf.
const ids: string[] = [''];
for (let d = 0; d < N; d++)
  for (const id of ids.filter((x) => x.length === d)) for (const v of NUMS) if (!id.includes(String(v))) ids.push(id + v);
const leaves = ids.filter((id) => id.length === N);
const pos = (id: string): [number, number] => {
  const under = leaves.map((l, k): [string, number] => [l, k]).filter(([l]) => l.startsWith(id));
  const mid = under.reduce((a, [, k]) => a + k, 0) / under.length;
  return [10 + LEAF_W / 2 + SLOT * mid, LEVEL_Y[id.length] ?? 0];
};
const label = (id: string): string => (id ? [...id].join(',') : '[ ]');
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { id: string; i: number | null }[] = [];
  const finished = new Set<string>();
  const chosen: number[] = [];
  const usedArr: boolean[] = NUMS.map(() => false);
  const saved: number[][] = [];
  let path: number[] | null = null;
  let used: boolean[] | null = null;
  let results: number[][] | null = null;
  let going: string | null = null;
  let dropped: number | null = null;
  let skipped: number[] = [];
  let grew: 'path' | 'results' | null = null;
  const vars = (): [string, string][] => [
    ['nums', show(NUMS)],
    ['i', show(calls.at(-1)?.i)],
    ['path', show(path)],
    ['used', show(used)],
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
    const p = path ?? [];
    const undone: Item[] = dropped === null ? [] : [[dropped, 'out']];
    return {
      st,
      ed,
      path: [...p.map((v, k): Item => [v, grew === 'path' && k === p.length - 1 ? 'cur' : 'fr']), ...undone],
      used: NUMS.map((v, k): Item => [v, skipped.includes(k) ? 'alt' : usedArr[k] ? 'fr' : 'new']),
      results: (results ?? []).map((s, k, all): Item => [s.join(','), grew === 'results' && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = null;
  };
  const names = (ks: number[]): string => ks.map((k) => NUMS[k]).join(' and ');
  const namesRu = (ks: number[]): string => ks.map((k) => NUMS[k]).join(' и ');

  // Skipped indices in a row get one frame; skips after the last choice are told in the return frame.
  const explore = (id: string): void => {
    const me = { id, i: null as number | null };
    calls.push(me);
    const record = stack.enter('explore', '', ['path', show(chosen)]);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (chosen.length === N) {
      const first = !saved.length;
      push(1, `In explore: path ${show(path)} holds all ${N} numbers`, `В explore: в path ${show(path)} все ${N} числа`);
      saved.push([...chosen]);
      record.saved = true;
      grew = 'results';
      push(
        2,
        first ? `Save a copy: ${show(path)} is order 1` : `Save a copy of ${show(path)}, order ${saved.length}`,
        first ? `Сохраняем копию: ${show(path)} — порядок № 1` : `Сохраняем копию ${show(path)}, порядок № ${saved.length}`,
      );
      push(3, `Go back up from ${show(path)}`, `Поднимаемся из ${show(path)}`);
      calls.pop();
      stack.leave();
      finished.add(id);
      return;
    }
    push(
      1,
      chosen.length ? `In explore: path ${show(path)} holds ${chosen.length} of ${N} numbers` : `In explore: path [ ] is empty, ${N} numbers to place`,
      chosen.length ? `В explore: в path ${show(path)} ${chosen.length} из ${N} чисел` : `В explore: path [ ] пуст, расставить ${N} числа`,
    );
    const pending: number[] = [];
    const flush = (): void => {
      if (!pending.length) return;
      skipped = [...pending];
      me.i = pending.at(-1) ?? null;
      const many = pending.length > 1;
      push(
        5,
        `${names(pending)} ${many ? 'are' : 'is'} already in the path: skip`,
        `${namesRu(pending)} уже ${many ? 'стоят' : 'стоит'} в path: пропускаем`,
      );
      skipped = [];
      pending.length = 0;
    };
    let lastChoice = -1;
    for (let i = 0; i < N; i++) if (!usedArr[i]) lastChoice = i;
    for (let i = 0; i < N; i++) {
      me.i = i;
      if (usedArr[i]) {
        if (i < lastChoice) pending.push(i);
        continue;
      }
      flush();
      const v = NUMS[i] ?? 0;
      usedArr[i] = true;
      chosen.push(v);
      grew = 'path';
      push(6, `Choose ${v}: used[${i}] = true, path = ${show(path)}`, `Выбираем ${v}: used[${i}] = true, path = ${show(path)}`);
      going = id + v;
      push(7, `Go down with ${show(path)}`, `Спускаемся с ${show(path)}`);
      going = null;
      explore(id + v);
      me.i = i;
      // The step back on the call line (MAR-267), then the un-choose.
      push(7, `explore() under ${label(id + v)} is done: back on the call line`, `explore() под ${label(id + v)} закончил: вернулись на строку вызова`);
      usedArr[i] = false;
      dropped = chosen.pop() ?? null;
      push(8, `Un-choose ${v}: used[${i}] = false`, `Отменяем ${v}: used[${i}] = false`);
      dropped = null;
    }
    me.i = N;
    const tail = NUMS.map((_, k) => k).filter((k) => k > lastChoice && usedArr[k]);
    // A loop that ends right after its last choice gets no frame: the caller's un-choose says it.
    if (!id || tail.length)
      push(
        4,
        tail.length
          ? `${names(tail)} ${tail.length > 1 ? 'are' : 'is'} in the path, and the loop is over: go back up from ${label(id)}`
          : 'Each number has had its turn first: the search is over',
        tail.length
          ? `${namesRu(tail)} уже в path, и цикл закончен: поднимаемся из ${label(id)}`
          : 'Каждое число побывало первым: поиск окончен',
      );
    calls.pop();
    stack.leave();
    finished.add(id);
  };

  stack.enter('permute', show(NUMS));
  push(10, `Find every order of ${show(NUMS)}`, `Ищем все перестановки ${show(NUMS)}`);
  path = chosen;
  results = saved;
  push(11, 'path and results start empty', 'path и results пока пусты');
  used = usedArr;
  push(12, 'used = all false: every number is free', 'used — все false: все числа свободны');
  push(13, 'Start at the root: explore()', 'Начинаем с корня: explore()');
  explore('');
  push(13, `explore() is done: results holds all ${saved.length} orders`, `explore() закончен: в results все ${saved.length} порядков`);
  return f;
}

const variant: Variant<View> = {
  id: 'perms',
  label: T('Permutations', 'Перестановки'),
  example: T(
    `list every way to put ${show(NUMS)} in order. Answer: 6 orders, from [1, 2, 3] to [3, 2, 1].`,
    `выписать все перестановки ${show(NUMS)} — все способы расставить эти числа по порядку. Ответ: 6 штук, от [1, 2, 3] до [3, 2, 1].`,
  ),
  idea: T(
    'The same, but the choice is which unused number goes next. Undoing a choice frees the number for the next branch.',
    'То же, но выбираем, какое число поставить следующим, из ещё не занятых. Отмена выбора освобождает число для следующей ветки.',
  ),
  how: {
    en: [
      'Keep a used array next to the path: used[i] is true while nums[i] is in the path.',
      'In each call, try every index whose used is false: mark it and add the number, explore, then remove it and clear the mark.',
      'When the path holds all n numbers, save a copy.',
      'For combinations the order does not matter: pass a start index and try only from it onwards (Combinations, Combination Sum).',
      'Cut a branch as soon as a count says it cannot work: no more ")" than "(" (Generate Parentheses), one queen per row, column and diagonal (N-Queens).',
    ],
    ru: [
      'Держи рядом с path массив used: used[i] равен true, пока nums[i] стоит в path.',
      'В каждом вызове пробуй каждый индекс, у которого used — false: отметь его и добавь число, иди глубже, потом убери число и сними отметку.',
      'Когда в path все n чисел, сохрани копию.',
      'В сочетаниях порядок не важен: передавай начальный индекс и пробуй только с него и дальше (Combinations, Combination Sum).',
      'Отрезай ветку, как только счётчик говорит, что она не сработает: ")" не больше, чем "(" (Generate Parentheses), один ферзь на строку, столбец и диагональ (N-Queens).',
    ],
  },
  code: [
    'function explore():',
    '    if len(path) == len(nums):',
    '        add copy of path to results',
    '        return',
    '    for i from 0 to len(nums) - 1:',
    '        if used[i]: continue',
    '        used[i] = true; path.add(nums[i])',
    '        explore()',
    '        used[i] = false; path.removeLast()',
    '',
    'function permute(nums):',
    '    path, results = [], []',
    '    used = [false] * len(nums)',
    '    explore()  // fills results',
  ],
  legend: [
    ['new', T('not visited yet, free', 'ещё не были, свободно')],
    ['fr', T('on the way here, used', 'по пути сюда, занято')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('skipped: already used', 'пропущено: уже занято')],
    ['done', T('saved order', 'сохранённый порядок')],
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
      const w = id.length === N ? LEAF_W : 40;
      s += cell(x - w / 2, y - NODE_H / 2, w, NODE_H, view.st[id] || 'new', label(id));
    }
    s += row(lang === 'ru' ? 'путь' : 'path', view.path, 156, { x0: 70, w: 26, gap: 4 });
    s += row(lang === 'ru' ? 'занято' : 'used', view.used, 190, { x0: 70, w: 26, gap: 4 });
    s += text(184, 146, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
    if (!view.results.length) s += text(184, 171, '—', 'ts', 'start');
    view.results.forEach(([v, st], k) => (s += cell(184 + (k % 3) * 58, 156 + Math.floor(k / 3) * 34, 52, 28, st, v)));
    return svg(222, s);
  },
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
    return got.length === want.length && key(got) === key(want) ? { ok: true } : { ok: false, msg: `results ${JSON.stringify(got)}` };
  },
};

export default variant;
