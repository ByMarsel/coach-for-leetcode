import { T, svg, text, cell, edge } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

type Interval = [number, number];
type Bar = [number, number, CellState];
type View = { lanes: Bar[]; arrows: [number, EdgeKind][] };

const INPUT: Interval[] = [[3, 7], [1, 4], [9, 12], [5, 6], [6, 9], [2, 5], [10, 11]];
const MAX = 12;
const U = 21;
const X = (v: number): number => 90 + v * U;
const LANE = 22;
const BAR = 16;
const AXIS_Y = 168;
const fmt = ([s, e]: Interval): string => `[${s}, ${e}]`;
const list = (ivs: Interval[]): string => ivs.map(fmt).join(', ');
const ruArrows = (n: number): string => {
  const d = n % 10;
  const h = n % 100;
  return d === 1 && h !== 11 ? 'стрела' : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'стрелы' : 'стрел';
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const intervals = INPUT.map((iv): Interval => [...iv]);
  let arrows: number | null = null;
  let shot: number | null = null;
  let shotSet = false;
  let start: number | null = null;
  let end: number | null = null;
  let at = -1;
  const hit = new Set<number>();
  const shots: number[] = [];
  const vars = (): [string, string][] => [
    ['arrows', arrows === null ? '–' : String(arrows)],
    ['shot', shotSet ? (shot === null ? 'none' : String(shot)) : '–'],
    ['start', start === null ? '–' : String(start)],
    ['end', end === null ? '–' : String(end)],
  ];
  const push = (line: number, en: string, ru: string, fresh = false): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        lanes: intervals.map(([s, e], k): Bar => [s, e, k === at ? (hit.has(k) && line !== 4 && line !== 5 ? 'done' : 'cur') : hit.has(k) ? 'done' : 'new']),
        arrows: shots.map((x, k): [number, EdgeKind] => [x, fresh && k === shots.length - 1 ? 'cur' : 'tree']),
      },
    });
  };

  intervals.sort((a, b) => a[1] - b[1]);
  const ends = intervals.map(([, e]) => e).join(', ');
  push(1, `Sort by end: ${ends}`, `Сортируем по концу: ${ends}`);
  arrows = 0;
  push(2, 'No arrows yet: arrows = 0', 'Стрел пока нет: arrows = 0');
  shotSet = true;
  push(3, 'No shot yet: shot = none', 'Ещё не стреляли: shot = none');
  for (const [k, iv] of intervals.entries()) {
    at = k;
    [start, end] = iv;
    const name = fmt(iv);
    push(4, `Next interval by end: ${name}`, `Следующий по концу интервал: ${name}`);
    if (shot === null || start > shot) {
      push(
        5,
        shot === null ? 'shot is none: nothing hits it yet' : `${start} > ${shot}: the arrow at ${shot} misses it`,
        shot === null ? 'shot = none: в него ещё ничто не попало' : `${start} > ${shot}: стрела в точке ${shot} мимо`,
      );
      arrows += 1;
      push(6, `It needs a new arrow: arrows = ${arrows}`, `Нужна новая стрела: arrows = ${arrows}`);
      shot = end;
      shots.push(end);
      const x = iv[1];
      const more = intervals.flatMap(([s, e], m) => (s <= x && x <= e ? [m] : []));
      for (const m of more) hit.add(m);
      const later = more.filter((m) => m > k).map((m) => fmt(intervals[m] ?? [0, 0]));
      push(
        7,
        later.length
          ? `Shoot at its end, ${end}: as far right as it allows, so it also goes through ${later.join(', ')}`
          : `Shoot at its end, ${end}: as far right as it allows, to reach later intervals`,
        later.length
          ? `Стреляем в его конец, ${end}: правее нельзя, и так стрела проходит ещё и через ${later.join(', ')}`
          : `Стреляем в его конец, ${end}: правее нельзя, а так стрела достанет и следующие`,
        true,
      );
    } else {
      push(5, `${start} ≤ ${shot}: the arrow at ${shot} already goes through it`, `${start} ≤ ${shot}: стрела в точке ${shot} уже проходит через него`);
    }
  }
  at = -1;
  push(8, `Return ${arrows}: arrows at ${shots.join(', ')}`, `Возвращаем ${arrows}: ${arrows} ${ruArrows(arrows)} в точках ${shots.join(', ')}`);
  return f;
}

const variant: Variant<View> = {
  id: 'by-end',
  label: T('Sort by end', 'Сортировка по концу'),
  example: T(
    `balloons stretch over the spans ${list(INPUT)}. An arrow shot at point x bursts every balloon with start ≤ x ≤ end. What is the fewest arrows that burst them all? Answer: 3, at points 4, 6 and 11.`,
    `шарики растянуты на отрезках ${list(INPUT)}. Стрела в точке x лопает все шарики, где начало ≤ x ≤ конец. Какое наименьшее число стрел лопнет все? Ответ: 3 — в точках 4, 6 и 11.`,
  ),
  idea: T(
    'The same, but sort by end. That is how you pick the most intervals that do not overlap, or the fewest points that hit them all: the interval that ends first leaves the most room for the rest.',
    'То же, но сортируем по концу. Так выбирают как можно больше непересекающихся отрезков или как можно меньше точек, которые попадут во все: отрезок, который кончается раньше всех, оставляет больше места остальным.',
  ),
  how: {
    en: [
      'Sort by end when you choose points or intervals greedily and the one that ends first should go first.',
      'Keep only the last choice: here the last shot, the end of the interval it was made for.',
      'An interval that starts after it needs a new choice at its own end. Anything else is already covered, so skip it.',
      'To keep the most intervals that do not overlap, sort by end the same way: keep an interval if it starts after the end of the last kept one, and drop the rest.',
    ],
    ru: [
      'Сортируй по концу, когда жадно выбираешь точки или интервалы и первым должен идти тот, что кончается раньше.',
      'Помни только последний выбор: здесь последний выстрел, конец интервала, ради которого стреляли.',
      'Интервалу, который начинается правее него, нужен новый выбор в его собственном конце. Всё остальное уже покрыто — пропускай.',
      'Чтобы оставить как можно больше непересекающихся интервалов, сортируй так же по концу: бери интервал, если он начинается после конца последнего взятого, остальные выбрасывай.',
    ],
  },
  code: [
    'function minArrows(intervals):',
    '    sort intervals by end',
    '    arrows = 0',
    '    shot = none',
    '    for each [start, end] in intervals:',
    '        if shot is none or start > shot:',
    '            arrows = arrows + 1',
    '            shot = end',
    '    return arrows',
  ],
  legend: [
    ['new', T('not looked at yet', 'ещё впереди')],
    ['cur', T('current interval, new arrow', 'текущий интервал, новая стрела')],
    ['done', T('hit by an arrow', 'пробит стрелой')],
  ],
  frames,
  render(view) {
    let s = '';
    view.lanes.forEach(([a, b, st], i) => {
      const y = 4 + i * LANE;
      s += text(8, y + BAR / 2, fmt([a, b]), st === 'cur' ? 'th' : 't', 'start');
      s += cell(X(a), y, (b - a) * U, BAR, st);
    });
    for (const [x, kind] of view.arrows) s += edge(X(x), AXIS_Y - 6, X(x), 0, kind, { arrow: true });
    s += edge(X(0), AXIS_Y, X(MAX), AXIS_Y, 'new');
    for (let v = 0; v <= MAX; v++) {
      s += edge(X(v), AXIS_Y - 3, X(v), AXIS_Y + 3, 'new');
      s += text(X(v), AXIS_Y + 13, v, 'ts');
    }
    return svg(190, s);
  },
  check(fs) {
    const covers = (pts: number[]): boolean => INPUT.every(([s, e]) => pts.some((x) => s <= x && x <= e));
    const pick = (k: number, from: number): number[][] =>
      k === 0 ? [[]] : Array.from({ length: Math.max(0, MAX + 1 - from) }, (_, d) => pick(k - 1, from + d + 1).map((rest) => [from + d, ...rest])).flat();
    let brute = 0;
    while (!pick(brute, 0).some(covers)) brute++;
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'arrows')?.[1]);
    const shots = last?.view.arrows.map(([x]) => x) ?? [];
    if (!covers(shots)) return { ok: false, msg: `arrows at ${shots.join(', ')} miss an interval` };
    return last?.line === 8 && got === brute && shots.length === got ? { ok: true } : { ok: false, msg: `arrows ${got}, brute force ${brute}` };
  },
};

export default variant;
