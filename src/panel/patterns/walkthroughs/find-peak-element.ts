// 162. Find Peak Element, on our own example: compare mid with its right neighbour and walk uphill. The array has two
// peaks; the first step goes left and drops the half with the other peak, since any one peak will do.
import { T, cell, edge, pointer, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [2, 5, 9, 4, 3, 6, 8, 1];
const N = NUMS.length;

type Ptr = [number | null, string];
// slope: the pair mid, mid + 1 compared at this step, and whether it goes up.
type View = { states: CellState[]; ptrs: Ptr[]; slope: { from: number; up: boolean } | null };

const at = (k: number): number => NUMS[k] ?? NaN;
const isPeak = (k: number): boolean => (k === 0 || at(k - 1) < at(k)) && (k === N - 1 || at(k + 1) < at(k));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let lo: number | null = null;
  let hi: number | null = null;
  let mid: number | null = null;
  let slope: View['slope'] = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['lo', show(lo)],
    ['hi', show(hi)],
    ['mid', show(mid)],
  ];
  const inRange = (k: number): boolean => lo !== null && hi !== null && k >= lo && k <= hi;
  const view = (): View => ({
    states: NUMS.map((_, k): CellState => {
      if (done) return k === lo ? 'done' : 'out';
      if (lo !== null && hi !== null && !inRange(k)) return 'out';
      return k === mid ? 'cur' : 'fr';
    }),
    ptrs: done ? [[lo, 'lo, hi']] : [[lo, 'lo'], ...(mid !== null && inRange(mid) ? [[mid, 'mid'] as Ptr] : []), [hi, 'hi']],
    slope,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  lo = 0;
  push(1, `lo starts at the first index, ${lo}`, `lo — первый индекс, ${lo}`);
  hi = N - 1;
  push(2, `hi starts at the last index, ${hi}`, `hi — последний индекс, ${hi}`);
  while (lo < hi) {
    slope = null;
    push(3, `${lo} < ${hi}: a peak is somewhere in ${lo}..${hi}`, `${lo} < ${hi}: пик где-то в ${lo}..${hi}`);
    mid = Math.floor((lo + hi) / 2);
    push(4, `Middle of ${lo}..${hi}: mid = ${mid}`, `Середина ${lo}..${hi}: mid = ${mid}`);
    const m = at(mid);
    const next = at(mid + 1);
    if (m < next) {
      slope = { from: mid, up: true };
      push(5, `${m} < ${next}: uphill to the right`, `${m} < ${next}: справа подъём`);
      lo = mid + 1;
      push(
        6,
        `Going up from ${m}, the slope has to turn down somewhere ahead, at the latest past the end: a peak is after mid, lo = ${lo}`,
        `Склон от ${m} идёт вверх и где-то впереди обязан повернуть вниз, самое позднее за концом: пик правее mid, lo = ${lo}`,
      );
    } else {
      slope = { from: mid, up: false };
      push(5, `${m} > ${next}: downhill to the right`, `${m} > ${next}: справа спуск`);
      // A peak in the half being dropped, mid + 1..hi, if there is one.
      const cut = mid;
      const end = hi;
      const other = NUMS.findIndex((_, k) => k > cut && k <= end && isPeak(k));
      hi = mid;
      if (other >= 0)
        push(
          8,
          `So a peak is at mid or to its left: hi = ${hi}. The dropped half has a peak too, ${at(other)}, but any one peak will do`,
          `Значит, пик на mid или левее: hi = ${hi}. В отброшенной половине тоже есть пик, ${at(other)}, но годится любой`,
        );
      else push(8, `So a peak is at mid or to its left: hi = ${hi}`, `Значит, пик на mid или левее: hi = ${hi}`);
    }
  }
  slope = null;
  push(3, `lo = hi = ${lo}: one index left`, `lo = hi = ${lo}: остался один индекс`);
  done = true;
  push(
    9,
    `${at(lo)} is bigger than both neighbours, ${at(lo - 1)} and ${at(lo + 1)}: return ${lo}`,
    `${at(lo)} больше обоих соседей, ${at(lo - 1)} и ${at(lo + 1)}: возвращаем ${lo}`,
  );
  return f;
}

// Bars rise from a baseline, the value above each, the index and the pointers under it.
const BASE = 128;
const UNIT = 10;
const BW = 32;
const BGAP = 9;
const BX = (360 - (N * BW + (N - 1) * BGAP)) / 2;
const bx = (k: number): number => BX + k * (BW + BGAP);
const top = (k: number): number => BASE - at(k) * UNIT;

const walkthrough: Walkthrough<View> = {
  slug: 'find-peak-element',
  pattern: 'binary-search',
  titleRu: 'Поиск пикового элемента',
  hook: T('Compare mid with its right neighbour and step uphill, halving the range: O(log n).', 'Сравниваем mid с правым соседом и идём в сторону подъёма, деля диапазон пополам, O(log n).'),
  label: T('Uphill', 'В гору'),
  retold: T(
    `You get an array where no two neighbours are equal. A peak is a number bigger than its neighbours; past both ends there is −∞. Return the index of any peak in O(log n) time. Our example: [${NUMS.join(', ')}] — 9 at index 2 and 8 at index 6 are peaks; the run returns 2.`,
    `Дан массив, где соседние числа не равны. Пик — число больше своих соседей; за обоими краями −∞. Нужно вернуть индекс любого пика за O(log n). Наш пример: [${NUMS.join(', ')}] — пики 9 на индексе 2 и 8 на индексе 6; прогон возвращает 2.`,
  ),
  example: T(
    `[${NUMS.join(', ')}] as bars. The arrow is the comparison of mid with its right neighbour.`,
    `[${NUMS.join(', ')}] в виде столбиков. Стрелка — сравнение mid с соседом справа.`,
  ),
  why: {
    en: [
      'Past the ends there is −∞, so walking uphill always reaches a peak: the slope cannot rise forever and has to turn down, at the latest past the end.',
      'If nums[mid] < nums[mid + 1], the slope rises to the right, and a peak is after mid. If not, it falls to the right: either mid is a peak or going left from it is uphill, so a peak is at mid or before it.',
      'Any peak is a valid answer, so dropping a half that also has one is fine. Here the first step drops the half with 8 and climbs to 9.',
    ],
    ru: [
      'За краями −∞, поэтому, идя в гору, всегда упрёшься в пик: склон не может расти бесконечно и обязан повернуть вниз, самое позднее за концом.',
      'Если nums[mid] < nums[mid + 1], справа подъём, и пик правее mid. Если нет, справа спуск: либо mid — пик, либо влево от него подъём, так что пик на mid или левее.',
      'Годится любой пик, поэтому можно отбросить половину, где тоже есть пик. Здесь первый шаг отбрасывает половину с 8 и поднимается к 9.',
    ],
  },
  complexity: T(
    'Time O(log n): every step halves the range. Memory O(1): three indices.',
    'Время O(log n): каждый шаг делит диапазон пополам. Память O(1): три индекса.',
  ),
  code: [
    'function findPeakElement(nums):',
    '    lo = 0',
    '    hi = len(nums) - 1',
    '    while lo < hi:',
    '        mid = floor((lo + hi) / 2)',
    '        if nums[mid] < nums[mid + 1]:  // uphill',
    '            lo = mid + 1',
    '        else:  // downhill: a peak at mid or before',
    '            hi = mid',
    '    return lo',
  ],
  legend: [
    ['fr', T('still in the range', 'ещё в диапазоне')],
    ['cur', T('middle, checked now', 'середина, проверяем')],
    ['out', T('thrown away', 'отброшено')],
    ['done', T('a peak', 'пик')],
  ],
  frames,
  render(view) {
    let s = '';
    NUMS.forEach((v, k) => {
      const h = v * UNIT;
      s += cell(bx(k), BASE - h, BW, h, view.states[k] ?? 'new');
      // A thrown-away bar's value fades with it.
      const value = text(bx(k) + BW / 2, BASE - h - 9, v, 'th');
      s += view.states[k] === 'out' ? `<g opacity="0.35">${value}</g>` : value;
      s += text(bx(k) + BW / 2, BASE + 10, k, 'ts');
    });
    if (view.slope) {
      const { from, up } = view.slope;
      s += edge(bx(from) + BW / 2, top(from) - 20, bx(from + 1) + BW / 2, top(from + 1) - 20, up ? 'cur' : 'alt', { arrow: true });
    }
    const by = new Map<number, string[]>();
    for (const [i, name] of view.ptrs) if (i !== null) by.set(i, [...(by.get(i) ?? []), name]);
    for (const [i, names] of by) s += pointer(bx(i) + BW / 2, BASE + 20, names.join(', '));
    return svg(BASE + 48, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'lo')?.[1]);
    return last?.line === 9 && isPeak(got) ? { ok: true } : { ok: false, msg: `returned ${got}, which is not a peak` };
  },
};

export default walkthrough;
