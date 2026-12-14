// 77. Combinations without recursion (MAR-289), on the same n = 4, k = 3 as the recursive walkthrough. A stack holds the
// states still to grow, each a start and a path: the work of one call. A state that is popped either holds k numbers
// and is saved, or pushes one state per number it may take next, the largest first, so the smallest comes off first and
// the states are handled in the recursion's order. The same bound leaves room for the rest: cut branches are never pushed.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree, treeLabel } from '../choice-tree.ts';
import { K, N, TREE } from '../combinations.ts';

const NUMBERS = Array.from({ length: N }, (_, j) => j + 1);
type State = { start: number; path: number[] };
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  numsSt: CellState[];
  // The stack, its top last: each state's start and path, and whether this step pushed it.
  stack: { start: number; path: string; fresh: boolean }[];
  results: Item[];
};

const STACK_X = 108;
const STACK_W = 56;
const idOf = (p: readonly number[]): string => p.join('');
const entry = (e: State): string => `(${e.start}, ${show(e.path)})`;
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let results: number[][] | null = null;
  let stack: State[] | null = null;
  let cur: State | null = null;
  let need: number | null = null;
  let x: number | null = null;
  let pushed = 0;
  let saving = false;
  // States popped and grown, saved, or cut off by the bound.
  const grown = new Set<string>();
  const saved = new Set<string>();
  const cuts = new Set<string>();
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of grown) [st[id], ed[id]] = ['out', 'out'];
    for (const id of saved) [st[id], ed[id]] = ['done', 'out'];
    for (const id of cuts) [st[id], ed[id]] = ['alt', 'alt'];
    for (const e of stack ?? []) [st[idOf(e.path)], ed[idOf(e.path)]] = ['fr', 'tree'];
    if (cur) [st[idOf(cur.path)], ed[idOf(cur.path)]] = ['cur', 'cur'];
    const end = need === null ? null : N - need + 1;
    const s = stack ?? [];
    return {
      st,
      ed,
      numsSt: NUMBERS.map((v): CellState => {
        if (!cur || saving) return 'new';
        if (v === x) return 'cur';
        if (v < cur.start) return 'out';
        return end !== null && v > end ? 'alt' : 'new';
      }),
      stack: s.map((e, i) => ({ start: e.start, path: treeLabel(e.path), fresh: i >= s.length - pushed })),
      results: (results ?? []).map((p, k, all): Item => [treeLabel(p), saving && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['n', show(N)],
        ['k', show(K)],
        ['start', show(cur?.start)],
        ['path', show(cur?.path)],
        ['need', show(need)],
        ['x', show(x)],
        ['stack', stack ? `[${stack.map(entry).join(', ')}]` : show(null)],
        ['results', showResults(results)],
      ],
      cap: T(en, ru),
      view: view(),
    });
    pushed = 0;
    saving = false;
  };
  const word = (m: number): string => (m === 1 ? 'number' : 'numbers');
  const wordRu = (m: number): string => (m === 1 ? 'число' : m < 5 ? 'числа' : 'чисел');
  const states = (m: number): string => `${m} ${m === 1 ? 'state' : 'states'}`;
  const statesRu = (m: number): string => `${m} ${m === 1 ? 'состояние' : m < 5 ? 'состояния' : 'состояний'}`;

  push(0, `Find every way to pick ${K} of the numbers 1 to ${N}`, `Ищем все способы выбрать ${K} числа из чисел от 1 до ${N}`);
  results = [];
  push(1, 'No combinations saved yet', 'Сохранённых сочетаний пока нет');
  stack = [{ start: 1, path: [] }];
  pushed = 1;
  push(
    2,
    'The stack holds one state, the root: start = 1 and an empty path. Each state is the work of one call of the recursion',
    'В стеке одно состояние, корень: start = 1 и пустой путь. Каждое состояние — работа одного вызова рекурсии',
  );
  for (;;) {
    cur = null;
    need = null;
    x = null;
    push(
      3,
      stack.length ? `The stack holds ${states(stack.length)}: go on` : 'The stack is empty: every state is handled',
      stack.length ? `В стеке ${statesRu(stack.length)}: продолжаем` : 'Стек пуст: все состояния разобраны',
    );
    if (!stack.length) break;
    const e = stack.pop() as State;
    cur = e;
    push(
      4,
      `Pop the top: start = ${e.start}, path = ${show(e.path)}`,
      `Снимаем верхнее: start = ${e.start}, path = ${show(e.path)}`,
    );
    if (e.path.length === K) {
      push(5, `path ${show(e.path)} holds k = ${K} numbers`, `В path ${show(e.path)} уже k = ${K} числа`);
      results.push(e.path);
      saved.add(idOf(e.path));
      saving = true;
      push(6, `Save ${show(e.path)}: no copy needed, every state has a path of its own`, `Сохраняем ${show(e.path)}: копия не нужна, у каждого состояния свой путь`);
      push(7, 'Nothing to push from a full path: take the next state', 'Из полного пути класть нечего: берём следующее состояние');
      continue;
    }
    push(
      5,
      `path ${show(e.path)} holds ${e.path.length} of k = ${K} numbers: grow it`,
      `В path ${show(e.path)} ${e.path.length} из k = ${K} чисел: растим его`,
    );
    need = K - e.path.length;
    const end = N - need + 1;
    const never = NUMBERS.filter((v) => v >= e.start && v > end);
    for (const v of never) cuts.add(idOf([...e.path, v]));
    push(
      8,
      never.length
        ? `need = ${need}: x goes from ${N} − ${need} + 1 = ${end} down to ${e.start}. ` +
            (!e.path.length
              ? `Starting at ${end + 1} would leave just ${never.join(' and ')}: ${never.length} ${word(never.length)} for ${need} places. Those states are never pushed`
              : `${never.join(' and ')} would leave no room for the rest: never pushed`)
        : end === e.start
          ? `need = ${need}: one place left, and only ${end} may fill it`
          : `need = ${need}: one place left, any number from ${e.start} to ${end} may fill it`,
      never.length
        ? `need = ${need}: x идёт от ${N} − ${need} + 1 = ${end} вниз до ${e.start}. ` +
            (!e.path.length
              ? `Если начать с ${end + 1}, останутся только ${never.join(' и ')}: ${never.length} ${wordRu(never.length)} на ${need} места. Такие состояния в стек не кладём`
              : `После ${never.join(' и ')} не хватит чисел на остальные места: в стек не кладём`)
        : end === e.start
          ? `need = ${need}: осталось одно место, и занять его может только ${end}`
          : `need = ${need}: осталось одно место, его может занять любое число от ${e.start} до ${end}`,
    );
    for (let v = end; v >= e.start; v--) {
      x = v;
      const next: State = { start: v + 1, path: [...e.path, v] };
      stack.push(next);
      pushed = 1;
      // The note on the order once, at the root; after that only when there was a choice.
      const top = v === e.start && end > e.start;
      const first = top && !e.path.length;
      push(
        10,
        `x = ${v}: push ${entry(next)}${first ? `. ${v} is the smallest, so it is on top and comes off first, as the recursion goes there first` : top ? `, on top: it comes off next` : ''}`,
        `x = ${v}: кладём ${entry(next)}${first ? `. ${v} — наименьшее, поэтому оно сверху и снимется первым: рекурсия тоже идёт туда первой` : top ? `, сверху: оно снимется следующим` : ''}`,
      );
    }
    grown.add(idOf(e.path));
  }
  push(
    11,
    `Return all ${results.length} combinations, in the recursion's order`,
    `Возвращаем все ${results.length} сочетания, в том же порядке, что у рекурсии`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line(lang === 'ru' ? 'числа' : 'numbers', y0);
  view.numsSt.forEach((st, k) => (s += cell(STACK_X + k * 36, y0 + 4, 30, 26, st, NUMBERS[k])));
  // The stack, its top on the right: each state's path, with its start over it.
  const y1 = y0 + 56;
  s += text(8, y1 + 8, lang === 'ru' ? 'стек' : 'stack', 'th', 'start');
  s += text(8, y1 + 24, lang === 'ru' ? 'верх справа' : 'top: right', 'ts', 'start');
  if (!view.stack.length) s += text(STACK_X, y1 + 15, '—', 'ts', 'start');
  view.stack.forEach((e, i) => {
    const x = STACK_X + i * (STACK_W + 6);
    s += text(x + STACK_W / 2, y1 - 9, `start ${e.start}`, 'ts');
    s += cell(x, y1, STACK_W, 30, e.fresh ? 'cur' : 'fr', e.path);
  });
  const y2 = y1 + 40;
  s += line(lang === 'ru' ? 'результаты' : 'results', y2);
  if (!view.results.length) s += text(STACK_X, y2 + 15, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(STACK_X + k * 58, y2 + 2, 52, 26, st, v)));
  return svg(y2 + 34, s, `${K} of the numbers 1 to ${N} with a stack`);
}

const alt: AltRun<View> = {
  example: T(
    `${K} of the numbers 1 to ${N} without recursion: a stack keeps the states still to grow, a start and a path each.`,
    `${K} числа из чисел от 1 до ${N} без рекурсии: стек хранит состояния, которые ещё растить, — у каждого свой start и путь.`,
  ),
  why: {
    en: [
      'A state (start, path) is the same piece of work as one call of the recursion: a full path is saved, a shorter one grows with each number from start on, so every combination is made once, in increasing order.',
      'The numbers are pushed largest first, so the smallest is on top and comes off first: the states are handled in the recursion\'s order, and so are the answers.',
      'Each state carries a path of its own, so nothing has to be removed after a branch: the stack itself remembers where to go on.',
    ],
    ru: [
      'Состояние (start, path) — та же работа, что один вызов рекурсии: полный путь сохраняется, а короткий растёт каждым числом от start и дальше, поэтому каждое сочетание собирается один раз, по возрастанию.',
      'Числа кладутся от большего к меньшему, поэтому наименьшее оказывается сверху и снимается первым: состояния, а с ними и ответы, идут в том же порядке, что у рекурсии.',
      'У каждого состояния свой путь, поэтому после ветки ничего убирать не нужно: где продолжать, помнит сам стек.',
    ],
  },
  complexity: T(
    'Time O(k² × C(n, k)): the bound lets every pushed state reach k numbers, so there are at most k states per answer, and each state copies its path of up to k numbers (path + [x]). The recursion, which adds to one path and takes back, needs O(k × C(n, k)). Memory O(n × k²) besides the answer: each of the k levels leaves at most n − k + 1 states on the stack, each with a path of up to k numbers; the recursion needs only O(k).',
    'Время O(k² × C(n, k)): граница даёт каждому положенному состоянию дойти до k чисел, поэтому состояний не больше k на ответ, и каждое копирует свой путь длиной до k (path + [x]). Рекурсии, которая дописывает и убирает число в одном пути, хватает O(k × C(n, k)). Память O(n × k²) помимо ответа: каждый из k уровней оставляет в стеке не больше n − k + 1 состояний, и у каждого путь до k чисел; рекурсии хватает O(k).',
  ),
  code: [
    'function combine(n, k):',
    '    results = []',
    '    stack = [(1, [])]  // (start, path)',
    '    while stack is not empty:',
    '        (start, path) = stack.pop()',
    '        if len(path) == k:',
    '            results.add(path)',
    '            continue',
    '        need = k - len(path)',
    '        for x from n - need + 1 down to start:',
    '            stack.push((x + 1, path + [x]))',
    '    return results',
  ],
  legend: [
    ['new', T('not pushed yet', 'ещё не в стеке')],
    ['fr', T('on the stack, waiting', 'в стеке, ждёт')],
    ['cur', T('this step: the state popped, or just pushed', 'этот шаг: снятое состояние или только что положенное')],
    ['done', T('saved combination', 'сохранённое сочетание')],
    ['alt', T('never pushed: no room for the rest after it', 'не кладём: после него не хватит чисел')],
    ['out', T('popped and grown, or before start', 'снято и выращено, или до start')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1] ?? '',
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

export default alt;
