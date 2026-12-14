// 918. Maximum Sum Circular Subarray, on our own ring: Kadane's run twice in one pass, for the largest run and for the
// smallest one. A run that wraps past the end is the whole ring minus a run in the middle, so it is total - lo.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [5, -2, -6, 3, -1, 4] as const;
const N = NUMS.length;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;
// A negative number in a sum goes in brackets: 3 - (-8).
const term = (x: number): string => (x < 0 ? `(${x})` : String(x));
const ROW = { w: 38, gap: 7, h: 30, x0: 74 };
const ROWS = ['nums', 'hiHere', 'hi', 'loHere', 'lo'] as const;
type Row = (typeof ROWS)[number];
const Y = (r: number): number => 26 + r * 42;
const TOTAL_Y = Y(ROWS.length) + 4;

type View = {
  nums: CellState[];
  // The four tables of the run, as they fill up, and the state of each cell.
  tables: Record<Exclude<Row, 'nums'>, (number | null)[]>;
  states: Record<Exclude<Row, 'nums'>, CellState[]>;
  total: number | null;
};
type Look = { cur?: number | null; write?: Exclude<Row, 'nums'>; read?: [Exclude<Row, 'nums'>, number][]; side?: 'hi' | 'lo'; answer?: boolean };

// The run a here-value sums, as a pair of indices.
type Span = [number, number];

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const tables: View['tables'] = { hiHere: NUMS.map(() => null), hi: NUMS.map(() => null), loHere: NUMS.map(() => null), lo: NUMS.map(() => null) };
  let i: number | null = null;
  let total: number | null = null;
  let hiHere: number | null = null;
  let hi: number | null = null;
  let loHere: number | null = null;
  let lo: number | null = null;
  let hiRun: Span = [0, 0];
  let loRun: Span = [0, 0];
  let hiBest: Span = [0, 0];
  let loBest: Span = [0, 0];
  const scene = ({ cur = null, write, read = [], side, answer = false }: Look): View => {
    const inSpan = (k: number, [a, b]: Span): boolean => k >= a && k <= b;
    const states = {} as View['states'];
    for (const name of ['hiHere', 'hi', 'loHere', 'lo'] as const)
      states[name] = NUMS.map((_, k): CellState =>
        read.some(([r, c]) => r === name && c === k) ? 'alt' : name === write && k === cur ? (answer ? 'done' : 'cur') : 'new',
      );
    return {
      nums: NUMS.map((_, k): CellState => {
        if (answer) return inSpan(k, loBest) ? 'out' : 'done';
        if (k === cur) return 'cur';
        if (side === 'hi' && inSpan(k, hiRun)) return 'fr';
        if (side === 'lo' && inSpan(k, loRun)) return 'out';
        return 'new';
      }),
      tables: { hiHere: [...tables.hiHere], hi: [...tables.hi], loHere: [...tables.loHere], lo: [...tables.lo] },
      states,
      total,
    };
  };
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['i', show(i)], ['total', show(total)], ['hiHere', show(hiHere)], ['hi', show(hi)], ['loHere', show(loHere)], ['lo', show(lo)]],
      cap: T(en, ru),
      view: scene(look),
    });
  };
  const x0 = NUMS[0];

  total = x0;
  push(1, `total = ${x0}: the sum of the whole ring, so far only nums[0]`, `total = ${x0}: сумма всего кольца, пока только nums[0]`, { cur: 0 });
  hiHere = x0;
  tables.hiHere[0] = x0;
  push(2, `hiHere = ${x0}: the largest run that ends at index 0`, `hiHere = ${x0}: наибольший отрезок, который кончается в индексе 0`, { cur: 0, write: 'hiHere', side: 'hi' });
  hi = x0;
  tables.hi[0] = x0;
  push(3, `hi = ${x0}: the largest run so far`, `hi = ${x0}: наибольший отрезок на данный момент`, { cur: 0, write: 'hi', side: 'hi' });
  loHere = x0;
  tables.loHere[0] = x0;
  push(4, `loHere = ${x0}: the smallest run that ends at index 0, the same number`, `loHere = ${x0}: наименьший отрезок, который кончается в индексе 0, — то же число`, {
    cur: 0,
    write: 'loHere',
    side: 'lo',
  });
  lo = x0;
  tables.lo[0] = x0;
  push(5, `lo = ${x0}: the smallest run so far`, `lo = ${x0}: наименьший отрезок на данный момент`, { cur: 0, write: 'lo', side: 'lo' });

  for (let k = 1; k < N; k++) {
    i = k;
    const x = NUMS[k] ?? 0;
    push(6, `i = ${k}: nums[${k}] = ${x}`, `i = ${k}: nums[${k}] = ${x}`, { cur: k });
    const t0: number = total ?? 0;
    total = t0 + x;
    push(7, `total = ${t0} + ${term(x)} = ${total}`, `total = ${t0} + ${term(x)} = ${total}`, { cur: k });

    const hiExt = hiHere + x;
    const hiFresh = x > hiExt;
    hiHere = Math.max(x, hiExt);
    tables.hiHere[k] = hiHere;
    hiRun = hiFresh ? [k, k] : [hiRun[0], k];
    push(
      8,
      `hiHere = max(${x}, ${tables.hiHere[k - 1]} + ${term(x)}) = ${hiHere}: ${hiFresh ? 'start a new run here' : 'extend the run'} ${list(NUMS.slice(hiRun[0], k + 1))}`,
      `hiHere = max(${x}, ${tables.hiHere[k - 1]} + ${term(x)}) = ${hiHere}: ${hiFresh ? 'начинаем новый отрезок' : 'продлеваем отрезок'} ${list(NUMS.slice(hiRun[0], k + 1))}`,
      { cur: k, write: 'hiHere', read: [['hiHere', k - 1]], side: 'hi' },
    );
    const hiWas = hi;
    hi = Math.max(hi, hiHere);
    tables.hi[k] = hi;
    if (hiHere > hiWas) hiBest = [...hiRun];
    push(
      9,
      hiHere > hiWas ? `hi = max(${hiWas}, ${hiHere}) = ${hi}: a new largest run` : `hi = max(${hiWas}, ${hiHere}) = ${hi}`,
      hiHere > hiWas ? `hi = max(${hiWas}, ${hiHere}) = ${hi}: новый наибольший отрезок` : `hi = max(${hiWas}, ${hiHere}) = ${hi}`,
      { cur: k, write: 'hi', read: [['hi', k - 1], ['hiHere', k]], side: 'hi' },
    );

    const loExt = loHere + x;
    const loFresh = x < loExt;
    loHere = Math.min(x, loExt);
    tables.loHere[k] = loHere;
    loRun = loFresh ? [k, k] : [loRun[0], k];
    push(
      10,
      `loHere = min(${x}, ${tables.loHere[k - 1]} + ${term(x)}) = ${loHere}: ${loFresh ? 'start a new run here' : 'extend the run'} ${list(NUMS.slice(loRun[0], k + 1))}`,
      `loHere = min(${x}, ${tables.loHere[k - 1]} + ${term(x)}) = ${loHere}: ${loFresh ? 'начинаем новый отрезок' : 'продлеваем отрезок'} ${list(NUMS.slice(loRun[0], k + 1))}`,
      { cur: k, write: 'loHere', read: [['loHere', k - 1]], side: 'lo' },
    );
    const loWas = lo;
    lo = Math.min(lo, loHere);
    tables.lo[k] = lo;
    if (loHere < loWas) loBest = [...loRun];
    push(
      11,
      loHere < loWas ? `lo = min(${loWas}, ${loHere}) = ${lo}: a new smallest run` : `lo = min(${loWas}, ${loHere}) = ${lo}`,
      loHere < loWas ? `lo = min(${loWas}, ${loHere}) = ${lo}: новый наименьший отрезок` : `lo = min(${loWas}, ${loHere}) = ${lo}`,
      { cur: k, write: 'lo', read: [['lo', k - 1], ['loHere', k]], side: 'lo' },
    );
  }
  i = null;
  const last = N - 1;
  push(
    12,
    `hi = ${hi} ≥ 0, so not every number is negative and the run around the end keeps at least one number. If all were negative, lo would be the whole ring and total - lo = 0 would stand for an empty run`,
    `hi = ${hi} ≥ 0, значит, не все числа отрицательные, и в отрезке через край останется хотя бы одно число. Будь все отрицательными, lo был бы всем кольцом, а total - lo = 0 означал бы пустой отрезок`,
    { read: [['hi', last]] },
  );
  const wrap = (total ?? 0) - (lo ?? 0);
  const answer = Math.max(hi, wrap);
  const kept = [...NUMS.slice(loBest[1] + 1), ...NUMS.slice(0, loBest[0])];
  const cut = list(NUMS.slice(loBest[0], loBest[1] + 1));
  const plain = list(NUMS.slice(hiBest[0], hiBest[1] + 1));
  push(
    14,
    `Return max(${hi}, ${total} - ${term(lo)}) = max(${hi}, ${wrap}) = ${answer}: cutting the smallest run ${cut} out of the ring leaves ${list(kept)}, which goes past the end and beats the plain run ${plain}`,
    `Возвращаем max(${hi}, ${total} - ${term(lo)}) = max(${hi}, ${wrap}) = ${answer}: если вырезать из кольца наименьший отрезок ${cut}, останется ${list(kept)}, он идёт через край и обгоняет обычный отрезок ${plain}`,
    { cur: last, write: 'lo', read: [['hi', last]], answer: true },
  );
  return f;
}

function render(view: View): string {
  const blank = (a: (number | null)[]): (number | string)[] => a.map((v) => (v === null ? '' : v));
  let s = '';
  ROWS.forEach((name, r) => {
    s += text(8, Y(r) + ROW.h / 2, name, 'th', 'start');
    s +=
      name === 'nums'
        ? array({ ...ROW, y: Y(r), values: NUMS, states: view.nums }).svg
        : array({ ...ROW, y: Y(r), values: blank(view.tables[name]), states: view.states[name], index: false }).svg;
  });
  s += text(8, TOTAL_Y, 'total', 'th', 'start') + text(ROW.x0, TOTAL_Y, view.total === null ? '–' : view.total, 't', 'start');
  return svg(TOTAL_Y + 14, s, list(NUMS));
}

const walkthrough: Walkthrough<View> = {
  slug: 'maximum-sum-circular-subarray',
  pattern: 'dp',
  titleRu: 'Максимальная сумма кольцевого подмассива',
  hook: T('One Kadane pass finds the largest and the smallest run; a wrapped run is total minus the smallest: O(n).', 'Один проход Кадане ищет наибольший и наименьший отрезок; кольцевой отрезок — total минус наименьший, O(n).'),
  retold: T(
    `You get an array of integers nums arranged in a ring: after the last element comes the first again. Find the subarray with the largest sum and return that sum. A subarray is a block of one or more elements in a row, with no gaps; here it may go past the end and on from the start, but takes each element at most once. Our example: ${list(NUMS)} — the answer is 11, from the subarray [3, -1, 4, 5] that goes past the end.`,
    `Дан массив целых чисел nums, замкнутый в кольцо: после последнего элемента снова идёт первый. Найди подмассив с наибольшей суммой и верни эту сумму. Подмассив — это один или несколько элементов, идущих подряд без пропусков; здесь он может перейти через конец к началу, но каждый элемент берётся не больше одного раза. Наш пример: ${list(NUMS)} — ответ 11, это подмассив [3, -1, 4, 5], который идёт через край.`,
  ),
  example: T(
    `${list(NUMS)}. The plain largest run is [3, -1, 4] = 6, but the answer is the run past the end: the whole ring, 3, minus its smallest run [-2, -6] = -8.`,
    `${list(NUMS)}. Обычный наибольший отрезок — [3, -1, 4] = 6, но ответ — отрезок через край: всё кольцо, 3, минус его наименьший отрезок [-2, -6] = -8.`,
  ),
  why: {
    en: [
      'The best run either stays inside the array, and plain Kadane finds it as hi, or it goes past the end. Then the numbers it leaves out form a run in the middle, and to make the kept part largest that left-out run must be the smallest: total - lo.',
      'The smallest run is found the same way as the largest, with min instead of max, in the same pass.',
      'If every number is negative, the smallest run is the whole ring and total - lo = 0 stands for taking nothing, which is not allowed. Then hi, the largest single number, is returned instead.',
    ],
    ru: [
      'Лучший отрезок либо лежит внутри массива — его как hi находит обычный алгоритм Кадане, — либо идёт через край. Тогда оставшиеся числа образуют отрезок в середине, и чтобы взятая часть была наибольшей, оставшийся отрезок должен быть наименьшим: total - lo.',
      'Наименьший отрезок ищется так же, как наибольший, только через min вместо max, в том же проходе.',
      'Если все числа отрицательные, наименьший отрезок — всё кольцо, и total - lo = 0 означает «не брать ничего», а так нельзя. Тогда возвращаем hi — наибольшее отдельное число.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, each number updates five values. Memory O(1): five numbers; the rows in the picture show their history.',
    'Время O(n): один проход, каждое число обновляет пять значений. Память O(1): пять чисел; строки на рисунке показывают их историю.',
  ),
  code: [
    'function maxCircular(nums):',
    '    total = nums[0]',
    '    hiHere = nums[0]  // largest run that ends at i',
    '    hi = nums[0]',
    '    loHere = nums[0]  // smallest run that ends at i',
    '    lo = nums[0]',
    '    for i from 1 to len(nums) - 1:',
    '        total = total + nums[i]',
    '        hiHere = max(nums[i], hiHere + nums[i])',
    '        hi = max(hi, hiHere)',
    '        loHere = min(nums[i], loHere + nums[i])',
    '        lo = min(lo, loHere)',
    '    if hi < 0:',
    '        return hi  // every number is negative',
    '    return max(hi, total - lo)',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('the run that hiHere sums', 'отрезок, который суммирует hiHere')],
    ['out', T('the run that loHere sums; at the end, the part cut out', 'отрезок, который суммирует loHere; в конце — вырезанная часть')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer: the run past the end', 'ответ: отрезок через край')],
  ],
  frames,
  render,
  check(fs) {
    // Every run on the ring: a start and a length from 1 to n.
    let brute = -Infinity;
    for (let a = 0; a < N; a++) {
      let sum = 0;
      for (let len = 1; len <= N; len++) {
        sum += NUMS[(a + len - 1) % N] ?? 0;
        brute = Math.max(brute, sum);
      }
    }
    const last = fs.at(-1);
    if (last === undefined) return { ok: false, msg: 'no steps' };
    const hi = Number(last.vars.find(([k]) => k === 'hi')?.[1]);
    const total = Number(last.vars.find(([k]) => k === 'total')?.[1]);
    const lo = Number(last.vars.find(([k]) => k === 'lo')?.[1]);
    const got = hi < 0 ? hi : Math.max(hi, total - lo);
    if (got !== brute) return { ok: false, msg: `returned ${got}, brute force ${brute}` };
    const drawn = last.view.nums.reduce((a: number, st: CellState, k: number) => a + (st === 'done' ? (NUMS[k] ?? 0) : 0), 0);
    if (drawn !== brute) return { ok: false, msg: `the drawn run sums to ${drawn}` };
    return { ok: true };
  },
};

export default walkthrough;
