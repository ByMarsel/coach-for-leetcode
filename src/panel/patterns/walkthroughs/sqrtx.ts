// 69. Sqrt(x), on our own example: search the answer, the largest k with k · k <= x. A k that fits is kept (lo = mid),
// so mid is rounded up; the run shows the step where rounding down would leave the range as it was.
import { T, W, array, show, stackedPointers, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const X = 20;
const HI = Math.floor(X / 2);
const KS = Array.from({ length: HI }, (_, k) => k + 1);

type Ptr = [number | null, string];
type View = { states: CellState[]; ptrs: Ptr[]; sq: number | null };

const candidatesRu = (n: number): string => `${n} ${n === 1 ? 'кандидат' : n >= 2 && n <= 4 ? 'кандидата' : 'кандидатов'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let sq: number | null = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['x', String(X)],
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: KS.map((k): CellState => {
      if (done) return k === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      return k === mid ? 'cur' : 'fr';
    }),
    // Cell k sits at index k - 1.
    ptrs: [
      [lo === null ? null : lo - 1, 'lo'],
      ...(mid !== null && inRange(mid) && !done ? [[mid - 1, 'mid'] as Ptr] : []),
      [hi === null ? null : hi - 1, 'hi'],
    ],
    sq,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  push(1, `${X} is not below 2: search`, `${X} не меньше 2: ищем`);
  lo = 1;
  push(3, `The root of ${X} is at least 1: lo = 1`, `Корень из ${X} не меньше 1: lo = 1`);
  hi = HI;
  push(
    4,
    `(x / 2)² >= x once x >= 4, so the root is at most ${X} / 2: hi = ${hi}`,
    `(x / 2)² >= x уже при x >= 4, значит, корень не больше ${X} / 2: hi = ${hi}`,
  );
  while (lo < hi) {
    const n = hi - lo + 1;
    push(5, `${lo} < ${hi}: ${n} candidates left`, `${lo} < ${hi}: осталось ${candidatesRu(n)}`);
    const down = Math.floor((lo + hi) / 2);
    mid = Math.ceil((lo + hi) / 2);
    sq = null;
    if (n === 2)
      push(
        6,
        `Middle of ${lo}..${hi}, rounded up: mid = ${mid}. Rounded down it would be ${down} = lo: ${down} fits, lo = mid would change nothing, and the loop would never end`,
        `Середина ${lo}..${hi} с округлением вверх: mid = ${mid}. С округлением вниз вышло бы ${down} = lo: ${down} подходит, lo = mid ничего бы не изменил, и цикл не кончился бы`,
      );
    else push(6, `Middle of ${lo}..${hi}, rounded up: mid = ${mid}`, `Середина ${lo}..${hi} с округлением вверх: mid = ${mid}`);
    sq = mid * mid;
    if (sq <= X) {
      push(7, `${mid} · ${mid} = ${sq} <= ${X}: ${mid} fits`, `${mid} · ${mid} = ${sq} <= ${X}: ${mid} подходит`);
      lo = mid;
      push(8, `The root is ${mid} or more: keep ${mid}, lo = ${lo}`, `Корень — ${mid} или больше: ${mid} оставляем, lo = ${lo}`);
    } else {
      push(7, `${mid} · ${mid} = ${sq} > ${X}: ${mid} is too big`, `${mid} · ${mid} = ${sq} > ${X}: ${mid} слишком большое`);
      hi = mid - 1;
      push(10, `So is every k above ${mid}: hi = ${hi}`, `Как и все k больше ${mid}: hi = ${hi}`);
    }
  }
  sq = null;
  push(5, `lo = hi = ${lo}: one candidate left`, `lo = hi = ${lo}: остался один кандидат`);
  done = true;
  push(
    11,
    `${lo} · ${lo} = ${lo * lo} <= ${X} < ${(lo + 1) * (lo + 1)} = ${lo + 1} · ${lo + 1}: return ${lo}`,
    `${lo} · ${lo} = ${lo * lo} <= ${X} < ${(lo + 1) * (lo + 1)} = ${lo + 1} · ${lo + 1}: возвращаем ${lo}`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'sqrtx',
  pattern: 'binary-search',
  titleRu: 'Квадратный корень из x',
  hook: T('Binary search for the largest k with k · k <= x, rounding mid up so the range always shrinks: O(log x).', 'Бинпоиск наибольшего k с k · k <= x, mid округляем вверх, чтобы диапазон всегда сужался, — O(log x).'),
  retold: T(
    `You get a non-negative integer x. Return its square root rounded down, without a built-in power or root function. Our example: x = ${X} — the answer is 4: 4 · 4 = 16 fits under ${X}, 5 · 5 = 25 does not.`,
    `Дано неотрицательное целое x. Нужно вернуть квадратный корень из него, округлённый вниз, не пользуясь встроенными степенью и корнем. Наш пример: x = ${X} — ответ 4: 4 · 4 = 16 не больше ${X}, а 5 · 5 = 25 уже больше.`,
  ),
  example: T(
    `x = ${X}. The cells are the candidate roots 1..${HI}; we look for the largest k with k · k <= ${X}.`,
    `x = ${X}. Клетки — кандидаты в корни 1..${HI}; ищем наибольшее k, у которого k · k <= ${X}.`,
  ),
  why: {
    en: [
      'Squares grow: 1, 4, 9, 16, 25, … So the checks "k · k <= x" go yes, yes, …, no, no, and the answer is the last yes. Binary search finds that border.',
      'If mid fits, it may be the answer, so lo = mid keeps it. If it does not, nothing above it fits either: hi = mid − 1.',
      'Since lo = mid can leave lo where it was, mid is rounded up: with two candidates left it lands on the upper one, and the range always shrinks.',
    ],
    ru: [
      'Квадраты растут: 1, 4, 9, 16, 25, … Поэтому проверки «k · k <= x» идут «да, да, …, нет, нет», а ответ — последнее «да». Бинарный поиск находит эту границу.',
      'Если mid подходит, он может быть ответом, и lo = mid его оставляет. Если нет, не подходит и ничего больше него: hi = mid − 1.',
      'Раз lo = mid может оставить lo на месте, mid округляем вверх: когда кандидатов два, он попадает на верхний, и диапазон всегда сужается.',
    ],
  },
  complexity: T(
    'Time O(log x): the range 1..x / 2 halves on every step. Memory O(1). For a large x, mid · mid overflows a 32-bit integer: compare mid with x / mid instead, or count in 64 bits.',
    'Время O(log x): диапазон 1..x / 2 на каждом шаге делится пополам. Память O(1). При большом x произведение mid · mid не влезает в 32-битное целое: сравнивайте mid с x / mid или считайте в 64 битах.',
  ),
  code: [
    'function mySqrt(x):',
    '    if x < 2:',
    '        return x',
    '    lo = 1',
    '    hi = floor(x / 2)  // the root is at most x / 2',
    '    while lo < hi:',
    '        mid = ceil((lo + hi) / 2)  // round up',
    '        if mid * mid <= x:',
    '            lo = mid  // mid fits: keep it',
    '        else:',
    '            hi = mid - 1',
    '    return lo',
  ],
  legend: [
    ['fr', T('root still possible', 'корень ещё возможен')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('ruled out', 'отброшено')],
    ['done', T('the root', 'корень')],
  ],
  frames,
  render(view, lang) {
    let s = text(W / 2, 12, lang === 'ru' ? 'кандидаты в корень k' : 'candidate roots k', 'ts');
    const a = array({ values: KS, states: view.states, y: 26, h: 34, index: false });
    s += a.svg + stackedPointers(view.ptrs.flatMap(([i, n]: Ptr): [number, string][] => (i === null || i < 0 || i >= KS.length ? [] : [[a.X(i) + a.w / 2, n]])), 66).svg;
    s += text(8, 128, 'mid · mid', 'th', 'start');
    s +=
      view.sq === null
        ? text(104, 128, '—', 'ts', 'start')
        : text(104, 128, `${view.sq} ${view.sq <= X ? '≤' : '>'} x = ${X}`, 'th', 'start');
    return svg(146, s, `x = ${X}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    let want = 0;
    while ((want + 1) * (want + 1) <= X) want++;
    return last?.line === 11 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, counting up finds ${want}` };
  },
};

export default walkthrough;
