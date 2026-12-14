// 452. Minimum Number of Arrows to Burst Balloons, on our own example: sorted by end, each arrow is shot at the end
// of the first balloon it has to burst. Two balloons start exactly where an arrow is, and the run shows that touching
// the edge bursts a balloon: start ≤ arrowAt, so only start > arrowAt needs a new arrow.
import { T, edge, svg } from '../core.ts';
import type { EdgeKind, Frame, Walkthrough } from '../core.ts';
import { MAX, X, axis, fmt, lanes, list, subsets, LANE } from './interval-lanes.ts';
import type { Bar, Interval } from './interval-lanes.ts';

const INPUT: Interval[] = [[4, 8], [10, 12], [1, 6], [7, 9], [2, 4], [9, 11]];
const AXIS_Y = 4 + INPUT.length * LANE + 10;

type View = { lanes: Bar[]; arrows: [number, EdgeKind][] };

const ruArrows = (n: number): string => (n === 1 ? 'стрела' : n >= 2 && n <= 4 ? 'стрелы' : 'стрел');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const points = INPUT.map((iv): Interval => [...iv]);
  let arrows: number | null = null;
  let arrowAt: number | null = null;
  let start: number | null = null;
  let end: number | null = null;
  let at = -1;
  const burst = new Set<number>();
  const shots: number[] = [];
  const vars = (): [string, string][] => [
    ['arrows', arrows === null ? '–' : String(arrows)],
    ['arrowAt', arrowAt === null ? '–' : String(arrowAt)],
    ['start', start === null ? '–' : String(start)],
    ['end', end === null ? '–' : String(end)],
  ];
  const push = (line: number, en: string, ru: string, fresh = false) =>
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: points.map(([s, e], k): Bar => [s, e, k === at && !burst.has(k) ? 'cur' : burst.has(k) ? 'done' : 'new']),
        arrows: shots.map((x, k): [number, EdgeKind] => [x, fresh && k === shots.length - 1 ? 'cur' : 'tree']),
      },
    });

  points.sort((a, b) => a[1] - b[1]);
  const ends = points.map(([, e]) => e).join(', ');
  push(1, `Sort by end: ${ends}`, `Сортируем по концу: ${ends}`);
  const first = points[0] ?? [0, 0];
  at = 0;
  arrows = 1;
  push(2, `The balloon that ends first, ${fmt(first)}, needs an arrow anyway: arrows = 1`, `Шарику, который кончается раньше всех, ${fmt(first)}, стрела нужна в любом случае: arrows = 1`);
  arrowAt = first[1];
  shots.push(arrowAt);
  burst.add(0);
  push(
    3,
    `Shoot it at its end, ${arrowAt}: as far right as it allows, so the arrow can go through more balloons after it`,
    `Стреляем в его конец, ${arrowAt}: правее нельзя, а так стрела пройдёт и через другие шарики`,
    true,
  );
  for (let k = 1; k < points.length; k++) {
    const iv = points[k] ?? [0, 0];
    at = k;
    [start, end] = iv;
    const name = fmt(iv);
    push(4, `Next by end: ${name}`, `Следующий по концу: ${name}`);
    if (start > arrowAt) {
      push(5, `${start} > ${arrowAt}: the arrow at ${arrowAt} misses ${name}`, `${start} > ${arrowAt}: стрела в точке ${arrowAt} проходит мимо ${name}`);
      arrows += 1;
      push(6, `It needs a new arrow: arrows = ${arrows}`, `Нужна новая стрела: arrows = ${arrows}`);
      arrowAt = end;
      shots.push(arrowAt);
      burst.add(k);
      push(7, `Shoot it at its end, ${arrowAt}`, `Стреляем в его конец, ${arrowAt}`, true);
    } else {
      burst.add(k);
      push(
        5,
        start === arrowAt
          ? `${start} ≤ ${arrowAt}: ${name} starts exactly at the arrow. Touching the edge is enough, the arrow at ${arrowAt} bursts it`
          : `${start} ≤ ${arrowAt}: the arrow at ${arrowAt} already goes through ${name}`,
        start === arrowAt
          ? `${start} ≤ ${arrowAt}: ${name} начинается ровно там, где стрела. Задеть край достаточно, стрела в точке ${arrowAt} его лопает`
          : `${start} ≤ ${arrowAt}: стрела в точке ${arrowAt} уже проходит через ${name}`,
      );
    }
  }
  at = -1;
  push(8, `Return ${arrows}: arrows at ${shots.join(', ')}`, `Возвращаем ${arrows}: ${arrows} ${ruArrows(arrows)} в точках ${shots.join(', ')}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-number-of-arrows-to-burst-balloons',
  pattern: 'intervals',
  titleRu: 'Минимальное число стрел, чтобы лопнуть шары',
  hook: T('Sort by end and shoot at the end of the first balloon the last arrow missed: O(n log n).', 'Сортируем по концу и стреляем в конец первого шара, не задетого прошлой стрелой, — O(n log n).'),
  retold: T(
    `Balloons hang over a line, each one covering an interval [start, end]. An arrow shot straight up at point x bursts every balloon with start ≤ x ≤ end, even one it only touches at the edge. Find the fewest arrows that burst all the balloons. Our example: ${list(INPUT)} — the answer is 3.`,
    `Над прямой висят шарики, каждый занимает интервал [начало, конец]. Стрела, выпущенная вверх из точки x, лопает все шарики, где начало ≤ x ≤ конец, даже если только задевает край. Нужно найти наименьшее число стрел, которые лопнут все шарики. Наш пример: ${list(INPUT)} — ответ 3.`,
  ),
  example: T(
    `${list(INPUT)}. The balloons are drawn sorted by end, and each arrow is a vertical line at the point it is shot from.`,
    `${list(INPUT)}. Шарики нарисованы по порядку концов, каждая стрела — вертикальная линия в точке, откуда её выпустили.`,
  ),
  why: {
    en: [
      'The balloon that ends first must be burst by some arrow at or before its end. Shooting exactly at its end loses nothing: every other balloon such an arrow could burst starts before that end and, ending later, still covers it.',
      'So each new arrow goes to the end of the first balloon the last arrow missed. A later balloon is missed only if it starts after arrowAt; one that starts at arrowAt is touched and bursts.',
      'Each new arrow is for a balloon that starts after the previous arrow, so the balloons that got arrows, [2, 4], [7, 9] and [10, 12], share no point. No arrow can burst two of them, so fewer than 3 arrows is impossible.',
    ],
    ru: [
      'Шарик, который кончается раньше всех, должна лопнуть какая-то стрела не правее его конца. Выстрел ровно в его конец ничего не теряет: любой другой шарик, который могла лопнуть такая стрела, начинается раньше этого конца, а кончается позже — значит, тоже его накрывает.',
      'Поэтому каждая новая стрела летит в конец первого шарика, мимо которого прошла прошлая. Шарик пропущен, только если начинается правее arrowAt; тот, что начинается ровно в arrowAt, задет и лопается.',
      'Каждая новая стрела — для шарика, который начинается правее прошлой стрелы, поэтому у шариков, получивших стрелы, [2, 4], [7, 9] и [10, 12], нет общих точек. Одна стрела не лопнет два из них, значит, меньше 3 стрел не бывает.',
    ],
  },
  complexity: T(
    'Time O(n log n): the sort; the pass after it is O(n). Memory O(1) besides what the sort needs.',
    'Время O(n log n): сортировка; проход после неё — O(n). Память O(1), не считая того, что нужно сортировке.',
  ),
  code: [
    'function findMinArrowShots(points):',
    '    sort points by end',
    '    arrows = 1',
    '    arrowAt = points[0].end',
    '    for each [start, end] after the first:',
    '        if start > arrowAt:',
    '            arrows = arrows + 1',
    '            arrowAt = end',
    '    return arrows',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('current balloon, new arrow', 'текущий шарик, новая стрела')],
    ['done', T('burst', 'лопнул')],
  ],
  frames,
  render(view) {
    let s = lanes(view.lanes);
    for (const [x, kind] of view.arrows) s += edge(X(x), AXIS_Y - 6, X(x), 0, kind, { arrow: true });
    s += axis(AXIS_Y);
    return svg(AXIS_Y + 22, s, list(INPUT));
  },
  check(fs) {
    // Brute force: the fewest whole points that hit every balloon; the ends are whole, so whole points are enough.
    const covers = (pts: number[]): boolean => INPUT.every(([s, e]) => pts.some((x) => s <= x && x <= e));
    const want = Math.min(...subsets(MAX + 1).filter(covers).map((pts) => pts.length));
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'arrows')?.[1]);
    const shots = last?.view.arrows.map(([x]: [number, EdgeKind]) => x) ?? [];
    if (!covers(shots)) return { ok: false, msg: `arrows at ${shots.join(', ')} miss a balloon` };
    return last?.line === 8 && got === want && shots.length === got ? { ok: true } : { ok: false, msg: `arrows ${got}, brute force ${want}` };
  },
};

export default walkthrough;
