// 228. Summary Ranges, on our own example: each number is an interval [x, x], and it joins the last range when it
// comes right after its end, x = end + 1. The drawing marks the slot end + 1, so the gap before 6 is plain to see.
import { T, cell, pointer, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { listOf } from './interval-lanes.ts';
import type { Interval } from './interval-lanes.ts';

const NUMS = [2, 3, 4, 6, 8, 9, 11];
const LO = 1;
const HI = 12;
const CW = 22;
const X = (v: number): number => 68 + (v - LO) * (CW + 2);
const NUMS_Y = 24;
const RANGES_Y = 104;
const H = 30;

const word = ([a, b]: Interval): string => (a === b ? `${a}` : `${a}->${b}`);
const words = (rs: readonly Interval[]): string => `[${rs.map((r) => `"${word(r)}"`).join(', ')}]`;

type View = {
  nums: CellState[];
  x: number | null;
  ranges: [number, number, CellState][];
  // The slot right after the last range's end, while the run checks whether x lands there.
  slot: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let ranges: Interval[] | null = null;
  let x: number | null = null;
  let at = -1;
  const vars = (): [string, string][] => [
    ['ranges', ranges ? listOf(ranges) : '–'],
    ['x', x === null ? '–' : String(x)],
  ];
  // last: the last range is the one x is compared with; grown: x just went into it.
  const push = (line: number, en: string, ru: string, { last = false, grown = false } = {}) => {
    const r = ranges ?? [];
    const top = r.length - 1;
    const end = r[top]?.[1];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nums: NUMS.map((_, k) => (k < at ? 'fr' : k === at ? 'cur' : 'new')),
        x,
        ranges: r.map(([a, b], j) => [a, b, j === top && grown ? 'cur' : j === top && last ? 'alt' : 'done']),
        slot: last && end !== undefined ? end + 1 : null,
      },
    });
  };

  push(1, `nums has ${NUMS.length} numbers, not empty`, `В nums ${NUMS.length} чисел, массив не пуст`);
  const first = NUMS[0] ?? 0;
  at = 0;
  x = null;
  ranges = [[first, first]];
  push(2, `The first range is the first number alone: [${first}, ${first}]`, `Первый диапазон — одно первое число: [${first}, ${first}]`, { grown: true });
  for (const [k, v] of NUMS.entries()) {
    if (k === 0) continue;
    at = k;
    x = v;
    push(3, `x = ${x}`, `x = ${x}`);
    const last = ranges.at(-1) ?? [first, first];
    if (x === last[1] + 1) {
      push(
        4,
        `${x} = ${last[1]} + 1: ${x} comes right after the last range [${last[0]}, ${last[1]}]`,
        `${x} = ${last[1]} + 1: ${x} идёт сразу за последним диапазоном [${last[0]}, ${last[1]}]`,
        { last: true },
      );
      last[1] = x;
      push(5, `The range grows: ${word(last)}`, `Диапазон растёт: ${word(last)}`, { grown: true });
    } else {
      push(
        4,
        `${x} ≠ ${last[1]} + 1: ${last[1] + 1} is missing, so ${x} cannot continue [${last[0]}, ${last[1]}]`,
        `${x} ≠ ${last[1]} + 1: числа ${last[1] + 1} нет, поэтому ${x} не продолжает [${last[0]}, ${last[1]}]`,
        { last: true },
      );
      ranges.push([x, x]);
      push(7, `Start a new range [${x}, ${x}]`, `Начинаем новый диапазон [${x}, ${x}]`, { grown: true });
    }
  }
  at = NUMS.length;
  x = null;
  push(
    8,
    `Return ${words(ranges)}: a range of one number is written without an arrow`,
    `Возвращаем ${words(ranges)}: диапазон из одного числа пишется без стрелки`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'summary-ranges',
  pattern: 'intervals',
  titleRu: 'Сводка диапазонов',
  hook: T('One pass: a number equal to the last end + 1 extends that range, any other starts a new one: O(n).', 'Один проход: число, равное концу последнего диапазона + 1, продлевает его, иначе начинает новый — O(n).'),
  retold: T(
    `You get a sorted array of distinct whole numbers. Cover them with the fewest ranges of consecutive numbers and write each range as "a->b", or as "a" if it holds one number. Our example: [${NUMS.join(', ')}] — the answer is ${words([[2, 4], [6, 6], [8, 9], [11, 11]])}.`,
    `Дан отсортированный массив различных целых чисел. Нужно покрыть их наименьшим числом диапазонов из чисел подряд и записать каждый как "a->b", а если в нём одно число — как "a". Наш пример: [${NUMS.join(', ')}] — ответ ${words([[2, 4], [6, 6], [8, 9], [11, 11]])}.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. The numbers stand at their places on a number line, so the gaps are empty slots; the ranges are below them.`,
    `[${NUMS.join(', ')}]. Числа стоят на своих местах числовой прямой, поэтому пропуски видны как пустые места; под ними — диапазоны.`,
  ),
  why: {
    en: [
      'Each number is an interval [x, x]. Whole numbers have nothing between x and x + 1, so x joins the last range exactly when x = end + 1.',
      'The array is sorted, so the last range is the only one x could continue: every earlier range ends further left.',
      'A number that is not end + 1 means a missing number before it, and the range has to end there. So the ranges are as few as possible: each one stops only at a real gap.',
    ],
    ru: [
      'Каждое число — интервал [x, x]. Между целыми x и x + 1 ничего нет, поэтому x присоединяется к последнему диапазону ровно тогда, когда x = конец + 1.',
      'Массив отсортирован, поэтому продолжить x может только последний диапазон: все прежние кончаются левее.',
      'Если число не равно конец + 1, перед ним пропущено число, и диапазон обязан там кончиться. Поэтому диапазонов как можно меньше: каждый обрывается только на настоящем пропуске.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the numbers. Memory O(1) besides the answer itself.',
    'Время O(n): один проход по числам. Память O(1), не считая самого ответа.',
  ),
  code: [
    'function summaryRanges(nums):',
    '    if nums is empty: return []',
    '    ranges = [[nums[0], nums[0]]]',
    '    for each x after the first:',
    '        if x == ranges.last.end + 1:',
    '            ranges.last.end = x',
    '        else:',
    '            add [x, x] to ranges',
    '    return ranges as "a->b", or "a" when a == b',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current number, the range it went into', 'текущее число и диапазон, куда оно попало')],
    ['fr', T('already in a range', 'уже в диапазоне')],
    ['alt', T('last range', 'последний диапазон')],
    ['out', T('end + 1: where the next number has to be', 'конец + 1: здесь должно быть следующее число')],
    ['done', T('ranges', 'диапазоны')],
  ],
  frames,
  render(view, lang) {
    let s = text(8, NUMS_Y + H / 2, 'nums', 'th', 'start');
    for (let v = LO; v <= HI; v++) s += text(X(v) + CW / 2, NUMS_Y - 12, v, 'ts');
    NUMS.forEach((v, k) => (s += cell(X(v), NUMS_Y, CW, H, view.nums[k] ?? 'new', v)));
    if (view.x !== null) s += pointer(X(view.x) + CW / 2, NUMS_Y + H + 6, 'x');
    s += text(8, RANGES_Y + H / 2, lang === 'ru' ? 'итог' : 'ranges', 'th', 'start');
    for (const [a, b, st] of view.ranges) s += cell(X(a), RANGES_Y, X(b) + CW - X(a), H, st, word([a, b]));
    if (view.slot !== null && view.slot <= HI) s += cell(X(view.slot), RANGES_Y, CW, H, 'out', view.slot);
    return svg(RANGES_Y + H + 6, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    // Brute force: a range starts at every number whose predecessor is missing and runs while the next one is there.
    const has = new Set(NUMS);
    const want: Interval[] = [];
    for (const v of NUMS) {
      if (has.has(v - 1)) continue;
      let end = v;
      while (has.has(end + 1)) end++;
      want.push([v, end]);
    }
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'ranges')?.[1];
    return last?.line === 8 && got === listOf(want) && last.cap.en.includes(words(want))
      ? { ok: true }
      : { ok: false, msg: `ranges ${got}, brute force ${listOf(want)}` };
  },
};

export default walkthrough;
