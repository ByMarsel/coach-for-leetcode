// 4. Median of Two Sorted Arrays, on our own example: binary search over the cut in the shorter array. The cut in a
// decides the cut in b, and the four numbers at the two cuts say whether a gives too few, too many or just enough.
import { T, cell, pointer, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const A = [1, 5, 9, 12, 20];
const B = [2, 3, 7, 10, 15, 18];
const M = A.length;
const N = B.length;
const HALF = Math.floor((M + N + 1) / 2);

// Past the ends: −∞ on the left, +∞ on the right.
const get = (xs: number[], k: number): number => (k < 0 ? -Infinity : k >= xs.length ? Infinity : (xs[k] ?? NaN));
const num = (x: number): string => (x === -Infinity ? '−∞' : x === Infinity ? '+∞' : String(x));

type View = {
  // Cuts: how many of a and of b go to the left half.
  i: number | null;
  j: number | null;
  lo: number | null;
  hi: number | null;
  // The four numbers at the cuts are lit while they are compared.
  compare: boolean;
  // At the end: the median's number, or both for an even count.
  answer: [string, number][] | null;
  // The check line under the drawing.
  note: string | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let half: number | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let leftMax: number | null = null;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['half', show(half)],
    ['i', show(i)],
    ['j', show(j)],
    ['leftMax', leftMax === null ? show(null) : num(leftMax)],
  ];
  const push = (line: number, en: string, ru: string, extra: Partial<View> = {}) =>
    f.push({ line, vars: vars(), cap: T(en, ru), view: { i, j, lo, hi, compare: false, answer: null, note: null, ...extra } });

  lo = 0;
  push(1, `a is the shorter array, ${M} numbers. Its cut can take 0..${M} of them: lo = 0`, `a — более короткий массив, ${M} чисел. Его разрез может взять от 0 до ${M} из них: lo = 0`);
  hi = M;
  push(2, `At most all ${M} numbers of a go left: hi = ${hi}`, `Влево могут уйти самое большее все ${M} чисел из a: hi = ${hi}`);
  half = HALF;
  push(
    3,
    `${M} + ${N} = ${M + N} numbers: the left half gets ${half}`,
    `${M} + ${N} = ${M + N} чисел: в левую половину идут ${half}`,
  );
  while (lo <= hi) {
    if (lo === hi) push(4, `${lo} <= ${hi}: one cut in a is left, ${lo}`, `${lo} <= ${hi}: в a остался один разрез, ${lo}`);
    else push(4, `${lo} <= ${hi}: cuts ${lo}..${hi} in a are still possible`, `${lo} <= ${hi}: в a ещё возможны разрезы ${lo}..${hi}`);
    i = Math.floor((lo + hi) / 2);
    // j still holds the last cut's value until the next line; the drawing leaves b uncut meanwhile.
    push(5, `Try the middle: i = ${i}, the first ${i} of a go left`, `Пробуем середину: i = ${i}, первые ${i} из a идут влево`, { j: null });
    j = half - i;
    push(6, `The other ${j} come from b: j = ${half} − ${i} = ${j}`, `Остальные ${j} берём из b: j = ${half} − ${i} = ${j}`);
    const aL = get(A, i - 1);
    const aR = get(A, i);
    const bL = get(B, j - 1);
    const bR = get(B, j);
    if (aL > bR) {
      const note = `a[i−1] = ${num(aL)} > b[j] = ${num(bR)}`;
      push(7, `${num(aL)} on the left of a is bigger than ${num(bR)} on the right of b: the left half is wrong`, `${num(aL)} слева в a больше ${num(bR)} справа в b: левая половина неправильная`, { compare: true, note });
      hi = i - 1;
      push(8, `Too many from a: move its cut left, hi = ${hi}`, `Из a взяли слишком много: двигаем разрез влево, hi = ${hi}`, { note });
      continue;
    }
    const ok1 = `a[i−1] = ${num(aL)} ≤ b[j] = ${num(bR)}`;
    push(7, `${num(aL)} <= ${num(bR)}: this pair is in order`, `${num(aL)} <= ${num(bR)}: эта пара в порядке`, { compare: true, note: ok1 });
    if (bL > aR) {
      const note = `${ok1} · b[j−1] = ${num(bL)} > a[i] = ${num(aR)}`;
      push(
        9,
        `But ${num(bL)} on the left of b is bigger than ${num(aR)} on the right of a: the left half is wrong`,
        `Но ${num(bL)} слева в b больше ${num(aR)} справа в a: левая половина неправильная`,
        { compare: true, note },
      );
      lo = i + 1;
      push(10, `Too few from a: move its cut right, lo = ${lo}`, `Из a взяли слишком мало: двигаем разрез вправо, lo = ${lo}`, { note });
      continue;
    }
    const note = `${ok1} · b[j−1] = ${num(bL)} ≤ a[i] = ${num(aR)}`;
    push(9, `${num(bL)} <= ${num(aR)}: this pair is in order too`, `${num(bL)} <= ${num(aR)}: и эта пара в порядке`, { compare: true, note });
    push(11, 'Every number on the left is at most every number on the right: this is the split', 'Каждое число слева не больше любого справа: это и есть разбиение', {
      compare: true,
      note,
    });
    leftMax = Math.max(aL, bL);
    const fromA = aL >= bL;
    push(12, `The biggest on the left: max(${num(aL)}, ${num(bL)}) = ${num(leftMax)}`, `Наибольшее слева: max(${num(aL)}, ${num(bL)}) = ${num(leftMax)}`, {
      answer: [[fromA ? 'a' : 'b', fromA ? i - 1 : j - 1]],
    });
    if ((M + N) % 2 === 1) {
      push(13, `${M + N} is odd: the left half has one number more`, `${M + N} — нечётное: в левой половине на одно число больше`, {
        answer: [[fromA ? 'a' : 'b', fromA ? i - 1 : j - 1]],
      });
      push(14, `So the median is that number: return ${num(leftMax)}`, `Значит, медиана — это число: возвращаем ${num(leftMax)}`, {
        answer: [[fromA ? 'a' : 'b', fromA ? i - 1 : j - 1]],
      });
      return f;
    }
    const rightMin = Math.min(aR, bR);
    const fromAR = aR <= bR;
    const both: [string, number][] = [
      [fromA ? 'a' : 'b', fromA ? i - 1 : j - 1],
      [fromAR ? 'a' : 'b', fromAR ? i : j],
    ];
    push(13, `${M + N} is even`, `${M + N} — чётное`, { answer: both });
    push(15, `The median is (${num(leftMax)} + ${num(rightMin)}) / 2 = ${(leftMax + rightMin) / 2}: return it`, `Медиана — (${num(leftMax)} + ${num(rightMin)}) / 2 = ${(leftMax + rightMin) / 2}: возвращаем её`, {
      answer: both,
    });
    return f;
  }
  return f;
}

// Two rows of cells, a on top and b below, each with its cut as a line in a gap.
const X0 = 44;
const CW = 34;
const GAP = 8;
const AY = 40;
const BY = 160;
const CH = 34;
const cx = (k: number): number => X0 + k * (CW + GAP);
// The x of the gap before index g: 0 is before the first cell, len is after the last one.
const gapX = (g: number): number => X0 + g * (CW + GAP) - GAP / 2;

const walkthrough: Walkthrough<View> = {
  slug: 'median-of-two-sorted-arrays',
  pattern: 'binary-search',
  titleRu: 'Медиана двух отсортированных массивов',
  hook: T('Binary search for the cut in the shorter array that splits all numbers in half: O(log(min(m, n))).', 'Бинарный поиск разреза в коротком массиве, делящего все числа пополам, — O(log(min(m, n))).'),
  label: T('Search the cut', 'Поиск разреза'),
  retold: T(
    `You get two sorted arrays. Find the median of all their numbers together — the middle one, or the mean of the two middle ones for an even count — in O(log(m + n)) time. Our example: a = [${A.join(', ')}], b = [${B.join(', ')}] — 11 numbers, the answer is 9.`,
    `Даны два отсортированных массива. Нужно найти медиану всех их чисел вместе — среднее по порядку число или полусумму двух средних, если чисел чётное количество, — за O(log(m + n)). Наш пример: a = [${A.join(', ')}], b = [${B.join(', ')}] — 11 чисел, ответ 9.`,
  ),
  example: T(
    `a = [${A.join(', ')}], b = [${B.join(', ')}]. The lines are the cuts: i numbers of a and j of b go to the left half. lo and hi bound the cut in a.`,
    `a = [${A.join(', ')}], b = [${B.join(', ')}]. Линии — разрезы: i чисел из a и j из b идут в левую половину. lo и hi ограничивают разрез в a.`,
  ),
  why: {
    en: [
      'The median splits all the numbers into two halves where every left number is at most every right one. If i numbers come from a, the other half − i must come from b, so the cut in a alone decides the split.',
      'Each array is sorted, so only two pairs can be out of order: a[i − 1] with b[j] and b[j − 1] with a[i]. If a[i − 1] > b[j], too many come from a and the cut moves left; if b[j − 1] > a[i], too few, and it moves right. That is a binary search over i.',
      'Searching over the shorter array keeps j between 0 and len(b). Here it takes three cuts: 2 is too few, 4 too many, 3 is right.',
    ],
    ru: [
      'Медиана делит все числа на две половины, где каждое левое не больше любого правого. Если из a взять i чисел, остальные half − i берутся из b, так что разрез в a один определяет всё разбиение.',
      'Каждый массив отсортирован, поэтому не в порядке могут быть только две пары: a[i − 1] с b[j] и b[j − 1] с a[i]. Если a[i − 1] > b[j], из a взяли слишком много, и разрез идёт влево; если b[j − 1] > a[i], слишком мало, и он идёт вправо. Это бинарный поиск по i.',
      'Поиск по более короткому массиву держит j между 0 и len(b). Здесь хватает трёх разрезов: 2 — мало, 4 — много, 3 — в самый раз.',
    ],
  },
  complexity: T(
    'Time O(log(min(m, n))): binary search over the cut in the shorter array. Memory O(1): the arrays are never merged.',
    'Время O(log(min(m, n))): бинарный поиск по разрезу в более коротком массиве. Память O(1): массивы не сливаются.',
  ),
  code: [
    'function findMedian(a, b):  // a is the shorter one',
    '    lo = 0',
    '    hi = len(a)',
    '    half = floor((len(a) + len(b) + 1) / 2)',
    '    while lo <= hi:',
    '        i = floor((lo + hi) / 2)  // how many of a go left',
    '        j = half - i  // the rest of the left half, from b',
    '        if a[i - 1] > b[j]:  // past an end: −∞ or +∞',
    '            hi = i - 1  // too many from a',
    '        else if b[j - 1] > a[i]:',
    '            lo = i + 1  // too few from a',
    '        else:  // every left number <= every right one',
    '            leftMax = max(a[i - 1], b[j - 1])',
    '            if (len(a) + len(b)) is odd:',
    '                return leftMax',
    '            return (leftMax + min(a[i], b[j])) / 2',
  ],
  legend: [
    ['fr', T('goes to the left half', 'идёт в левую половину')],
    ['new', T('goes to the right half', 'идёт в правую половину')],
    ['cur', T('compared at the cuts', 'сравниваем у разрезов')],
    ['done', T('the median', 'медиана')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    const lit = (name: 'a' | 'b', k: number): CellState => {
      if (view.answer) return view.answer.some(([n, x]) => n === name && x === k) ? 'done' : 'out';
      const cut = name === 'a' ? view.i : view.j;
      if (cut === null) return 'new';
      if (view.compare && (k === cut - 1 || k === cut)) return 'cur';
      return k < cut ? 'fr' : 'new';
    };
    const rowOf = (name: 'a' | 'b', xs: number[], y: number, cut: number | null, cutName: string) => {
      s += text(8, y + CH / 2, name, 'th', 'start');
      xs.forEach((v, k) => {
        s += text(cx(k) + CW / 2, y - 10, k, 'ts');
        s += cell(cx(k), y, CW, CH, lit(name, k), v);
      });
      if (cut !== null) {
        const x = gapX(cut);
        s += `<line class="ed-cur" x1="${x}" y1="${y - 22}" x2="${x}" y2="${y + CH + 6}"/>`;
        s += text(x, y - 30, `${cutName} = ${cut}`, 'th sm');
      }
    };
    rowOf('a', A, AY, view.i, 'i');
    // lo and hi bound the cut in a, so they point at gaps under it.
    if (view.lo !== null && view.hi !== null && !view.answer) {
      if (view.lo === view.hi) s += pointer(gapX(view.lo), AY + CH + 8, 'lo, hi');
      else {
        if (view.lo <= M) s += pointer(gapX(view.lo), AY + CH + 8, 'lo');
        if (view.hi >= 0) s += pointer(gapX(view.hi), AY + CH + 8, 'hi');
      }
    }
    rowOf('b', B, BY, view.j, 'j');
    if (view.note) s += text(8, BY + CH + 24, view.note, 'ts', 'start');
    else if (view.answer) s += text(8, BY + CH + 24, lang === 'ru' ? 'медиана' : 'the median', 'ts', 'start');
    return svg(BY + CH + 36, s, `[${A.join(', ')}], [${B.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const all = [...A, ...B].sort((x, y) => x - y);
    const want = all.length % 2 ? (all[(all.length - 1) / 2] ?? NaN) : ((all[all.length / 2 - 1] ?? NaN) + (all[all.length / 2] ?? NaN)) / 2;
    const got = Number(last?.vars.find(([k]) => k === 'leftMax')?.[1]);
    const ok = last?.line === 14 && got === want;
    return ok ? { ok: true } : { ok: false, msg: `returned ${got} on line ${last?.line}, sorting both finds ${want}` };
  },
};

export default walkthrough;
