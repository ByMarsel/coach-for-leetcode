// 42. Trapping Rain Water, on our own example: two pointers walk in from both ends, each side keeps its highest bar,
// and the side whose highest bar is lower settles the water over its bar.
import { T, W, pointer, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const HEIGHTS = [3, 0, 1, 4, 0, 2, 1, 3];

type View = {
  states: CellState[];
  left: number | null;
  right: number | null;
  leftMax: number;
  rightMax: number;
  // The water over each bar once it is counted; null until then.
  water: (number | null)[];
  // The bar whose water was counted on this step, to label it with what was added.
  poured: number | null;
};

// The water over bar i: up to the lower of the highest bar on its left and the highest on its right, both counting i.
const over = (i: number): number =>
  Math.min(Math.max(...HEIGHTS.slice(0, i + 1)), Math.max(...HEIGHTS.slice(i))) - (HEIGHTS[i] ?? 0);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left: number | null = null;
  let right: number | null = null;
  let leftMax: number | null = null;
  let rightMax: number | null = null;
  let total: number | null = null;
  const water: (number | null)[] = HEIGHTS.map(() => null);
  let poured: number | null = null;
  const vars = (): [string, string][] => [
    ['left', show(left)],
    ['right', show(right)],
    ['leftMax', show(leftMax)],
    ['rightMax', show(rightMax)],
    ['water', show(total)],
  ];
  const view = (): View => ({
    states: HEIGHTS.map((_, k) => {
      if (water[k] !== null) return 'done';
      return k === left || k === right ? 'cur' : 'new';
    }),
    left,
    right,
    leftMax: leftMax ?? 0,
    rightMax: rightMax ?? 0,
    water: [...water],
    poured,
  });
  const push = (line: number, en: string, ru: string) => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
    poured = null;
  };
  const h = (i: number): number => HEIGHTS[i] ?? 0;

  left = 0;
  push(1, `left starts at the first bar, ${h(left)} high`, `left — на первом столбике, высота ${h(left)}`);
  right = HEIGHTS.length - 1;
  push(2, `right starts at the last bar, ${h(right)} high`, `right — на последнем столбике, высота ${h(right)}`);
  leftMax = 0;
  rightMax = 0;
  push(3, 'No bars seen yet from either end: both maxes are 0', 'С обоих концов ещё ничего не видели: оба максимума 0');
  total = 0;
  push(4, 'No water counted yet', 'Воды пока не насчитали');
  while (left <= right) {
    push(
      5,
      left === right ? `${left} ≤ ${right}: one bar is left, the one both pointers are on` : `${left} ≤ ${right}: bars ${left} to ${right} still wait for their water`,
      left === right ? `${left} ≤ ${right}: остался один столбик, на нём оба указателя` : `${left} ≤ ${right}: столбики с ${left} по ${right} ещё ждут своей воды`,
    );
    const a = h(left);
    const b = h(right);
    const lm = leftMax;
    leftMax = Math.max(leftMax, a);
    if (leftMax > lm) push(6, `Bar ${left} is ${a} high, above ${lm}: leftMax = ${leftMax}`, `Столбик ${left} высотой ${a}, выше ${lm}: leftMax = ${leftMax}`);
    else push(6, `Bar ${left} is ${a} high, not above ${lm}: leftMax stays ${leftMax}`, `Столбик ${left} высотой ${a}, не выше ${lm}: leftMax остаётся ${leftMax}`);
    const rm = rightMax;
    rightMax = Math.max(rightMax, b);
    if (rightMax > rm) push(7, `Bar ${right} is ${b} high, above ${rm}: rightMax = ${rightMax}`, `Столбик ${right} высотой ${b}, выше ${rm}: rightMax = ${rightMax}`);
    else push(7, `Bar ${right} is ${b} high, not above ${rm}: rightMax stays ${rightMax}`, `Столбик ${right} высотой ${b}, не выше ${rm}: rightMax остаётся ${rightMax}`);
    if (leftMax <= rightMax) {
      push(
        8,
        `leftMax ${leftMax} ≤ rightMax ${rightMax}: on the right there is a wall at least ${leftMax} high, so over bar ${left} the water rises to leftMax`,
        `leftMax ${leftMax} ≤ rightMax ${rightMax}: справа есть стенка не ниже ${leftMax}, значит, над столбиком ${left} вода встанет до leftMax`,
      );
      const add = leftMax - a;
      water[left] = add;
      total += add;
      poured = left;
      if (add > 0)
        push(9, `Over bar ${left}: ${leftMax} − ${a} = ${add}, so water = ${total}`, `Над столбиком ${left}: ${leftMax} − ${a} = ${add}, всего water = ${total}`);
      else
        push(9, `Bar ${left} is leftMax itself: ${leftMax} − ${a} = 0, no water over it`, `Столбик ${left} сам и есть leftMax: ${leftMax} − ${a} = 0, воды над ним нет`);
      left++;
      push(10, `Bar ${left - 1} is settled: left moves on to ${left}`, `Столбик ${left - 1} посчитан: left идёт дальше, на ${left}`);
    } else {
      push(
        8,
        `leftMax ${leftMax} > rightMax ${rightMax}: on the left there is a wall higher than ${rightMax}, so over bar ${right} the water rises to rightMax`,
        `leftMax ${leftMax} > rightMax ${rightMax}: слева есть стенка выше ${rightMax}, значит, над столбиком ${right} вода встанет до rightMax`,
      );
      const add = rightMax - b;
      water[right] = add;
      total += add;
      poured = right;
      if (add > 0)
        push(12, `Over bar ${right}: ${rightMax} − ${b} = ${add}, so water = ${total}`, `Над столбиком ${right}: ${rightMax} − ${b} = ${add}, всего water = ${total}`);
      else
        push(12, `Bar ${right} is rightMax itself: ${rightMax} − ${b} = 0, no water over it`, `Столбик ${right} сам и есть rightMax: ${rightMax} − ${b} = 0, воды над ним нет`);
      right--;
      push(13, `Bar ${right + 1} is settled: right moves on to ${right}`, `Столбик ${right + 1} посчитан: right идёт дальше, на ${right}`);
    }
  }
  push(5, `${left} ≤ ${right} is false: the pointers crossed, every bar has its water`, `${left} ≤ ${right} неверно: указатели разошлись, вода над каждым столбиком посчитана`);
  push(14, `All the water between the bars: return ${total}`, `Вся вода между столбиками: возвращаем ${total}`);
  return f;
}

// The drawing: bars side by side on a floor line, each with its height inside and its index below. Counted water sits on
// top of its bar, as wide as the bar's slot, so neighbouring water joins into one pool. The dashed lines are leftMax over
// the bars from the left end to left, and rightMax over the bars from right to the right end.
const TOP = 36;
const FLOOR = 136;
const BAR = 36;
const GAP = 4;
const UNIT = Math.floor((FLOOR - TOP) / Math.max(...HEIGHTS));

function render(v: View): string {
  const n = HEIGHTS.length;
  const total = n * BAR + (n - 1) * GAP;
  const x0 = (W - total) / 2;
  const X = (i: number): number => x0 + i * (BAR + GAP);
  const mid = (i: number): number => X(i) + BAR / 2;
  const y = (level: number): number => FLOOR - level * UNIT;
  let s = '';
  v.water.forEach((w, i) => {
    if (!w) return;
    const h = HEIGHTS[i] ?? 0;
    // The slot runs half a gap past the bar on each side; the end slots stop at the bar's outer edge.
    const from = i === 0 ? X(i) : X(i) - GAP / 2;
    const to = i === n - 1 ? X(i) + BAR : X(i) + BAR + GAP / 2;
    s += `<rect class="pt-water" x="${from}" y="${y(h + w)}" width="${to - from}" height="${w * UNIT}"/>`;
  });
  HEIGHTS.forEach((h, i) => {
    const st = v.states[i] ?? 'new';
    if (h > 0) s += `<g class="st-${st}"><rect x="${X(i)}" y="${y(h)}" width="${BAR}" height="${h * UNIT}" rx="3"/>${text(mid(i), y(h / 2), h)}</g>`;
    // A bar of height 0 has nothing to draw: its pointer and index show where it is.
    else s += text(mid(i), FLOOR - 9, 0, 'ts');
  });
  const live = v.left !== null && v.right !== null && v.left <= v.right;
  if (live && v.left !== null && v.leftMax > 0)
    s += `<line class="pt-level" x1="${X(0)}" y1="${y(v.leftMax)}" x2="${X(v.left) + BAR}" y2="${y(v.leftMax)}"/>`;
  if (live && v.right !== null && v.rightMax > 0)
    s += `<line class="pt-level" x1="${X(v.right)}" y1="${y(v.rightMax)}" x2="${X(n - 1) + BAR}" y2="${y(v.rightMax)}"/>`;
  if (v.poured !== null) {
    const w = v.water[v.poured] ?? 0;
    s += text(mid(v.poured), y((HEIGHTS[v.poured] ?? 0) + w) - 9, `+${w}`, 'th sm');
  }
  HEIGHTS.forEach((_, i) => {
    s += text(mid(i), FLOOR + 12, i, 'ts');
  });
  s += `<line class="ed-new" x1="${x0 - 6}" y1="${FLOOR}" x2="${x0 + total + 6}" y2="${FLOOR}"/>`;
  const at = new Map<number, string[]>();
  for (const [i, name] of [
    [v.left, 'left'],
    [v.right, 'right'],
  ] as const)
    if (i !== null && i >= 0 && i < n) at.set(i, [...(at.get(i) ?? []), name]);
  for (const [i, names] of at) s += pointer(mid(i), FLOOR + 22, names.join(', '));
  return svg(FLOOR + 52, s, `[${HEIGHTS.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'trapping-rain-water',
  pattern: 'two-pointers',
  titleRu: 'Сбор дождевой воды',
  hook: T('Two pointers move in from the ends; the side with the lower max adds max − height of water: O(n).', 'Два указателя идут с концов; сторона с меньшим максимумом добавляет max − height воды — O(n).'),
  retold: T(
    `You get the heights of bars that stand side by side, each one unit wide. Rain falls on them: how much water stays between the bars? Our example: heights [${HEIGHTS.join(', ')}] — 11 units of water.`,
    `Даны высоты столбиков шириной 1, которые стоят вплотную друг к другу. Прошёл дождь: сколько воды осталось между столбиками? Наш пример: высоты [${HEIGHTS.join(', ')}] — 11 единиц воды.`,
  ),
  example: T(
    `heights [${HEIGHTS.join(', ')}]. Blue is the water counted so far; the dashed lines are leftMax and rightMax, the highest bar seen from each end.`,
    `высоты [${HEIGHTS.join(', ')}]. Синее — уже посчитанная вода; пунктир — leftMax и rightMax, самый высокий столбик, пройденный с каждого конца.`,
  ),
  why: {
    en: [
      'Water over a bar rises to the lower of two walls: the highest bar on its left and the highest bar on its right. Any higher and it spills over the lower one.',
      'If leftMax ≤ rightMax, the right side already has a wall at least leftMax high, and the real highest bar on the right can only be higher. So the water over left is leftMax minus its height, whatever stands between the pointers. The right side works the same way, mirrored.',
      'That is why the side with the lower max moves: the water over its bar is already known for sure, and each step settles one bar for good.',
    ],
    ru: [
      'Вода над столбиком поднимается до меньшей из двух стенок: самого высокого столбика слева от него и самого высокого справа. Выше — перельётся через меньшую.',
      'Если leftMax ≤ rightMax, справа уже есть стенка не ниже leftMax, а настоящий максимум справа может быть только выше. Значит, над left вода — ровно leftMax минус его высота, что бы ни стояло между указателями. Справа — так же, зеркально.',
      'Поэтому двигаем сторону с меньшим максимумом: воду над её столбиком мы уже знаем точно, и каждый шаг закрывает один столбик навсегда.',
    ],
  },
  complexity: T(
    'Time O(n): each step settles one bar and moves one pointer, so there are n steps. Memory O(1): two pointers, two maxes and the sum, with no arrays of maxes for every bar.',
    'Время O(n): каждый шаг закрывает один столбик и сдвигает один указатель, всего n шагов. Память O(1): два указателя, два максимума и сумма, без массивов максимумов для каждого столбика.',
  ),
  code: [
    'function trap(height):',
    '    left = 0',
    '    right = len(height) - 1',
    '    leftMax = 0; rightMax = 0',
    '    water = 0',
    '    while left <= right:',
    '        leftMax = max(leftMax, height[left])',
    '        rightMax = max(rightMax, height[right])',
    '        if leftMax <= rightMax:',
    '            water = water + leftMax - height[left]',
    '            left = left + 1',
    '        else:',
    '            water = water + rightMax - height[right]',
    '            right = right - 1',
    '    return water',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('under a pointer', 'под указателем')],
    ['done', T('water over it counted', 'вода над ним посчитана')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = Number(last.vars.find(([k]) => k === 'water')?.[1]);
    const want = HEIGHTS.reduce((sum, _, i) => sum + over(i), 0);
    return last.line === 14 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
