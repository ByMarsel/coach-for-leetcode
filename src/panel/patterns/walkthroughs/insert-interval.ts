// 57. Insert Interval, on our own example: the list is already sorted and has no overlaps, so one pass in three parts
// does it: copy what ends before the new interval, swallow what overlaps it, copy the rest. The new interval grows
// both ways: [3, 5] pulls its start left, and [7, 8], which only touches it, pushes its end right.
import { T, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { BAR, LANE, axis, barRow, fmt, guide, lanes, list, listOf } from './interval-lanes.ts';
import type { Bar, Interval } from './interval-lanes.ts';

const INTERVALS: Interval[] = [[0, 2], [3, 5], [7, 8], [9, 12]];
const NEW: Interval = [4, 7];
const NEW_Y = 4 + INTERVALS.length * LANE + 4;
const RESULT_Y = NEW_Y + LANE + 4;
const AXIS_Y = RESULT_Y + BAR + 12;

type View = { lanes: Bar[]; fresh: Bar | null; result: Bar[]; guide: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const n = INTERVALS.length;
  let result: Interval[] | null = null;
  let lo: number | null = null;
  let hi: number | null = null;
  let i: number | null = null;
  let placed = false;
  const vars = (): [string, string][] => [
    ['result', result ? listOf(result) : '–'],
    ['lo', lo === null ? '–' : String(lo)],
    ['hi', hi === null ? '–' : String(hi)],
    ['i', i === null ? '–' : String(i)],
  ];
  // cur: intervals[i] is the one this step looks at; at: the value the step compares with, drawn as a line;
  // added: the last interval of the result was just added.
  const push = (line: number, en: string, ru: string, { cur = false, at = null as number | null, added = false } = {}) => {
    const r = result ?? [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: INTERVALS.map(([s, e], k): Bar => [s, e, i !== null && k === i && cur ? 'cur' : i !== null && k < i ? 'out' : 'new']),
        fresh: lo === null || hi === null ? null : [lo, hi, placed ? 'out' : 'alt'],
        result: r.map(([s, e], k): Bar => [s, e, added && k === r.length - 1 ? 'cur' : 'done']),
        guide: at,
      },
    });
  };
  const iv = (k: number): Interval => INTERVALS[k] ?? [0, 0];

  result = [];
  push(1, 'The result is empty so far', 'Результат пока пуст');
  [lo, hi] = NEW;
  push(2, `The new interval: lo = ${lo}, hi = ${hi}`, `Новый интервал: lo = ${lo}, hi = ${hi}`);
  i = 0;
  push(3, 'Start from the first interval: i = 0', 'Начинаем с первого интервала: i = 0');

  while (i < n && iv(i)[1] < lo) {
    const [, e] = iv(i);
    push(4, `${e} < ${lo}: ${fmt(iv(i))} ends before the new interval starts`, `${e} < ${lo}: ${fmt(iv(i))} кончается раньше, чем начинается новый`, { cur: true, at: lo });
    result.push(iv(i));
    i += 1;
    push(5, `Copy it to the result as it is: i = ${i}`, `Копируем его в результат как есть: i = ${i}`, { added: true });
  }
  push(
    4,
    i < n ? `${iv(i)[1]} ≥ ${lo}: ${fmt(iv(i))} reaches the new interval, stop copying` : 'No intervals left',
    i < n ? `${iv(i)[1]} ≥ ${lo}: ${fmt(iv(i))} дотягивается до нового, копировать хватит` : 'Интервалы кончились',
    { cur: true, at: lo },
  );

  while (i < n && iv(i)[0] <= hi) {
    const [s, e] = iv(i);
    const name = fmt(iv(i));
    push(
      6,
      s === hi ? `${s} ≤ ${hi}: ${name} starts exactly where [${lo}, ${hi}] ends. Touching counts, so it joins` : `${s} ≤ ${hi}: ${name} overlaps [${lo}, ${hi}]`,
      s === hi ? `${s} ≤ ${hi}: ${name} начинается ровно там, где кончается [${lo}, ${hi}]. Касание считается, сливаем` : `${s} ≤ ${hi}: ${name} пересекается с [${lo}, ${hi}]`,
      { cur: true, at: hi },
    );
    const oldLo = lo;
    lo = Math.min(lo, s);
    push(
      7,
      lo < oldLo ? `min(${oldLo}, ${s}) = ${lo}: the new interval starts inside ${name}, so its start moves left to ${lo}` : `min(${oldLo}, ${s}) = ${lo}: the start stays`,
      lo < oldLo ? `min(${oldLo}, ${s}) = ${lo}: новый начинается внутри ${name}, поэтому его начало сдвигается влево, к ${lo}` : `min(${oldLo}, ${s}) = ${lo}: начало не меняется`,
      { cur: true },
    );
    const oldHi = hi;
    hi = Math.max(hi, e);
    push(
      8,
      hi > oldHi ? `max(${oldHi}, ${e}) = ${hi}: the end moves right to ${hi}` : `max(${oldHi}, ${e}) = ${hi}: the end stays`,
      hi > oldHi ? `max(${oldHi}, ${e}) = ${hi}: конец сдвигается вправо, к ${hi}` : `max(${oldHi}, ${e}) = ${hi}: конец не меняется`,
      { cur: true },
    );
    i += 1;
    push(9, `${name} is swallowed: i = ${i}`, `${name} поглощён: i = ${i}`);
  }
  push(
    6,
    i < n ? `${iv(i)[0]} > ${hi}: ${fmt(iv(i))} starts after [${lo}, ${hi}], nothing more to merge` : 'No intervals left to merge',
    i < n ? `${iv(i)[0]} > ${hi}: ${fmt(iv(i))} начинается правее [${lo}, ${hi}], сливать больше нечего` : 'Сливать больше нечего: интервалы кончились',
    { cur: true, at: hi },
  );
  result.push([lo, hi]);
  placed = true;
  push(10, `Add the merged interval [${lo}, ${hi}]`, `Добавляем слитый интервал [${lo}, ${hi}]`, { added: true });

  while (i < n) {
    push(11, `${fmt(iv(i))} is still left`, `Остался ${fmt(iv(i))}`, { cur: true });
    result.push(iv(i));
    i += 1;
    push(12, `Copy it as it is: i = ${i}`, `Копируем его как есть: i = ${i}`, { added: true });
  }
  push(11, `i = ${n}: no intervals left`, `i = ${n}: интервалы кончились`);
  push(13, `Return ${list(result)}`, `Возвращаем ${list(result)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'insert-interval',
  pattern: 'intervals',
  titleRu: 'Вставка интервала',
  hook: T('Copy the intervals that end before it, merge the overlapping ones into it, copy the rest: O(n).', 'Копируем интервалы до нового, сливаем с ним пересекающиеся, копируем остальные — O(n).'),
  retold: T(
    `You get a list of intervals sorted by start, with no two overlapping, and one new interval. Put the new interval in, merge it with every interval it overlaps or touches, and return a list that is still sorted and has no overlaps. Our example: ${list(INTERVALS)} and the new ${fmt(NEW)} — the answer is [0, 2], [3, 8], [9, 12].`,
    `Дан список интервалов, отсортированный по началу, без пересечений, и один новый интервал. Нужно вставить новый, слить его со всеми интервалами, с которыми он пересекается или соприкасается, и вернуть список — по-прежнему отсортированный и без пересечений. Наш пример: ${list(INTERVALS)} и новый ${fmt(NEW)} — ответ [0, 2], [3, 8], [9, 12].`,
  ),
  example: T(
    `${list(INTERVALS)}, new ${fmt(NEW)}. The list is on top, the new interval [lo, hi] below it, then the result.`,
    `${list(INTERVALS)}, новый ${fmt(NEW)}. Сверху список, под ним новый интервал [lo, hi], ниже результат.`,
  ),
  why: {
    en: [
      'The list is sorted and has no overlaps, so it splits into three runs in a row: intervals that end before lo, intervals that overlap the new one, and intervals that start after it. No sort is needed.',
      'Every overlapping interval widens [lo, hi] with min of the starts and max of the ends. One merged interval replaces them all, so the result has no overlaps.',
      'Touching counts as overlapping, and the signs say so: end < lo leaves an interval out only if it ends before lo, and start ≤ hi lets [7, 8] in, though it only starts at hi = 7.',
    ],
    ru: [
      'Список отсортирован и без пересечений, поэтому делится на три куска подряд: интервалы, которые кончаются до lo, интервалы, пересекающие новый, и интервалы правее него. Сортировать не нужно.',
      'Каждый пересекающийся интервал расширяет [lo, hi]: минимум начал и максимум концов. Вместо всех них в результат идёт один слитый интервал, поэтому пересечений в нём нет.',
      'Касание считается пересечением, и знаки это учитывают: конец < lo оставляет интервал в стороне, только если он кончается раньше lo, а начало ≤ hi впускает [7, 8], хотя он только начинается в hi = 7.',
    ],
  },
  complexity: T(
    'Time O(n): each interval is looked at once across the three loops. Memory O(n) for the result.',
    'Время O(n): за три цикла каждый интервал просматривается один раз. Память O(n) на результат.',
  ),
  code: [
    'function insert(intervals, newInterval):',
    '    result = []',
    '    [lo, hi] = newInterval',
    '    i = 0; n = len(intervals)',
    '    while i < n and intervals[i].end < lo:',
    '        add intervals[i] to result; i = i + 1',
    '    while i < n and intervals[i].start <= hi:',
    '        lo = min(lo, intervals[i].start)',
    '        hi = max(hi, intervals[i].end)',
    '        i = i + 1',
    '    add [lo, hi] to result',
    '    while i < n:',
    '        add intervals[i] to result; i = i + 1',
    '    return result',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('intervals[i]', 'intervals[i]')],
    ['alt', T('the new interval [lo, hi]', 'новый интервал [lo, hi]')],
    ['out', T('already handled', 'уже учтён')],
    ['done', T('result', 'результат')],
  ],
  frames,
  render(view, lang) {
    let s = lanes(view.lanes);
    if (view.fresh) s += barRow(lang === 'ru' ? 'новый' : 'new', [view.fresh], NEW_Y);
    s += barRow(lang === 'ru' ? 'итог' : 'result', view.result, RESULT_Y);
    if (view.guide !== null) s += guide(view.guide, 2, NEW_Y + BAR + 2);
    s += axis(AXIS_Y);
    return svg(AXIS_Y + 22, s, `${list(INTERVALS)}, ${fmt(NEW)}`);
  },
  check(fs) {
    // Brute force: put the new interval among the others, sort by start and merge what overlaps or touches.
    const all = [...INTERVALS, NEW].map((x): Interval => [...x]).sort((a, b) => a[0] - b[0]);
    const want: Interval[] = [];
    for (const [s, e] of all) {
      const last = want.at(-1);
      if (last && s <= last[1]) last[1] = Math.max(last[1], e);
      else want.push([s, e]);
    }
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 13 && got === listOf(want) ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${listOf(want)}` };
  },
};

export default walkthrough;
