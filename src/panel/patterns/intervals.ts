import { T, svg, text, cell, edge, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import byEnd from './intervals-by-end.ts';

type Interval = [number, number];
type Bar = [number, number, CellState];
type View = { lanes: Bar[]; merged: Bar[]; guide: number | null };

const INPUT: Interval[] = [[6, 9], [1, 3], [11, 12], [7, 8], [2, 5], [8, 10]];
const MAX = 12;
const U = 21;
const X = (v: number): number => 90 + v * U;
const LANE = 22;
const BAR = 16;
const MERGED_Y = 144;
const AXIS_Y = 172;
const fmt = ([s, e]: Interval): string => `[${s}, ${e}]`;
const list = (ivs: Interval[]): string => ivs.map(fmt).join(', ');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const intervals = INPUT.map((iv): Interval => [...iv]);
  let merged: Interval[] | null = null;
  let start: number | null = null;
  let end: number | null = null;
  let last: Interval | null = null;
  let at = -1;
  let lastAt = -1;
  let added = -1;
  const vars = (): [string, string][] => [
    ['merged', merged ? `[${list(merged)}]` : show(null)],
    ['start', show(start)],
    ['end', show(end)],
    ['last', last ? fmt(last) : show(null)],
  ];
  const push = (line: number, en: string, ru: string, withLast = false) =>
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: intervals.map(([s, e], i) => [s, e, i < at ? 'out' : i === at ? 'cur' : 'new']),
        merged: (merged ?? []).map(([s, e], j) => [s, e, j === added ? 'cur' : withLast && j === lastAt ? 'alt' : 'done']),
        guide: line === 5 && last ? last[1] : null,
      },
    });

  intervals.sort((a, b) => a[0] - b[0]);
  const starts = intervals.map(([s]) => s).join(', ');
  push(1, `Sort by start: ${starts}`, `Сортируем по началу: ${starts}`);
  const [first, ...rest] = intervals;
  if (!first) return f;
  merged = [[...first]];
  at = 0;
  added = 0;
  push(2, `Start merged with ${fmt(first)}`, `Итог начинается с ${fmt(first)}`);
  for (const [k, next] of rest.entries()) {
    at = k + 1;
    added = -1;
    [start, end] = next;
    const iv = fmt([start, end]);
    push(3, `Next interval: ${iv}`, `Следующий интервал: ${iv}`);
    lastAt = merged.length - 1;
    last = merged[lastAt] ?? null;
    if (!last) break;
    push(4, `Last merged interval: ${fmt(last)}`, `Последний в итоге: ${fmt(last)}`, true);
    if (start > last[1]) {
      push(5, `${start} > ${last[1]}: no overlap`, `${start} > ${last[1]}: не пересекаются`, true);
      merged.push([start, end]);
      added = merged.length - 1;
      push(6, `Add ${iv} as a new interval`, `Добавляем ${iv} как новый`, true);
    } else {
      push(5, `${start} ≤ ${last[1]}: they overlap`, `${start} ≤ ${last[1]}: пересекаются`, true);
      push(7, `Merge ${iv} into ${fmt(last)}`, `Вливаем ${iv} в ${fmt(last)}`, true);
      const old = last[1];
      last[1] = Math.max(old, end);
      const sign = end < old ? '<' : '=';
      push(
        8,
        end > old ? `End grows to ${end}: ${fmt(last)}` : `${end} ${sign} ${old}: end stays ${old}`,
        end > old ? `Конец растёт до ${end}: ${fmt(last)}` : `${end} ${sign} ${old}: конец остаётся ${old}`,
        true,
      );
    }
  }
  at = intervals.length;
  added = -1;
  push(9, `Answer: ${list(merged)}`, `Ответ: ${list(merged)}`);
  return f;
}

const pattern: Pattern<View> = {
  id: 'intervals',
  group: 'arrays',
  order: 6,
  name: T('Intervals', 'Интервалы'),
  short: T('Ranges that overlap', 'Отрезки, которые пересекаются'),
  label: T('Merge', 'Слияние'),
  variants: [byEnd],
  example: T(
    `meetings in a calendar: ${list(INPUT)}. Merge the overlapping ones to get the busy stretches of time. Answer: [1, 5], [6, 10], [11, 12].`,
    `встречи в календаре: ${list(INPUT)}. Объединить пересекающиеся, чтобы получить занятые промежутки времени. Ответ: [1, 5], [6, 10], [11, 12].`,
  ),
  recognise: T(
    'a list of [start, end] pairs, such as meetings or bookings, and a question about what overlaps.',
    'список пар [начало, конец], например встреч или бронирований, и вопрос о том, что пересекается.',
  ),
  idea: T(
    'Sort the intervals by start, and the ones that overlap end up next to each other. Then each interval is compared only with the one before it, not with all the others.',
    'Сортируем отрезки по началу, и те, что пересекаются, оказываются рядом. Дальше каждый отрезок сравниваем только с предыдущим, а не со всеми остальными.',
  ),
  how: {
    en: [
      'Sort by start. To keep as many non-overlapping intervals as possible, sort by end instead.',
      'Decide whether intervals that only touch overlap: start ≤ last end, or start < last end.',
      'Walk once and compare each interval only with the last one you kept: extend it or start a new one.',
      'To count how many overlap at once, turn each interval into +1 at its start and −1 at its end, sort these points and keep a running sum.',
    ],
    ru: [
      'Отсортируй по началу. Чтобы оставить как можно больше непересекающихся интервалов, сортируй по концу.',
      'Реши, пересекаются ли интервалы, которые только касаются: начало ≤ последнего конца или начало < последнего конца.',
      'Пройди один раз и сравнивай каждый интервал только с последним сохранённым: продли его или начни новый.',
      'Чтобы узнать, сколько интервалов идёт одновременно, преврати каждый в +1 в начале и −1 в конце, отсортируй эти точки и веди текущую сумму.',
    ],
  },
  code: [
    'function mergeIntervals(intervals):',
    '    sort intervals by start',
    '    merged = [intervals[0]]',
    '    for each [start, end] after the first:',
    '        last = last interval in merged',
    '        if start > last.end:',
    '            add [start, end] to merged',
    '        else:',
    '            last.end = max(last.end, end)',
    '    return merged',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('current interval', 'текущий интервал')],
    ['alt', T('last merged interval', 'последний в итоге')],
    ['done', T('merged result', 'итог')],
    ['out', T('already handled', 'уже учтён')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    view.lanes.forEach(([a, b, st], i) => {
      const y = 4 + i * LANE;
      s += text(8, y + BAR / 2, fmt([a, b]), st === 'cur' ? 'th' : 't', 'start');
      s += cell(X(a), y, (b - a) * U, BAR, st);
    });
    s += text(8, MERGED_Y + BAR / 2, lang === 'ru' ? 'итог' : 'merged', 'th', 'start');
    view.merged.forEach(([a, b, st]) => (s += cell(X(a), MERGED_Y, (b - a) * U, BAR, st)));
    if (view.guide !== null) s += edge(X(view.guide), 2, X(view.guide), MERGED_Y + BAR + 2, 'alt');
    s += edge(X(0), AXIS_Y, X(MAX), AXIS_Y, 'new');
    for (let v = 0; v <= MAX; v++) {
      s += edge(X(v), AXIS_Y - 3, X(v), AXIS_Y + 3, 'new');
      s += text(X(v), AXIS_Y + 13, v, 'ts');
    }
    return svg(194, s);
  },
  uses: [
    {
      name: T('Video in the browser', 'Видео в браузере'),
      text: T(
        'The browser keeps track of which parts of a video are already downloaded as a list of time ranges. Ranges that overlap or touch are merged into one, so the list stays short and sorted.',
        'Браузер хранит, какие куски видео уже скачаны, как список отрезков времени. Пересекающиеся и соседние отрезки он сливает в один, поэтому список остаётся коротким и упорядоченным.',
      ),
    },
    {
      name: T('Genomics', 'Генетика'),
      text: T(
        'bedtools merge joins overlapping stretches of a genome. The file is sorted by start first, and then each stretch is compared only with the previous one.',
        'bedtools merge склеивает пересекающиеся участки генома. Файл сначала сортируют по началу, а потом каждый участок сравнивают только с предыдущим.',
      ),
    },
    {
      name: T('PostgreSQL', 'PostgreSQL'),
      text: T(
        'PostgreSQL can store ranges of dates and numbers. The range_agg function gathers many ranges into a set with no overlaps, merging the ones that overlap.',
        'PostgreSQL умеет хранить диапазоны дат и чисел. Функция range_agg собирает много диапазонов в набор без пересечений, сливая те, что перекрываются.',
      ),
    },
  ],
  thumb() {
    return `<svg viewBox="0 0 48 32">${cell(2, 3, 20, 6, 'out')}${cell(12, 11, 18, 6, 'cur')}${cell(34, 7, 12, 6, 'new')}${cell(2, 23, 28, 6, 'done')}${cell(34, 23, 12, 6, 'done')}</svg>`;
  },
  check(fs) {
    const n = INPUT.length;
    const group = [...Array(n).keys()];
    const root = (a: number): number => {
      const up = group[a] ?? a;
      return up === a ? a : (group[a] = root(up));
    };
    for (const [i, [si, ei]] of INPUT.entries())
      for (const [j, [sj, ej]] of INPUT.entries()) if (j > i && si <= ej && sj <= ei) group[root(i)] = root(j);
    const spans: Record<number, Interval> = {};
    INPUT.forEach(([s, e], i) => {
      const g = root(i);
      const span = spans[g];
      spans[g] = span ? [Math.min(span[0], s), Math.max(span[1], e)] : [s, e];
    });
    const want = `[${list(Object.values(spans).sort((a, b) => a[0] - b[0]))}]`;
    const got = fs.at(-1)?.vars.find(([k]) => k === 'merged')?.[1];
    return got === want ? { ok: true } : { ok: false, msg: `merged ${got}, brute force ${want}` };
  },
};

export default pattern;
