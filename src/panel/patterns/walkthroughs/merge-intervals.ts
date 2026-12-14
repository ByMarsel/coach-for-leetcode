// 56. Merge Intervals, on our own example: sort by start, then each interval either joins the last one in the result
// or starts a new one. The example has intervals that only touch, [1, 4] and [4, 5], and the run shows that
// touching counts as overlapping: start ≤ end, not start < end.
import { T, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { BAR, LANE, axis, barRow, fmt, guide, lanes, list, listOf } from './interval-lanes.ts';
import type { Bar, Interval } from './interval-lanes.ts';

const INPUT: Interval[] = [[9, 12], [1, 4], [5, 7], [4, 5], [10, 11]];
const RESULT_Y = 4 + INPUT.length * LANE + 4;
const AXIS_Y = RESULT_Y + BAR + 12;

type View = { lanes: Bar[]; result: Bar[]; guide: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const intervals = INPUT.map((iv): Interval => [...iv]);
  let result: Interval[] | null = null;
  let start: number | null = null;
  let end: number | null = null;
  let at = -1;
  const vars = (): [string, string][] => [
    ['result', result ? listOf(result) : '–'],
    ['start', start === null ? '–' : String(start)],
    ['end', end === null ? '–' : String(end)],
  ];
  // last: the result's last interval is the one compared with; added: it was just added.
  const push = (line: number, en: string, ru: string, { last = false, added = false } = {}) => {
    const r = result ?? [];
    const top = r.length - 1;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: intervals.map(([s, e], i): Bar => [s, e, i < at ? 'out' : i === at ? 'cur' : 'new']),
        result: r.map(([s, e], j): Bar => [s, e, j === top && added ? 'cur' : j === top && last ? 'alt' : 'done']),
        guide: last && r.length ? (r[top]?.[1] ?? null) : null,
      },
    });
  };

  intervals.sort((a, b) => a[0] - b[0]);
  push(1, `Sort by start: ${list(intervals)}`, `Сортируем по началу: ${list(intervals)}`);
  result = [];
  push(2, 'The result is empty so far', 'Результат пока пуст');
  for (const [k, iv] of intervals.entries()) {
    at = k;
    [start, end] = iv;
    const name = fmt(iv);
    push(3, `Next interval: ${name}`, `Следующий интервал: ${name}`);
    const last = result.at(-1);
    if (last && start <= last[1]) {
      const touch = start === last[1];
      push(
        4,
        touch
          ? `${start} ≤ ${last[1]}: ${name} starts exactly where ${fmt(last)} ends. Touching counts as overlapping`
          : `${start} ≤ ${last[1]}: ${name} overlaps ${fmt(last)}`,
        touch
          ? `${start} ≤ ${last[1]}: ${name} начинается ровно там, где кончается ${fmt(last)}. Касание тоже считается пересечением`
          : `${start} ≤ ${last[1]}: ${name} пересекается с ${fmt(last)}`,
        { last: true },
      );
      const old = last[1];
      last[1] = Math.max(old, end);
      push(
        7,
        end > old ? `max(${old}, ${end}) = ${end}: the last interval grows to ${fmt(last)}` : `max(${old}, ${end}) = ${old}: ${name} lies inside ${fmt(last)}, the end stays ${old}`,
        end > old ? `max(${old}, ${end}) = ${end}: последний интервал растёт до ${fmt(last)}` : `max(${old}, ${end}) = ${old}: ${name} лежит внутри ${fmt(last)}, конец остаётся ${old}`,
        { last: true },
      );
    } else {
      push(
        4,
        last ? `${start} > ${last[1]}: a gap after ${fmt(last)}, no overlap` : 'The result is empty: nothing to join yet',
        last ? `${start} > ${last[1]}: после ${fmt(last)} есть зазор, не пересекаются` : 'Результат пуст: присоединяться пока не к чему',
        { last: true },
      );
      result.push([start, end]);
      push(5, `Add ${name} as a new interval`, `Добавляем ${name} как новый интервал`, { added: true });
    }
  }
  at = intervals.length;
  push(8, `Return ${list(result)}`, `Возвращаем ${list(result)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'merge-intervals',
  pattern: 'intervals',
  titleRu: 'Слияние интервалов',
  hook: T('Sort by start, then extend the last merged interval or open a new one: O(n log n).', 'Сортируем по началу и либо продлеваем последний интервал, либо открываем новый — O(n log n).'),
  retold: T(
    `You get a list of intervals [start, end] in any order. Join every group of intervals that overlap into one interval and return the intervals that are left. Intervals that only touch, like [1, 4] and [4, 5], also count as overlapping. Our example: ${list(INPUT)} — the answer is [1, 7], [9, 12].`,
    `Дан список интервалов [начало, конец] в любом порядке. Нужно слить каждую группу пересекающихся интервалов в один и вернуть то, что получилось. Интервалы, которые только касаются, как [1, 4] и [4, 5], тоже считаются пересекающимися. Наш пример: ${list(INPUT)} — ответ [1, 7], [9, 12].`,
  ),
  example: T(
    `${list(INPUT)}. Each interval is a bar on the axis, sorted by start; the result row is at the bottom.`,
    `${list(INPUT)}. Каждый интервал — полоска на оси, по порядку начал; внизу строка результата.`,
  ),
  why: {
    en: [
      'After sorting by start, an interval that starts past the end of the last group is followed only by intervals that start even further right. None of them can reach back into the group, so each group comes in a row.',
      'So each interval is compared only with the last one in the result: if it starts no later than its end, it joins it; otherwise it opens a new group.',
      'The end becomes max of the two ends, not just the new end: [10, 11] lies inside [9, 12], and taking its end would cut the interval short.',
    ],
    ru: [
      'После сортировки по началу за интервалом, который начинается правее конца последней группы, идут только интервалы, начинающиеся ещё правее. Ни один из них не дотянется назад до группы, поэтому группа идёт подряд.',
      'Поэтому каждый интервал сравниваем только с последним в результате: если он начинается не позже его конца — сливаем, иначе он открывает новую группу.',
      'Конец становится максимумом двух концов, а не просто новым концом: [10, 11] лежит внутри [9, 12], и его конец обрезал бы интервал.',
    ],
  },
  complexity: T(
    'Time O(n log n): the sort; the pass after it is O(n). Memory O(n) for the result, plus what the sort needs.',
    'Время O(n log n): сортировка; проход после неё — O(n). Память O(n) на результат и то, что нужно сортировке.',
  ),
  code: [
    'function merge(intervals):',
    '    sort intervals by start',
    '    result = []',
    '    for each [start, end] in intervals:',
    '        if result is empty or start > result.last.end:',
    '            add [start, end] to result',
    '        else:',
    '            result.last.end = max(result.last.end, end)',
    '    return result',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('current interval', 'текущий интервал')],
    ['alt', T('last interval in the result', 'последний в результате')],
    ['done', T('result', 'результат')],
    ['out', T('already handled', 'уже учтён')],
  ],
  frames,
  render(view, lang) {
    let s = lanes(view.lanes);
    s += barRow(lang === 'ru' ? 'итог' : 'result', view.result, RESULT_Y);
    if (view.guide !== null) s += guide(view.guide, 2, RESULT_Y + BAR + 2);
    s += axis(AXIS_Y);
    return svg(AXIS_Y + 22, s, list(INPUT));
  },
  check(fs) {
    // Brute force: two intervals are in one group when a chain of overlapping (or touching) intervals links them.
    const n = INPUT.length;
    const group = [...Array(n).keys()];
    const root = (a: number): number => {
      const up = group[a] ?? a;
      return up === a ? a : (group[a] = root(up));
    };
    for (const [i, [si, ei]] of INPUT.entries())
      for (const [j, [sj, ej]] of INPUT.entries()) if (j > i && si <= ej && sj <= ei) group[root(i)] = root(j);
    const spans = new Map<number, Interval>();
    INPUT.forEach(([s, e], i) => {
      const g = root(i);
      const span = spans.get(g);
      spans.set(g, span ? [Math.min(span[0], s), Math.max(span[1], e)] : [s, e]);
    });
    const want = listOf([...spans.values()].sort((a, b) => a[0] - b[0]));
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'result')?.[1];
    return last?.line === 8 && got === want ? { ok: true } : { ok: false, msg: `result ${got}, brute force ${want}` };
  },
};

export default walkthrough;
