// 39. Combination Sum without recursion (MAR-289), on the same candidates [4, 5, 3] and target 8 as the recursive
// walkthrough. A stack holds the states still to look at, each a node of the same choice tree: where the next
// candidate may start, the sum still needed and the path so far. The children are pushed from the biggest candidate
// down, so the smallest comes off first and the states are taken in the order the recursion calls them; a candidate
// bigger than what is left is never pushed.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree, treeLabel } from '../choice-tree.ts';
import { INPUT, TARGET, TREE, showResults } from '../combination-sum.ts';

const SORTED = [...INPUT].sort((a, b) => a - b);
const N = SORTED.length;
const STACK_X = 96;
const STACK_W = 48;
// Results start right of their label, as in the recursive walkthrough.
const RES_X = 108;
const GAP = 4;

// A state on the stack is a node of the tree: its id lists the indices taken on the way to it ('02' is [3, 5]).
type State = { id: string; start: number; left: number };
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  // The candidates as they stand on this step: unsorted until sort(candidates) runs.
  cands: number[];
  candsSt: CellState[];
  stack: State[];
  // How many states at the top were pushed by this step's state.
  pushed: number;
  results: Item[];
};

const values = (id: string): number[] => [...id].map((d) => SORTED[Number(d)] ?? 0);
const entry = (e: State): string => `(${e.start}, ${e.left}, ${show(values(e.id))})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const candidates = [...INPUT];
  const stack: State[] = [];
  const handled = new Set<string>();
  const saved = new Set<string>();
  const cuts = new Set<string>();
  const found: number[][] = [];
  let results: number[][] | null = null;
  let stackShown = false;
  let cur: State | null = null;
  let i: number | null = null;
  let tooBig = false;
  let pushed = 0;
  let grew = false;
  const vars = (): [string, string][] => [
    ['candidates', show(candidates)],
    ['target', show(TARGET)],
    ['results', showResults(results)],
    ['stack', stackShown ? `[${stack.map(entry).join(', ')}]` : show(null)],
    ['start', show(cur?.start)],
    ['left', show(cur?.left)],
    ['path', cur ? show(values(cur.id)) : show(null)],
    ['i', show(i)],
    ['c', show(i === null ? null : SORTED[i])],
  ];
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of handled) {
      st[id] = saved.has(id) ? 'done' : 'out';
      ed[id] = 'out';
    }
    for (const id of cuts) {
      st[id] = 'alt';
      ed[id] = 'alt';
    }
    for (const e of stack) {
      st[e.id] = 'fr';
      ed[e.id] = 'tree';
    }
    if (cur) {
      st[cur.id] = saved.has(cur.id) ? 'done' : 'cur';
      ed[cur.id] = 'cur';
    }
    return {
      st,
      ed,
      cands: [...candidates],
      candsSt: SORTED.map((_, k): CellState => {
        if (!cur || i === null) return cur && k < cur.start ? 'out' : 'new';
        if (k === i) return tooBig ? 'alt' : 'cur';
        return k < cur.start ? 'out' : 'new';
      }),
      stack: stack.map((e) => ({ ...e })),
      pushed,
      results: (results ?? []).map((s, k, all): Item => [treeLabel(s), grew && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
    grew = false;
  };

  push(0, `Find every way to add up to ${TARGET} with ${show(INPUT)}, each number as often as you like`, `Ищем все способы набрать ${TARGET} из ${show(INPUT)}, каждое число сколько угодно раз`);
  candidates.splice(0, N, ...SORTED);
  push(1, `Sort: ${show(INPUT)} → ${show(SORTED)}. Now a candidate bigger than what is left means all after it are too`, `Сортируем: ${show(INPUT)} → ${show(SORTED)}. Теперь, если кандидат больше остатка, то и все после него тоже`);
  results = [];
  push(2, 'No sums found yet', 'Найденных сумм пока нет');
  stack.push({ id: '', start: 0, left: TARGET });
  stackShown = true;
  pushed = 1;
  push(
    3,
    `The stack holds the states still to look at: (start, left, path). The first is the root: start 0, left ${TARGET}, an empty path`,
    `В стеке — состояния, которые ещё предстоит разобрать: (start, left, path). Первое — корень: start 0, left ${TARGET}, путь пуст`,
  );
  let first = true;
  while (stack.length) {
    const e = stack.pop();
    if (!e) break;
    cur = e;
    i = null;
    pushed = 0;
    const p = values(e.id);
    push(
      5,
      first
        ? `The stack is not empty: take the top state off. The path is empty, left = ${e.left}`
        : `Take the top state off: path ${show(p)}, left = ${e.left}, start = ${e.start}`,
      first
        ? `Стек не пуст: снимаем верхнее состояние. Путь пуст, left = ${e.left}`
        : `Снимаем верхнее состояние: путь ${show(p)}, left = ${e.left}, start = ${e.start}`,
    );
    first = false;
    if (e.left === 0) {
      push(6, `left = 0: ${show(p)} adds up to exactly ${TARGET}`, `left = 0: ${show(p)} в сумме даёт ровно ${TARGET}`);
      saved.add(e.id);
      found.push(p);
      results = found;
      grew = true;
      push(
        7,
        `Save ${show(p)}. It is a new list of its own, made for this state, so nothing has to be copied or taken back`,
        `Сохраняем ${show(p)}. Это отдельный список, созданный для этого состояния, поэтому копировать или убирать ничего не нужно`,
      );
      handled.add(e.id);
      continue;
    }
    push(6, `left = ${e.left}: ${e.left} more is still needed`, `left = ${e.left}: нужно набрать ещё ${e.left}`);
    push(
      9,
      e.id
        ? `Candidates from i = ${N - 1} down to start = ${e.start}`
        : `Candidates from i = ${N - 1} down to start = ${e.start}: the smallest is pushed last, so it comes off first, the way the recursion would go into it first`,
      e.id
        ? `Кандидаты от i = ${N - 1} вниз до start = ${e.start}`
        : `Кандидаты от i = ${N - 1} вниз до start = ${e.start}: меньший кладём последним, поэтому он снимется первым — как рекурсия первым зашла бы в него`,
    );
    for (let k = N - 1; k >= e.start; k--) {
      i = k;
      const v = SORTED[k] ?? 0;
      if (v > e.left) {
        tooBig = true;
        cuts.add(e.id + k);
        push(11, `${v} > ${e.left}: too big, not pushed`, `${v} > ${e.left}: слишком много, не кладём`);
        tooBig = false;
        continue;
      }
      stack.push({ id: e.id + k, start: k, left: e.left - v });
      pushed++;
      const again = p.at(-1) === v;
      push(
        12,
        again
          ? `${v} ≤ ${e.left}: push (${k}, ${e.left - v}, ${show([...p, v])}). start stays ${k}, so ${v} may come once more`
          : `${v} ≤ ${e.left}: push (${k}, ${e.left - v}, ${show([...p, v])}). start = ${k}, so nothing before ${v} comes after it`,
        again
          ? `${v} ≤ ${e.left}: кладём (${k}, ${e.left - v}, ${show([...p, v])}). start остаётся ${k}, поэтому ${v} можно взять ещё раз`
          : `${v} ≤ ${e.left}: кладём (${k}, ${e.left - v}, ${show([...p, v])}). start = ${k}, поэтому числа до ${v} после него не встанут`,
      );
    }
    handled.add(e.id);
  }
  cur = null;
  i = null;
  pushed = 0;
  push(4, 'The stack is empty: every state is looked at', 'Стек пуст: все состояния разобраны');
  push(13, `Return ${showResults(results)}: the only ways to make ${TARGET}`, `Возвращаем ${showResults(results)}: других способов набрать ${TARGET} нет`);
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line(lang === 'ru' ? 'кандидаты' : 'candidates', y0);
  view.candsSt.forEach((st, k) => (s += text(108 + k * 36 + 15, y0 - 7, k, 'ts') + cell(108 + k * 36, y0 + 4, 30, 26, st, view.cands[k])));
  // The stack, its top on the right: each state as its path, with the sum it still needs over it.
  const sy = y0 + 56;
  s += text(8, sy + 7, lang === 'ru' ? 'стек' : 'stack', 'th', 'start');
  s += text(8, sy + 23, lang === 'ru' ? 'верх справа' : 'top: right', 'ts', 'start');
  if (!view.stack.length) s += text(STACK_X, sy + 15, '—', 'ts', 'start');
  view.stack.forEach((e, k) => {
    const x = STACK_X + k * (STACK_W + GAP);
    const fresh = k >= view.stack.length - view.pushed;
    s += text(x + STACK_W / 2, sy - 8, `left ${e.left}`, 'ts');
    s += cell(x, sy, STACK_W, 28, fresh ? 'cur' : 'fr', treeLabel(values(e.id)));
  });
  const ry = sy + 42;
  s += line(lang === 'ru' ? 'результаты' : 'results', ry);
  if (!view.results.length) s += text(RES_X, ry + 15, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(RES_X + k * 58, ry + 2, 52, 26, st, v)));
  return svg(ry + 34, s, `sums of ${show(INPUT)} that make ${TARGET} without recursion`);
}

const alt: AltRun<View> = {
  example: T(
    `the sums to ${TARGET} from ${show(INPUT)} without recursion: a stack keeps the states still to look at, each with the sum it still needs and its path.`,
    `суммы ${TARGET} из ${show(INPUT)} без рекурсии: стек хранит состояния, которые ещё предстоит разобрать, — у каждого остаток суммы и путь.`,
  ),
  why: {
    en: [
      'A state on the stack is the same piece of work as one call of the recursion: the path so far, the sum still needed and the first candidate allowed. Its children take candidate i with start = i, so a candidate may repeat, as in [4, 4], but never comes after a bigger one.',
      'Each state carries a path of its own, so nothing has to be taken back when a branch ends: the states below it on the stack still hold theirs.',
      'The children are pushed from the biggest candidate down, so the smallest comes off first: the states are taken, and the sums saved, in the same order as the recursion finds them.',
    ],
    ru: [
      'Состояние в стеке — та же работа, что один вызов рекурсии: путь, остаток суммы и первый разрешённый кандидат. Его дети берут кандидата i со start = i, поэтому кандидат может повториться, как в [4, 4], но никогда не встанет после большего.',
      'У каждого состояния свой путь, поэтому, когда ветка кончается, ничего убирать не нужно: у состояний ниже в стеке пути свои.',
      'Детей кладём от большего кандидата к меньшему, поэтому меньший снимается первым: состояния разбираются, а суммы сохраняются в том же порядке, в каком их находит рекурсия.',
    ],
  },
  complexity: T(
    'Time O((t / m) × n^(t / m) × (n + t / m)) in the worst case, where t is the target and m the smallest candidate: the states are the calls of the recursion, up to t / m + 1 levels of at most n^(t / m) states each, and each state scans up to n candidates, the ones too big as well, and copies a path of up to t / m numbers for each one it pushes. Memory O(n × (t / m)²) besides the answer: the stack holds up to n states per level of the tree, t / m levels deep, and each state keeps its own copy of a path of up to t / m numbers.',
    'Время O((t / m) × n^(t / m) × (n + t / m)) в худшем случае, где t — цель, а m — наименьший кандидат: состояния — это вызовы рекурсии, до t / m + 1 уровней, на каждом не больше n^(t / m) состояний, и каждое состояние перебирает до n кандидатов, в том числе слишком большие, и для каждого положенного копирует путь до t / m чисел. Память O(n × (t / m)²) помимо ответа: в стеке до n состояний на каждый уровень дерева, уровней до t / m, и каждое состояние хранит свою копию пути длиной до t / m.',
  ),
  code: [
    'function combinationSum(candidates, target):',
    '    sort(candidates)',
    '    results = []',
    '    stack = [(0, target, [])]  // (start, left, path)',
    '    while stack is not empty:',
    '        (start, left, path) = stack.pop()',
    '        if left == 0:  // left: sum still needed',
    '            results.add(path)',
    '            continue',
    '        for i from len(candidates) - 1 down to start:',
    '            c = candidates[i]',
    '            if c > left: continue  // too big',
    '            stack.push((i, left - c, path + [c]))',
    '    return results',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the stack, waiting', 'в стеке, ждёт')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('adds up to the target', 'даёт цель')],
    ['alt', T('not pushed: bigger than what is left', 'не положено: больше, чем осталось')],
    ['out', T('taken off and looked at, or before start', 'снято и разобрано, или до start')],
  ],
  frames,
  render,
  answer: (fs) => fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1] ?? '',
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: every count of each candidate up to target / candidate, kept when the sum is the target.
    const want: string[] = [];
    const counts = (k: number, acc: number[]): void => {
      if (k === INPUT.length) {
        if (acc.reduce((a, b) => a + b, 0) === TARGET) want.push([...acc].sort((a, b) => a - b).join());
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

export default alt;
