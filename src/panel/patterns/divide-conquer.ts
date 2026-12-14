import { W, T, callStack, svg, cell, edge, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';
import build from './divide-conquer-build.ts';

const NUMS = [5, 1, 8, 3, 9, 2];
const CW = 34;
const CH = 28;
const GAP = 4;
const SEG = 14;
const ROW = 46;
const TOP = 8;

// Every call of sort works on one range [lo, hi) of the input; the split is the same on every run.
type Seg = { lo: number; hi: number; depth: number; parent: string | null };
const key = (lo: number, hi: number): string => `${lo}-${hi}`;
const SEGS = new Map<string, Seg>();
const split = (lo: number, hi: number, depth: number, parent: string | null): void => {
  SEGS.set(key(lo, hi), { lo, hi, depth, parent });
  if (hi - lo <= 1) return;
  const mid = lo + Math.floor((hi - lo) / 2);
  split(lo, mid, depth + 1, key(lo, hi));
  split(mid, hi, depth + 1, key(lo, hi));
};
split(0, NUMS.length, 0, null);
const DEPTH = Math.max(...[...SEGS.values()].map((s) => s.depth));

// On each level the ranges sit apart, so the deeper the level, the wider the row.
const XS: number[][] = [];
for (let d = 0; d <= DEPTH; d++) {
  const parts = [...SEGS.values()].filter((s) => s.depth === d || (s.depth < d && s.hi - s.lo === 1)).sort((a, b) => a.lo - b.lo);
  const width = NUMS.length * CW + (NUMS.length - parts.length) * GAP + (parts.length - 1) * SEG;
  const x0 = (W - width) / 2;
  const xs: number[] = [];
  let x = x0;
  parts.forEach((p, k) => {
    for (let i = p.lo; i < p.hi; i++) {
      xs[i] = x;
      x += CW + (i < p.hi - 1 ? GAP : 0);
    }
    if (k < parts.length - 1) x += SEG;
  });
  XS.push(xs);
}
const xAt = (d: number, i: number): number => XS[d]?.[i] ?? 0;
const yAt = (d: number): number => TOP + d * ROW;
const itemsRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? 'элемент' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'элемента' : 'элементов'}`;
};
const centre = (s: Seg): number => (xAt(s.depth, s.lo) + xAt(s.depth, s.hi - 1) + CW) / 2;

type Status = 'stack' | 'merging' | 'sorted' | 'used';
type Shown = { status: Status; vals: (number | null)[]; taken: boolean[]; last: number | null };
type View = { segs: Record<string, Shown>; top: string | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const shown: Record<string, Shown> = {};
  const stack: string[] = [];
  let vars: [string, string][] = [];
  const calls = callStack();
  const setVars = (a: number[] | null, mid: number | null, left: number[] | null, right: number[] | null, out: number[] | null): void => {
    vars = [['a', show(a)], ['mid', show(mid)], ['left', show(left)], ['right', show(right)], ['out', show(out)]];
  };
  const push = (line: number, en: string, ru: string): void => {
    const segs: Record<string, Shown> = {};
    for (const [k, s] of Object.entries(shown)) segs[k] = { status: s.status, vals: [...s.vals], taken: [...s.taken], last: s.last };
    f.push({ line, vars, cap: T(en, ru), view: { segs, top: stack.at(-1) ?? null }, calls: calls.snapshot() });
    for (const s of Object.values(shown)) s.last = null;
  };

  const merge = (id: string, l: string, r: string, left: number[], right: number[]): number[] => {
    const me = shown[id];
    const L = shown[l];
    const R = shown[r];
    if (!me || !L || !R) return [];
    const record = calls.enter('merge', `${show(left)}, ${show(right)}`);
    const out: number[] = [];
    let i = 0;
    let j = 0;
    me.status = 'merging';
    me.vals = me.vals.map(() => null);
    const rest = (): [number[], number[]] => [left.slice(i), right.slice(j)];
    // The call starts on its first line, like every call (MAR-267).
    setVars(null, null, ...rest(), out);
    push(
      9,
      `merge(${show(left)}, ${show(right)}): both are sorted. out starts empty and will hold the merged list`,
      `merge(${show(left)}, ${show(right)}): оба отсортированы. out пока пуст, в нём соберётся слитый список`,
    );
    while (i < left.length && j < right.length) {
      const a = left[i] ?? 0;
      const b = right[j] ?? 0;
      const fromLeft = a <= b;
      const v = fromLeft ? a : b;
      if (fromLeft) L.taken[i++] = true;
      else R.taken[j++] = true;
      me.vals[out.length] = v;
      me.last = out.length;
      out.push(v);
      setVars(null, null, ...rest(), out);
      push(11, `Compare the first items ${a} and ${b}: move ${v}`, `Сравниваем первые элементы ${a} и ${b}: переносим ${v}`);
    }
    const tail = i < left.length ? left.slice(i) : right.slice(j);
    push(
      10,
      i < left.length ? `right is empty: what is left in left is all larger` : `left is empty: what is left in right is all larger`,
      i < left.length ? `right пуст: всё, что осталось в left, больше` : `left пуст: всё, что осталось в right, больше`,
    );
    for (const v of tail) {
      if (i < left.length) L.taken[i++] = true;
      else R.taken[j++] = true;
      me.vals[out.length] = v;
      out.push(v);
    }
    // The last step shows the whole answer, so nothing in it is highlighted as new.
    me.last = SEGS.get(id)?.parent ? out.length - 1 : null;
    me.status = 'sorted';
    L.status = 'used';
    R.status = 'used';
    setVars(null, null, [], [], out);
    record.ret = show(out);
    push(
      12,
      `Add the rest ${show(tail)} and return ${show(out)}: sorted`,
      `Добавляем остаток ${show(tail)} и возвращаем ${show(out)}: отсортировано`,
    );
    calls.leave();
    return out;
  };

  const sort = (lo: number, hi: number): number[] => {
    const id = key(lo, hi);
    const a = NUMS.slice(lo, hi);
    shown[id] = { status: 'stack', vals: [...a], taken: a.map(() => false), last: null };
    stack.push(id);
    const record = calls.enter('sort', show(a));
    if (a.length <= 1) {
      setVars(a, null, null, null, null);
      // The call starts on its check, like every call (MAR-267), then returns.
      push(1, `sort(${show(a)}): one item is already sorted`, `sort(${show(a)}): один элемент уже отсортирован`);
      record.ret = show(a);
      push(2, 'Return it', 'Возвращаем его');
      const me = shown[id];
      if (me) me.status = 'sorted';
      stack.pop();
      calls.leave();
      return a;
    }
    setVars(a, null, null, null, null);
    push(1, `sort(${show(a)}): ${a.length} items, so split it`, `sort(${show(a)}): ${itemsRu(a.length)}, делим`);
    const half = Math.floor(a.length / 2);
    setVars(a, half, null, null, null);
    push(
      3,
      `mid = ${a.length} / 2 = ${half}: halves ${show(a.slice(0, half))} and ${show(a.slice(half))}`,
      `mid = ${a.length} / 2 = ${half}: половины ${show(a.slice(0, half))} и ${show(a.slice(half))}`,
    );
    push(4, `Sort the left half: sort(${show(a.slice(0, half))})`, `Сортируем левую половину: sort(${show(a.slice(0, half))})`);
    const left = sort(lo, lo + half);
    setVars(a, half, left, null, null);
    calls.back(`left = ${show(left)}`);
    push(4, `Back in sort(${show(a)}): left = ${show(left)}`, `Снова в sort(${show(a)}): left = ${show(left)}`);
    push(5, `Now the right half: sort(${show(a.slice(half))})`, `Теперь правая половина: sort(${show(a.slice(half))})`);
    const right = sort(lo + half, hi);
    setVars(a, half, left, right, null);
    calls.back(`right = ${show(right)}`);
    push(5, `Back in sort(${show(a)}): right = ${show(right)}`, `Снова в sort(${show(a)}): right = ${show(right)}`);
    push(6, 'Both halves are sorted: merge them', 'Обе половины отсортированы: сливаем их');
    const out = merge(id, key(lo, lo + half), key(lo + half, hi), left, right);
    setVars(a, half, left, right, out);
    calls.back(show(out));
    record.ret = show(out);
    push(6, `Back in sort(${show(a)}): merge gave ${show(out)}, return it`, `Снова в sort(${show(a)}): merge дал ${show(out)}, возвращаем его`);
    stack.pop();
    calls.leave();
    return out;
  };

  sort(0, NUMS.length);
  return f;
}

const pattern: Pattern<View> = {
  id: 'divide-conquer',
  group: 'choices',
  order: 4,
  name: T('Divide and conquer', 'Разделяй и властвуй'),
  short: T('When halves can be solved apart and joined easily', 'Когда половины решаются отдельно и легко склеиваются'),
  label: T('Merge sort', 'Сортировка слиянием'),
  variants: [build],
  example: T(
    `sort [${NUMS.join(', ')}]: split it in half, sort each half the same way and merge them. Answer: [1, 2, 3, 5, 8, 9].`,
    `отсортировать [${NUMS.join(', ')}]: разбить пополам, так же отсортировать каждую половину и слить их. Ответ: [1, 2, 3, 5, 8, 9].`,
  ),
  recognise: T(
    'the input splits into halves you can solve on their own: sort a list, build a tree from an array or from two traversals, a quad tree, a fast power, merge k sorted lists.',
    'вход делится на половины, которые решаются сами по себе: отсортировать список, построить дерево по массиву или по двум обходам, дерево квадрантов, быстрое возведение в степень, слияние k отсортированных списков.',
  ),
  idea: T(
    'Split the problem in half, solve each half the same way and join the two answers. Halving quickly gets down to tiny pieces, so if joining is cheap, the whole thing is much faster than solving it head-on.',
    'Делим задачу пополам, решаем половины тем же способом и склеиваем два ответа. Деление пополам быстро доходит до совсем маленьких кусков, поэтому, если склеивать просто, всё решается гораздо быстрее, чем в лоб.',
  ),
  how: {
    en: [
      'Find a split that leaves pieces of the same kind: two halves of an array, a list cut at its middle, four quadrants.',
      'Write the base case: the smallest piece you can answer at once, often a single item or an empty one.',
      'Solve each piece with a recursive call, and trust the call to return a correct answer.',
      'Write the combine step, and count its cost per level: O(n) per level gives O(n log n) in total.',
    ],
    ru: [
      'Найди такое деление, после которого куски того же вида: две половины массива, список, разрезанный посередине, четыре квадранта.',
      'Запиши базу: самый маленький кусок, на который ответ известен сразу, — часто один элемент или пустой кусок.',
      'Реши каждый кусок рекурсивным вызовом и доверься, что вызов вернёт верный ответ.',
      'Напиши объединение и посчитай его стоимость на уровне: O(n) на уровень дают O(n log n) в сумме.',
    ],
  },
  code: [
    'function sort(a):',
    '    if len(a) <= 1:',
    '        return a',
    '    mid = len(a) / 2  // rounded down',
    '    left = sort(a[0 .. mid - 1])',
    '    right = sort(a[mid .. len(a) - 1])',
    '    return merge(left, right)',
    '',
    'function merge(left, right):',
    '    out = []',
    '    while left and right are not empty:',
    '        move the smaller first item to out',
    '    return out + left + right',
  ],
  legend: [
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call or item', 'текущий вызов или элемент')],
    ['done', T('sorted', 'отсортировано')],
    ['new', T('merged list, not filled yet', 'слитый список, ещё не заполнен')],
    ['out', T('already merged upwards', 'уже слито наверх')],
  ],
  frames,
  render(view) {
    let s = '';
    for (const [id, sh] of Object.entries(view.segs)) {
      const seg = SEGS.get(id);
      if (!seg?.parent) continue;
      const par = SEGS.get(seg.parent);
      const ps = view.segs[seg.parent];
      if (!par || !ps) continue;
      const kind: EdgeKind = sh.status === 'used' ? 'out' : ps.status === 'merging' ? 'alt' : id === view.top ? 'cur' : 'tree';
      s += edge(centre(par), yAt(par.depth) + CH, centre(seg), yAt(seg.depth), kind);
    }
    for (const [id, sh] of Object.entries(view.segs)) {
      const seg = SEGS.get(id);
      if (!seg) continue;
      sh.vals.forEach((v, k) => {
        const state: CellState =
          sh.status === 'used' || sh.taken[k]
            ? 'out'
            : sh.status === 'merging'
              ? v === null
                ? 'new'
                : k === sh.last
                  ? 'cur'
                  : 'done'
              : sh.status === 'sorted'
                ? k === sh.last
                  ? 'cur'
                  : 'done'
                : id === view.top
                  ? 'cur'
                  : 'fr';
        s += cell(xAt(seg.depth, seg.lo + k), yAt(seg.depth), CW, CH, state, v);
      });
    }
    return svg(yAt(DEPTH) + CH + 8, s);
  },
  uses: [
    {
      name: T('Sorting big data', 'Сортировка больших данных'),
      text: T(
        'When data does not fit in memory, PostgreSQL sorts it in pieces and then merges the sorted pieces. EXPLAIN shows this as "external merge".',
        'Когда данные не помещаются в память, PostgreSQL сортирует их кусками, а потом сливает отсортированные куски. В EXPLAIN это видно как «external merge».',
      ),
    },
    {
      name: T('Sound and signals', 'Звук и сигналы'),
      text: T(
        'The fast Fourier transform splits a signal into even and odd samples, works out each half the same way and joins the results. FFTW and numpy.fft work this way.',
        'Быстрое преобразование Фурье делит сигнал на чётные и нечётные отсчёты, считает каждую половину тем же способом и склеивает результат. Так работают FFTW и numpy.fft.',
      ),
    },
    {
      name: T('Multiplying big numbers', 'Умножение больших чисел'),
      text: T(
        "Python multiplies very long integers with Karatsuba's method: it splits each number into two halves and gets by with three multiplications of halves instead of four.",
        'Python умножает очень длинные целые методом Карацубы: делит каждое число на две половины и обходится тремя умножениями половин вместо четырёх.',
      ),
    },
  ],
  thumb() {
    let s = '';
    const box = (x: number, y: number, st: CellState): string => cell(x, y, 6, 7, st);
    for (let i = 0; i < 4; i++) s += box(11 + i * 7, 2, 'done');
    for (let i = 0; i < 4; i++) s += box(6 + i * 7 + (i > 1 ? 9 : 0), 13, i < 2 ? 'fr' : 'new');
    for (let i = 0; i < 4; i++) s += box(1 + i * 13, 24, i === 1 ? 'cur' : i === 0 ? 'done' : 'new');
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const want = [...NUMS];
    for (let i = 1; i < want.length; i++)
      for (let k = i; k > 0 && (want[k - 1] ?? 0) > (want[k] ?? 0); k--) [want[k - 1], want[k]] = [want[k] ?? 0, want[k - 1] ?? 0];
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'out')?.[1];
    const drawn = last?.view.segs[key(0, NUMS.length)]?.vals;
    if (got !== show(want)) return { ok: false, msg: `out ${got}, brute force ${show(want)}` };
    return show(drawn) === show(want) ? { ok: true } : { ok: false, msg: `drawn ${show(drawn)}, brute force ${show(want)}` };
  },
};

export default pattern;
