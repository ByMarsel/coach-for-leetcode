// 11. Container With Most Water, on our own example: two pointers start at the end walls and the lower one moves in.
import { T, W, pointer, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const HEIGHTS = [2, 6, 3, 5, 1, 4, 7, 3];

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  // The water between left and right: its level from the low line, plus its area from the area line, until a wall moves.
  water: 'level' | 'area' | null;
  // The walls of the best container so far.
  best: [number, number] | null;
};

const area = (i: number, j: number): number => (j - i) * Math.min(HEIGHTS[i] ?? 0, HEIGHTS[j] ?? 0);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left: number | null = null;
  let right: number | null = null;
  let low: number | null = null;
  let size: number | null = null;
  let best: number | null = null;
  let bestAt: [number, number] | null = null;
  let water: View['water'] = null;
  let done = false;
  const vars = (): [string, string][] => [
    ['left', show(left)],
    ['right', show(right)],
    ['low', show(low)],
    ['area', show(size)],
    ['best', show(best)],
  ];
  const view = (): View => ({
    states: HEIGHTS.map((_, k) => {
      if (done) return bestAt && (k === bestAt[0] || k === bestAt[1]) ? 'done' : 'new';
      if (k === left || k === right) return 'cur';
      return (left !== null && k < left) || (right !== null && k > right) ? 'out' : 'new';
    }),
    left,
    right,
    water,
    best: bestAt,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  left = 0;
  push(1, `left starts at the first wall, ${HEIGHTS[left]} high`, `left — на первой стенке, высота ${HEIGHTS[left]}`);
  right = HEIGHTS.length - 1;
  push(2, `right starts at the last wall, ${HEIGHTS[right]} high`, `right — на последней стенке, высота ${HEIGHTS[right]}`);
  best = 0;
  push(3, 'No container yet: best = 0', 'Контейнера пока нет: best = 0');
  while (left < right) {
    push(4, `${left} < ${right}: there is room for water between the walls`, `${left} < ${right}: между стенками есть место для воды`);
    const a = HEIGHTS[left] ?? 0;
    const b = HEIGHTS[right] ?? 0;
    const width = right - left;
    low = Math.min(a, b);
    water = 'level';
    push(5, `The lower of ${a} and ${b} is ${low}: the water rises only that high`, `Нижняя из ${a} и ${b} — ${low}: выше вода не поднимется`);
    size = width * low;
    water = 'area';
    push(6, `Width ${width} × ${low} = ${size}`, `Ширина ${width} × ${low} = ${size}`);
    if (size > best) {
      best = size;
      bestAt = [left, right];
      push(7, `${size} is the most so far: best = ${size}`, `${size} — больше всех до сих пор: best = ${size}`);
    } else push(7, `${size} is not more than ${best}: best stays`, `${size} не больше ${best}: best не меняется`);
    if (a < b) {
      push(8, `The left wall ${a} is lower than the right one, ${b}`, `Левая стенка ${a} ниже правой, ${b}`);
      left++;
      water = null;
      push(
        9,
        `With ${a} on the left every other container is narrower and no higher: left moves on to ${left}`,
        `С ${a} слева любой другой контейнер уже и не выше: left идёт дальше, на ${left}`,
      );
    } else {
      push(8, `The right wall ${b} is not higher than the left one, ${a}`, `Правая стенка ${b} не выше левой, ${a}`);
      right--;
      water = null;
      push(
        11,
        `With ${b} on the right every other container is narrower and no higher: right moves on to ${right}`,
        `С ${b} справа любой другой контейнер уже и не выше: right идёт дальше, на ${right}`,
      );
    }
  }
  push(4, `${left} < ${right} is false: the walls met`, `${left} < ${right} неверно: стенки встретились`);
  done = true;
  push(12, `Every container worth checking is checked: return ${best}`, `Все нужные контейнеры проверены: возвращаем ${best}`);
  return f;
}

// The drawing: bars on a floor line, each with its height above and its index below; the water between left and
// right goes over the bars half-transparent, with its area worked out above the drawing; the best container so far is dashed.
const TOP = 36;
const FLOOR = 136;
const BAR = 30;
const GAP = 12;
const UNIT = Math.floor((FLOOR - TOP) / Math.max(...HEIGHTS));

function render(v: View): string {
  const n = HEIGHTS.length;
  const total = n * BAR + (n - 1) * GAP;
  const x0 = (W - total) / 2;
  const X = (i: number): number => x0 + i * (BAR + GAP);
  const mid = (i: number): number => X(i) + BAR / 2;
  const top = (i: number): number => FLOOR - (HEIGHTS[i] ?? 0) * UNIT;
  let s = '';
  HEIGHTS.forEach((h, i) => {
    s += `<g class="st-${v.states[i] ?? 'new'}"><rect x="${X(i)}" y="${top(i)}" width="${BAR}" height="${h * UNIT}" rx="3"/></g>`;
  });
  // Between the two walls, as high as the lower one.
  const box = (cls: string, i: number, j: number): string => {
    const y = Math.max(top(i), top(j));
    return `<rect class="${cls}" x="${X(i) + BAR}" y="${y}" width="${X(j) - X(i) - BAR}" height="${FLOOR - y}"/>`;
  };
  if (v.best) s += box('pt-best', v.best[0], v.best[1]);
  if (v.water && v.left !== null && v.right !== null) {
    s += box('pt-water', v.left, v.right);
    const low = Math.min(HEIGHTS[v.left] ?? 0, HEIGHTS[v.right] ?? 0);
    if (v.water === 'area')
      s += text((X(v.left) + BAR + X(v.right)) / 2, 14, `${v.right - v.left} × ${low} = ${area(v.left, v.right)}`, 'th sm');
  }
  // Labels last, so the water never dims them.
  HEIGHTS.forEach((h, i) => {
    s += text(mid(i), top(i) - 9, h, 'th sm');
    s += text(mid(i), FLOOR + 12, i, 'ts');
  });
  s += `<line class="ed-new" x1="${x0 - 6}" y1="${FLOOR}" x2="${x0 + total + 6}" y2="${FLOOR}"/>`;
  const at = new Map<number, string[]>();
  for (const [i, name] of [
    [v.left, 'left'],
    [v.right, 'right'],
  ] as const)
    if (i !== null) at.set(i, [...(at.get(i) ?? []), name]);
  for (const [i, names] of at) s += pointer(mid(i), FLOOR + 22, names.join(', '));
  return svg(FLOOR + 52, s, `[${HEIGHTS.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'container-with-most-water',
  pattern: 'two-pointers',
  titleRu: 'Контейнер с наибольшим количеством воды',
  hook: T('Start with the two end walls and always move the lower one inwards: one pass, O(n) time.', 'Начинаем с крайних стен и всегда двигаем внутрь более низкую — один проход, O(n).'),
  retold: T(
    `You get the heights of walls that stand in a row, one step apart. Pick two of them so that the most water fits between them: the distance between the walls times the lower one. Our example: heights [${HEIGHTS.join(', ')}] — the answer is 30, the walls 6 and 7.`,
    `Даны высоты стенок, которые стоят в ряд на расстоянии шага друг от друга. Нужно выбрать две так, чтобы между ними поместилось больше всего воды: расстояние между стенками на высоту нижней из них. Наш пример: высоты [${HEIGHTS.join(', ')}] — ответ 30, стенки 6 и 7.`,
  ),
  example: T(
    `heights [${HEIGHTS.join(', ')}]. Blue is the water between the two walls, the dashed frame is the best container so far.`,
    `высоты [${HEIGHTS.join(', ')}]. Синее — вода между двумя стенками, пунктир — лучший контейнер на этот момент.`,
  ),
  why: {
    en: [
      'Start with the widest container: the two end walls. Every later one is narrower, so it can only win by being higher.',
      'Water rises only to the lower wall. Moving the higher wall is pointless: the width drops and the height cannot grow past the lower wall. So the lower wall moves.',
      'Each move drops a wall together with every container it could still make, and none of them beats the one just measured. So the best container is never skipped.',
    ],
    ru: [
      'Начинаем с самого широкого контейнера: две крайние стенки. Каждый следующий уже, поэтому выиграть он может только высотой.',
      'Вода поднимается только до нижней стенки. Двигать высокую бессмысленно: ширина падает, а высота не вырастет выше нижней стенки. Поэтому двигаем нижнюю.',
      'Каждый сдвиг отбрасывает стенку вместе со всеми контейнерами, которые она ещё могла дать, и ни один из них не больше только что измеренного. Значит, лучший контейнер не пропустим.',
    ],
  },
  complexity: T(
    'Time O(n): each step moves one wall inwards, so there are at most n − 1 steps. Memory O(1): two pointers and the best area.',
    'Время O(n): каждый шаг сдвигает одну стенку внутрь, поэтому шагов не больше n − 1. Память O(1): два указателя и лучшая площадь.',
  ),
  code: [
    'function maxArea(height):',
    '    left = 0',
    '    right = len(height) - 1',
    '    best = 0',
    '    while left < right:',
    '        low = min(height[left], height[right])',
    '        area = (right - left) * low',
    '        best = max(best, area)',
    '        if height[left] < height[right]:',
    '            left = left + 1',
    '        else:',
    '            right = right - 1',
    '    return best',
  ],
  legend: [
    ['cur', T('the two walls', 'две стенки')],
    ['out', T('ruled out', 'отброшены')],
    ['done', T('the best pair', 'лучшая пара')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'best')?.[1]);
    let want = 0;
    for (let i = 0; i < HEIGHTS.length; i++) for (let j = i + 1; j < HEIGHTS.length; j++) want = Math.max(want, area(i, j));
    return last.line === 12 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
