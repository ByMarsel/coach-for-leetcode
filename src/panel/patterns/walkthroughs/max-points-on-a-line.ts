// 149. Max Points on a Line, on our own example: each point in turn is p, and a map counts the points after it
// by the slope of the line from p to them. Equal slopes from one point mean one line.
import { T, cell, node, svg, text } from '../core.ts';
import type { CellState, ContentLang, Frame, Walkthrough } from '../core.ts';

const POINTS: [number, number][] = [
  [1, 1],
  [2, 3],
  [4, 2],
  [3, 5],
  [0, 4],
  [5, 9],
];
const N = POINTS.length;

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const at = (i: number): [number, number] => POINTS[i] ?? [0, 0];
const pt = (i: number | null): string => (i === null ? '–' : `(${at(i).join(', ')})`);

// The slope from point i to point j as a reduced fraction dy/dx, with dx made positive (or dy, on a vertical line),
// so one line always gets one key: 4/2 and 2/1 are the same slope, and so are 3/-1 and -3/1.
function slope(i: number, j: number): { key: string; raw: string; dx: number; dy: number } {
  const [x1, y1] = at(i);
  const [x2, y2] = at(j);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const g = gcd(dx, dy) || 1;
  let a = dy / g;
  let b = dx / g;
  if (b < 0 || (b === 0 && a < 0)) {
    a = -a;
    b = -b;
  }
  return { key: `${a}/${b}`, raw: `${dy}/${dx}`, dx, dy };
}

type View = {
  // p, and q while a pair is looked at.
  anchor: number | null;
  other: number | null;
  // Points after p on the slope with the most points, on the steps that read it off.
  group: number[];
  // The best line so far, through these two points.
  best: [number, number] | null;
  // The map as drawn: slope, how many points, state.
  count: [string, number, CellState][];
  done: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let p: number | null = null;
  let q: number | null = null;
  let count: Map<string, number> | null = null;
  let top: number | null = null;
  let best: number | null = null;
  let bestAt: [number, number] | null = null;
  let changed: string | null = null;
  let topKey: string | null = null;
  let group: number[] = [];
  let done = false;
  const showMap = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');
  const vars = (): [string, string][] => [
    ['p', pt(p)],
    ['q', pt(q)],
    ['count', showMap(count)],
    ['top', top === null ? '–' : String(top)],
    ['best', best === null ? '–' : String(best)],
  ];
  const view = (): View => ({
    anchor: done ? null : p,
    other: done ? null : q,
    group: done ? [] : group,
    best: bestAt,
    count: [...(count ?? [])].map(([k, v]): [string, number, CellState] => [k, v, k === changed ? 'cur' : k === topKey ? 'alt' : 'fr']),
    done,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  best = 1;
  push(1, 'A single point is always on a line: best = 1', 'Одна точка всегда лежит на прямой: best = 1');
  for (let i = 0; i < N; i++) {
    p = i;
    q = null;
    changed = null;
    topKey = null;
    group = [];
    if (i === 0) push(2, `p = ${pt(i)}: count the lines through it`, `p = ${pt(i)}: считаем прямые через неё`);
    else if (i === 1)
      push(
        2,
        `Next, p = ${pt(i)}. A line through ${pt(0)} was counted when it was p, so only the points after p matter`,
        `Дальше p = ${pt(i)}. Прямые через ${pt(0)} уже посчитаны, когда она была p, поэтому смотрим только точки после p`,
      );
    else push(2, `Next, p = ${pt(i)}`, `Дальше p = ${pt(i)}`);
    count = new Map();
    push(3, 'An empty map: slope → how many points after p lie on it', 'Пустой словарь: наклон → сколько точек после p на этой прямой');
    for (let j = i + 1; j < N; j++) {
      q = j;
      changed = null;
      const s = slope(i, j);
      push(
        4,
        `q = ${pt(j)}: dy = ${at(j)[1]} - ${at(i)[1]} = ${s.dy}, dx = ${at(j)[0]} - ${at(i)[0]} = ${s.dx}`,
        `q = ${pt(j)}: dy = ${at(j)[1]} - ${at(i)[1]} = ${s.dy}, dx = ${at(j)[0]} - ${at(i)[0]} = ${s.dx}`,
      );
      const n = (count.get(s.key) ?? 0) + 1;
      count.set(s.key, n);
      changed = s.key;
      const flipped = s.dx < 0 || (s.dx === 0 && s.dy < 0);
      const reduced = gcd(s.dx, s.dy) > 1;
      const [howEn, howRu] =
        s.raw === s.key
          ? [`Slope ${s.key}`, `Наклон ${s.key}`]
          : flipped && !reduced
            ? [`${s.raw} is written ${s.key} (one key per line)`, `${s.raw} пишем как ${s.key} (у прямой один ключ)`]
            : [`${s.raw} reduces to ${s.key}`, `${s.raw} сокращаем до ${s.key}`];
      push(
        5,
        n === 1 ? `${howEn}: count[${s.key}] = 1` : `${howEn}: one more point on that line, count[${s.key}] = ${n}`,
        n === 1 ? `${howRu}: count[${s.key}] = 1` : `${howRu}: ещё одна точка на этой прямой, count[${s.key}] = ${n}`,
      );
    }
    q = null;
    changed = null;
    if (count.size === 0) {
      top = 0;
      push(6, 'No points after p: top = 0', 'После p точек нет: top = 0');
    } else {
      top = Math.max(...count.values());
      const key = [...count].find(([, v]) => v === top)?.[0] ?? '';
      topKey = key;
      group = [];
      for (let j = i + 1; j < N; j++) if (slope(i, j).key === key) group.push(j);
      push(
        6,
        top === 1 ? 'Every slope has one point: top = 1' : `The most points on one slope: top = ${top}, slope ${key}`,
        top === 1 ? 'На каждом наклоне по одной точке: top = 1' : `Больше всего точек на одном наклоне: top = ${top}, наклон ${key}`,
      );
    }
    const line = top + 1;
    if (line > best) {
      best = line;
      bestAt = [i, group[0] ?? i];
      push(7, `With p itself that is ${line} points on one line: best = ${line}`, `Вместе с самой p это ${line} ${line <= 4 ? 'точки' : 'точек'} на одной прямой: best = ${line}`);
    } else
      push(
        7,
        `top + 1 = ${line} is not more than ${best}: best stays`,
        `top + 1 = ${line} не больше ${best}: best не меняется`,
      );
  }
  topKey = null;
  group = [];
  done = true;
  push(8, `Every point has been p: return ${best}`, `Каждая точка побывала p: возвращаем ${best}`);
  return f;
}

// The drawing: a coordinate grid on the left with the points, the line from p to q and the best line so far dashed;
// the map on the right, one row per slope.
const U = 19;
const OX = 34;
const OY = 14 + 9 * U;
const X = (x: number): number => OX + x * U;
const Y = (y: number): number => OY - y * U;
const MAP_X = 200;

// The part of the line through points i and j that lies inside the grid.
function across(i: number, j: number, cls: string): string {
  const [x1, y1] = at(i);
  const [x2, y2] = at(j);
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = -Infinity;
  let t1 = Infinity;
  for (const [d, lo, hi, s] of [
    [dx, -0.4, 5.4, x1],
    [dy, -0.4, 9.4, y1],
  ] as const) {
    if (d === 0) continue;
    const a = (lo - s) / d;
    const b = (hi - s) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  const f = (t: number) => [X(x1 + t * dx).toFixed(1), Y(y1 + t * dy).toFixed(1)];
  const [ax, ay] = f(t0);
  const [bx, by] = f(t1);
  return `<line class="${cls}" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>`;
}

function render(v: View, lang: ContentLang): string {
  let s = '';
  // Axes with a tick label on every unit.
  s += `<line class="ed-new" x1="${X(0)}" y1="${OY}" x2="${X(5) + 8}" y2="${OY}"/>`;
  s += `<line class="ed-new" x1="${X(0)}" y1="${OY}" x2="${X(0)}" y2="${Y(9) - 8}"/>`;
  for (let x = 0; x <= 5; x++) s += text(X(x), OY + 11, x, 'ts');
  for (let y = 0; y <= 9; y++) s += text(X(0) - 12, Y(y), y, 'ts');
  if (v.best) s += across(v.best[0], v.best[1], 'pt-best');
  if (v.anchor !== null && v.other !== null) s += across(v.anchor, v.other, 'ed-cur');
  else if (v.anchor !== null && v.group[0] !== undefined && v.group.length > 1) s += across(v.anchor, v.group[0], 'ed-alt');
  const onBest = (k: number): boolean => {
    if (!v.best) return false;
    const [a, b] = v.best;
    const [x1, y1] = at(a);
    const [x2, y2] = at(b);
    const [x, y] = at(k);
    return (x2 - x1) * (y - y1) === (y2 - y1) * (x - x1);
  };
  POINTS.forEach(([x, y], k) => {
    let st: CellState = 'new';
    if (v.done) st = onBest(k) ? 'done' : 'new';
    else if (k === v.anchor) st = 'cur';
    else if (k === v.other || v.group.includes(k)) st = 'alt';
    else if (v.anchor !== null && k < v.anchor) st = 'out';
    else if (v.anchor !== null && k > v.anchor && (v.other === null || k < v.other)) st = v.other === null && !v.group.length ? 'new' : 'fr';
    s += node(X(x), Y(y), 6, st, '');
    s += text(X(x) + 9, Y(y) - 8, `${x},${y}`, k === v.anchor || k === v.other ? 'th sm' : 'ts', 'start');
  });
  // The map: slope and how many points after p lie on it.
  s += text(MAP_X, 22, 'count', 'th', 'start');
  s += text(MAP_X, 38, lang === 'ru' ? 'наклон: точек' : 'slope: points', 'ts', 'start');
  if (!v.count.length) s += text(MAP_X, 64, '—', 'ts', 'start');
  v.count.forEach(([key, n, st], r) => {
    const y = 52 + r * 32;
    s += cell(MAP_X, y, 64, 26, st, key);
    s += cell(MAP_X + 70, y, 30, 26, st, n);
  });
  return svg(OY + 22, s, POINTS.map(([x, y]) => `(${x}, ${y})`).join(', '));
}

const LIST = POINTS.map(([x, y]) => `(${x}, ${y})`).join(', ');

const walkthrough: Walkthrough<View> = {
  slug: 'max-points-on-a-line',
  pattern: 'hash-map',
  titleRu: 'Максимум точек на одной прямой',
  hook: T('Fix each point and count the later points by reduced slope in a map: O(n²) time.', 'Фиксируем точку и считаем следующие точки по сокращённому наклону в словаре — O(n²).'),
  retold: T(
    `You get points on a plane, no two the same. Find the largest number of them that lie on one straight line. Our example: ${LIST} — the answer is 4: (1, 1), (2, 3), (3, 5) and (5, 9) lie on one line.`,
    `Даны точки на плоскости, все разные. Нужно найти, сколько больше всего из них лежит на одной прямой. Наш пример: ${LIST} — ответ 4: (1, 1), (2, 3), (3, 5) и (5, 9) лежат на одной прямой.`,
  ),
  example: T(
    `points ${LIST}. Each point in turn is p; the map counts the points after it by the slope of the line from p. The dashed line is the best one so far.`,
    `точки ${LIST}. Каждая точка по очереди становится p; словарь считает точки после неё по наклону прямой от p. Пунктир — лучшая прямая на этот момент.`,
  ),
  why: {
    en: [
      'Two lines through the same point p with the same slope are one line. So the points after p that share a slope with it lie on one line with p, and the map counts them.',
      'The slope is kept as a reduced fraction dy/dx, not as a division: 4/2 and 2/1 become one key, there is no rounding, and a vertical line is just 1/0.',
      'A line through an earlier point was already counted when that point was p, so each p only looks at the points after it.',
    ],
    ru: [
      'Две прямые через одну точку p с одинаковым наклоном — это одна прямая. Значит, точки после p с общим наклоном лежат на одной прямой с p, и словарь их считает.',
      'Наклон храним сокращённой дробью dy/dx, а не результатом деления: 4/2 и 2/1 дают один ключ, нет ошибок округления, а вертикальная прямая — просто 1/0.',
      'Прямая через более раннюю точку уже посчитана, когда та была p, поэтому каждая p смотрит только на точки после себя.',
    ],
  },
  complexity: T(
    'Time O(n²): every pair of points is looked at once (reducing the fraction adds a short gcd). Memory O(n): the map holds at most n − 1 slopes.',
    'Время O(n²): каждую пару точек смотрим один раз (сокращение дроби добавляет короткий НОД). Память O(n): в словаре не больше n − 1 наклонов.',
  ),
  code: [
    'function maxPoints(points):',
    '    best = 1',
    '    for each p in points:',
    '        count = empty map  // slope: points',
    '        for each q after p in points:',
    '            count[slope(p, q)] += 1',
    '        top = largest value in count, or 0',
    '        best = max(best, top + 1)',
    '    return best',
  ],
  legend: [
    ['cur', T('point p', 'точка p')],
    ['alt', T('q, or the top slope', 'q или самый частый наклон')],
    ['fr', T('already paired with p', 'уже в паре с p')],
    ['out', T('was p already', 'уже была p')],
    ['done', T('the best line', 'лучшая прямая')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'best')?.[1]);
    // Brute force: for every pair, how many points are on their line (the cross product is 0).
    let want = 1;
    for (let i = 0; i < N; i++)
      for (let j = i + 1; j < N; j++) {
        const [x1, y1] = at(i);
        const [x2, y2] = at(j);
        const on = POINTS.filter(([x, y]) => (x2 - x1) * (y - y1) === (y2 - y1) * (x - x1)).length;
        want = Math.max(want, on);
      }
    return last.line === 8 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
