// 435. Non-overlapping Intervals, on our own example: keep as many intervals as possible and count the rest.
// Sorted by end, an interval is kept when it starts at or after the end of the last kept one. The long [0, 9]
// starts first of all but is dropped: by end it comes late, and keeping it would block three short ones.
import { T, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { BAR, LANE, axis, barRow, fmt, guide, lanes, list, subsets } from './interval-lanes.ts';
import type { Bar, Interval } from './interval-lanes.ts';

const INPUT: Interval[] = [[4, 7], [0, 9], [8, 11], [1, 3], [10, 12], [3, 5], [6, 8]];
const KEPT_Y = 4 + INPUT.length * LANE + 4;
const AXIS_Y = KEPT_Y + BAR + 12;

type View = { lanes: Bar[]; kept: Bar[]; guide: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const intervals = INPUT.map((iv): Interval => [...iv]);
  let removed: number | null = null;
  let lastEnd: number | null = null;
  let lastEndSet = false;
  let start: number | null = null;
  let end: number | null = null;
  let at = -1;
  const kept = new Set<number>();
  const dropped = new Set<number>();
  const vars = (): [string, string][] => [
    ['removed', removed === null ? '–' : String(removed)],
    ['lastEnd', !lastEndSet ? '–' : lastEnd === null ? '-infinity' : String(lastEnd)],
    ['start', start === null ? '–' : String(start)],
    ['end', end === null ? '–' : String(end)],
  ];
  const state = (k: number): CellState => (k === at ? 'cur' : kept.has(k) ? 'done' : dropped.has(k) ? 'out' : 'new');
  const push = (line: number, en: string, ru: string, compare = false) =>
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: intervals.map(([s, e], k): Bar => [s, e, state(k)]),
        kept: intervals.flatMap(([s, e], k): Bar[] => (kept.has(k) ? [[s, e, k === at ? 'cur' : 'done']] : [])),
        guide: compare ? lastEnd : null,
      },
    });

  intervals.sort((a, b) => a[1] - b[1]);
  const ends = intervals.map(([, e]) => e).join(', ');
  push(1, `Sort by end: ${ends}`, `Сортируем по концу: ${ends}`);
  removed = 0;
  push(2, 'Nothing removed yet: removed = 0', 'Пока ничего не убрали: removed = 0');
  lastEndSet = true;
  push(3, 'Nothing kept yet, so any interval fits: lastEnd = -infinity', 'Пока ничего не оставили, подойдёт любой интервал: lastEnd = -infinity');
  let lastKept: Interval | null = null;
  for (const [k, iv] of intervals.entries()) {
    at = k;
    [start, end] = iv;
    const name = fmt(iv);
    push(4, `Next by end: ${name}`, `Следующий по концу: ${name}`);
    if (lastEnd === null || start >= lastEnd) {
      push(
        5,
        lastEnd === null
          ? `${start} ≥ -infinity: nothing is kept yet`
          : start === lastEnd
            ? `${start} ≥ ${lastEnd}: ${name} starts exactly where ${fmt(lastKept ?? [0, 0])} ends. Touching is not overlapping`
            : `${start} ≥ ${lastEnd}: ${name} starts after ${fmt(lastKept ?? [0, 0])} ends`,
        lastEnd === null
          ? `${start} ≥ -infinity: ещё ничего не оставили`
          : start === lastEnd
            ? `${start} ≥ ${lastEnd}: ${name} начинается ровно там, где кончается ${fmt(lastKept ?? [0, 0])}. Касание — не пересечение`
            : `${start} ≥ ${lastEnd}: ${name} начинается после конца ${fmt(lastKept ?? [0, 0])}`,
        true,
      );
      lastEnd = end;
      lastKept = iv;
      kept.add(k);
      push(6, `Keep ${name}: lastEnd = ${end}`, `Оставляем ${name}: lastEnd = ${end}`);
    } else {
      const first = start === Math.min(...INPUT.map(([s]) => s));
      const blocked = list(intervals.filter(([s, e], m) => kept.has(m) && s < iv[1] && iv[0] < e));
      push(
        5,
        `${start} < ${lastEnd}: ${name} overlaps ${fmt(lastKept ?? [0, 0])}, the last one kept`,
        `${start} < ${lastEnd}: ${name} пересекается с ${fmt(lastKept ?? [0, 0])}, последним оставленным`,
        true,
      );
      removed += 1;
      dropped.add(k);
      push(
        8,
        first
          ? `Remove ${name}: removed = ${removed}. It starts first of all, but ends late: keeping it would have cost ${blocked}`
          : `Remove ${name}: removed = ${removed}. It ends later than ${fmt(lastKept ?? [0, 0])}, so it would leave less room for the rest`,
        first
          ? `Убираем ${name}: removed = ${removed}. Он начинается раньше всех, но кончается поздно: ради него пришлось бы убрать ${blocked}`
          : `Убираем ${name}: removed = ${removed}. Он кончается позже ${fmt(lastKept ?? [0, 0])} и оставил бы остальным меньше места`,
      );
    }
  }
  at = -1;
  start = null;
  end = null;
  const left = intervals.filter((_, k) => kept.has(k));
  push(
    9,
    `Return ${removed}: what is left, ${list(left)}, does not overlap`,
    `Возвращаем ${removed}: оставшиеся ${list(left)} не пересекаются`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'non-overlapping-intervals',
  pattern: 'intervals',
  titleRu: 'Непересекающиеся интервалы',
  hook: T('Sort by end, keep each interval starting at or after the last kept end, count the rest: O(n log n).', 'Сортируем по концу и оставляем интервал, если он начинается не раньше последнего конца, — O(n log n).'),
  retold: T(
    `You get a list of intervals. Remove as few of them as possible so that no two of the rest overlap, and return how many you removed. Intervals that only touch, like [1, 3] and [3, 5], do not overlap. Our example: ${list(INPUT)} — the answer is 3.`,
    `Дан список интервалов. Нужно убрать как можно меньше из них, чтобы никакие два оставшихся не пересекались, и вернуть, сколько убрано. Интервалы, которые только касаются, как [1, 3] и [3, 5], не пересекаются. Наш пример: ${list(INPUT)} — ответ 3.`,
  ),
  example: T(
    `${list(INPUT)}. The intervals are drawn sorted by end; the ones kept are gathered in the bottom row.`,
    `${list(INPUT)}. Интервалы нарисованы по порядку концов; оставленные собраны в нижней строке.`,
  ),
  why: {
    en: [
      'Removing the fewest is the same as keeping the most. Of all the intervals, the one that ends first is always worth keeping: any other choice ends later and leaves less room for the rest.',
      'After it, the same choice repeats on what starts at or after its end. Sorted by end, that is one pass: keep an interval if start ≥ lastEnd, otherwise it overlaps the last kept one, so remove it.',
      'Sorting by start would go wrong here: [0, 9] starts first, and keeping it would block [1, 3], [3, 5] and [6, 8].',
    ],
    ru: [
      'Убрать как можно меньше — то же, что оставить как можно больше. Интервал, который кончается раньше всех, всегда стоит оставить: любой другой выбор кончается позже и оставляет остальным меньше места.',
      'Дальше тот же выбор повторяется среди тех, что начинаются не раньше его конца. По порядку концов это один проход: интервал остаётся, если начало ≥ lastEnd, иначе он пересекает последний оставленный — убираем.',
      'Сортировка по началу здесь ошиблась бы: [0, 9] начинается раньше всех, и, оставив его, мы закрыли бы [1, 3], [3, 5] и [6, 8].',
    ],
  },
  complexity: T(
    'Time O(n log n): the sort; the pass after it is O(n). Memory O(1) besides what the sort needs.',
    'Время O(n log n): сортировка; проход после неё — O(n). Память O(1), не считая того, что нужно сортировке.',
  ),
  code: [
    'function eraseOverlapIntervals(intervals):',
    '    sort intervals by end',
    '    removed = 0',
    '    lastEnd = -infinity',
    '    for each [start, end] in intervals:',
    '        if start >= lastEnd:',
    '            lastEnd = end',
    '        else:',
    '            removed = removed + 1',
    '    return removed',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('current interval', 'текущий интервал')],
    ['done', T('kept', 'оставлен')],
    ['out', T('removed', 'убран')],
  ],
  frames,
  render(view, lang) {
    let s = lanes(view.lanes);
    s += barRow(lang === 'ru' ? 'итог' : 'kept', view.kept, KEPT_Y);
    if (view.guide !== null) s += guide(view.guide, 2, KEPT_Y + BAR + 2);
    s += axis(AXIS_Y);
    return svg(AXIS_Y + 22, s, list(INPUT));
  },
  check(fs) {
    // Brute force: the largest set of intervals where every two at most touch.
    const apart = ([a, b]: Interval, [c, d]: Interval): boolean => b <= c || d <= a;
    const most = Math.max(
      ...subsets(INPUT.length)
        .filter((set) => set.every((x, i) => set.slice(i + 1).every((y) => apart(INPUT[x] ?? [0, 0], INPUT[y] ?? [0, 0]))))
        .map((set) => set.length),
    );
    const want = INPUT.length - most;
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'removed')?.[1]);
    const left = last?.view.kept.map(([a, b]: Bar): Interval => [a, b]) ?? [];
    if (!left.every((x, i) => left.slice(i + 1).every((y) => apart(x, y)))) return { ok: false, msg: 'the kept intervals overlap' };
    return last?.line === 9 && got === want && left.length === most ? { ok: true } : { ok: false, msg: `removed ${got}, brute force ${want}` };
  },
};

export default walkthrough;
