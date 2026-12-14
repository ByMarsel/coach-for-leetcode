// 84. Largest Rectangle in Histogram, on our own example: the stack keeps bars whose heights rise towards the top.
// A lower bar pops the taller ones, and each popped bar is measured at once: it stretches right up to i − 1 and left
// back to just after the bar now under it. The 3 is popped by the 1 and reaches back over the 5 and 6 popped before:
// 3 × 4 = 12. One step past the end, with height 0, pops whatever is left.
import { T, W, cell, pointer, show, svg, text } from '../core.ts';
import type { CellState, ContentLang, Frame, Walkthrough } from '../core.ts';

const HEIGHTS = [2, 5, 6, 3, 4, 1];
const N = HEIGHTS.length;
const hOf = (k: number): number => HEIGHTS[k] ?? 0;
const span = (from: number, to: number): string => (from === to ? `${from}` : `${from}–${to}`);
const barsEn = (from: number, to: number): string => `${from === to ? 'bar' : 'bars'} ${span(from, to)}`;
const barsRu = (from: number, to: number): string => `${from === to ? 'столбик' : 'столбики'} ${span(from, to)}`;

type Rect = { left: number; right: number; height: number };
type View = {
  bars: CellState[];
  i: number | null;
  stack: [number, CellState][];
  // The popped bar's rectangle while it is measured, with its area worked out above the drawing.
  measured: (Rect & { area: number }) | null;
  best: Rect | null;
};
type Mark = '' | 'top' | 'pop' | 'measure' | 'push';

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let best: number | null = null;
  let stack: number[] | null = null;
  let i: number | null = null;
  let h: number | null = null;
  let bar: number | null = null;
  let left: number | null = null;
  let area: number | null = null;
  let bestRect: Rect | null = null;
  const popped = new Set<number>();
  const vars = (): [string, string][] => [
    ['best', show(best)],
    ['stack', show(stack)],
    ['i', show(i)],
    ['h', show(h)],
    ['bar', show(bar)],
    ['left', show(left)],
    ['area', show(area)],
  ];
  const push = (line: number, en: string, ru: string, mark: Mark = ''): void => {
    const end = line === 11;
    const all = stack ?? [];
    const top = all.at(-1) ?? null;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        bars: HEIGHTS.map((_, k): CellState => {
          if (end) return 'done';
          if (k === bar && (mark === 'pop' || mark === 'measure')) return 'alt';
          if (mark === 'top' && k === top) return 'alt';
          if (k === i) return 'cur';
          if (popped.has(k)) return 'done';
          if (all.includes(k)) return 'fr';
          return 'new';
        }),
        i: end ? null : i,
        stack: all.map((k): [number, CellState] => [k, k !== top ? 'fr' : mark === 'top' ? 'alt' : mark === 'push' ? 'cur' : 'fr']),
        measured: mark === 'measure' && bar !== null && left !== null && i !== null && area !== null ? { left, right: i - 1, height: hOf(bar), area } : null,
        best: bestRect,
      },
    });
  };

  best = 0;
  push(1, 'No rectangle yet: best = 0', 'Прямоугольников пока нет: best = 0');
  stack = [];
  push(2, 'An empty stack of bar indices', 'Пустой стек индексов столбиков');
  for (i = 0; i <= N; i++) {
    push(3, i < N ? `i = ${i}` : `i = ${N}: one step past the last bar`, i < N ? `i = ${i}` : `i = ${N}: шаг за последним столбиком`);
    h = i < N ? hOf(i) : 0;
    push(
      4,
      i < N ? `h = heights[${i}] = ${h}` : 'h = 0: lower than every bar, so it pops all that are left',
      i < N ? `h = heights[${i}] = ${h}` : 'h = 0: ниже любого столбика, поэтому снимет всех, кто остался',
    );
    for (;;) {
      const top = stack.at(-1);
      if (top === undefined) {
        push(5, 'The stack is empty: nothing to pop', 'Стек пуст: снимать нечего');
        break;
      }
      const th = hOf(top);
      if (h >= th) {
        push(
          5,
          `${h} ${h > th ? '>' : '='} ${th}: not lower than bar ${top}, the stack keeps rising`,
          `${h} ${h > th ? '>' : '='} ${th}: не ниже столбика ${top}, стек дальше растёт`,
          'top',
        );
        break;
      }
      push(5, `${h} < ${th}: bar ${top} cannot reach past i, measure it now`, `${h} < ${th}: столбик ${top} не пройдёт дальше i — меряем его сейчас`, 'top');
      stack.pop();
      bar = top;
      popped.add(bar);
      push(6, `Pop bar ${bar}, height ${th}`, `Снимаем столбик ${bar}, высота ${th}`, 'pop');
      const under = stack.at(-1);
      left = under === undefined ? 0 : under + 1;
      const over = left < bar ? `, back over ${barsEn(left, bar - 1)}, taller and popped before` : '';
      const overRu = left < bar ? `, назад через ${barsRu(left, bar - 1)} — они выше и уже сняты` : '';
      push(
        7,
        under === undefined
          ? `The stack is empty: no lower bar on the left, left = 0${over}`
          : `left = ${under} + 1 = ${left}: bar ${under} (${hOf(under)}) is lower${over}`,
        under === undefined
          ? `Стек пуст: левее нет столбика ниже, left = 0${overRu}`
          : `left = ${under} + 1 = ${left}: столбик ${under} (${hOf(under)}) ниже${overRu}`,
        'pop',
      );
      const width = i - left;
      area = th * width;
      push(
        8,
        `area = ${th} × (${i} − ${left}) = ${th} × ${width} = ${area}: ${barsEn(left, i - 1)}`,
        `area = ${th} × (${i} − ${left}) = ${th} × ${width} = ${area}: ${barsRu(left, i - 1)}`,
        'measure',
      );
      if (area > best) {
        const was = best;
        best = area;
        bestRect = { left, right: i - 1, height: th };
        push(9, `best = max(${was}, ${area}) = ${best}: a new best`, `best = max(${was}, ${area}) = ${best}: новый рекорд`, 'measure');
      } else push(9, `best = max(${best}, ${area}) = ${best}: no better`, `best = max(${best}, ${area}) = ${best}: не лучше`, 'measure');
    }
    stack.push(i);
    push(
      10,
      i < N ? `Push bar ${i}: it waits for a lower bar on its right` : `Push ${N}: no bar is left to measure, the loop is over`,
      i < N ? `Кладём столбик ${i}: он ждёт столбика ниже справа` : `Кладём ${N}: мерить больше нечего, цикл кончился`,
      'push',
    );
  }
  // The loop has ended on its last value, the step past the end.
  i = N;
  const r = bestRect;
  push(
    11,
    r ? `Return ${best}: height ${r.height} over ${barsEn(r.left, r.right)}` : `Return ${best}`,
    r ? `Возвращаем ${best}: высота ${r.height} над ${r.left === r.right ? 'столбиком' : 'столбиками'} ${span(r.left, r.right)}` : `Возвращаем ${best}`,
  );
  return f;
}

// The drawing: bars on a floor line, each with its height above and its index below, and an empty slot past the
// last bar for the step with height 0. The rectangle being measured goes over the bars half-transparent; the best one
// so far is dashed. The stack of indices is a row under the floor.
const FLOOR = 132;
const UNIT = 16;
const BAR = 30;
const GAP = 10;

function render(v: View, lang: ContentLang): string {
  const ru = lang === 'ru';
  const total = (N + 1) * BAR + N * GAP;
  const x0 = (W - total) / 2;
  const X = (k: number): number => x0 + k * (BAR + GAP);
  const mid = (k: number): number => X(k) + BAR / 2;
  const box = (cls: string, r: Rect): string => {
    const y = FLOOR - r.height * UNIT;
    return `<rect class="${cls}" x="${X(r.left)}" y="${y}" width="${X(r.right) + BAR - X(r.left)}" height="${r.height * UNIT}"/>`;
  };
  let s = '';
  HEIGHTS.forEach((hh, k) => {
    s += `<g class="st-${v.bars[k] ?? 'new'}"><rect x="${X(k)}" y="${FLOOR - hh * UNIT}" width="${BAR}" height="${hh * UNIT}" rx="3"/></g>`;
  });
  if (v.best) s += box('pt-best', v.best);
  if (v.measured) {
    const m = v.measured;
    s += box('pt-water', m);
    s += text((X(m.left) + X(m.right) + BAR) / 2, 12, `${m.height} × ${m.right - m.left + 1} = ${m.area}`, 'th sm');
  }
  // Labels last, so the rectangle never dims them.
  HEIGHTS.forEach((hh, k) => {
    s += text(mid(k), FLOOR - hh * UNIT - 9, hh, 'th sm');
    s += text(mid(k), FLOOR + 12, k, 'ts');
  });
  if (v.i === N) s += text(mid(N), FLOOR - 9, 0, 'ts');
  s += `<line class="ed-new" x1="${x0 - 6}" y1="${FLOOR}" x2="${x0 + total + 6}" y2="${FLOOR}"/>`;
  if (v.i !== null) s += pointer(mid(v.i), FLOOR + 22, 'i');
  const sy = 200;
  s += text(8, sy + 14, 'stack', 'th', 'start');
  if (!v.stack.length) s += text(84, sy + 14, '—', 'ts', 'start');
  v.stack.forEach(([k, st], d) => {
    const x = 84 + d * 39;
    s += text(x + 17, sy - 8, k, 'ts');
    s += cell(x, sy, 34, 28, st, hOf(k));
  });
  if (v.stack.length) s += text(84 + v.stack.length * 39 + 2, sy + 14, ru ? '← верх' : '← top', 'ts', 'start');
  return svg(236, s, `[${HEIGHTS.join(', ')}]`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'largest-rectangle-in-histogram',
  pattern: 'monotonic-stack',
  titleRu: 'Наибольший прямоугольник в гистограмме',
  hook: T('A stack of rising bars: a lower bar pops the taller ones, each measured at full width: O(n).', 'Стек растущих столбцов: более низкий снимает высокие, и каждый меряем на всю ширину — O(n).'),
  label: T('Increasing stack', 'Возрастающий стек'),
  retold: T(
    `You get the heights of bars standing side by side, each one unit wide. Find the area of the largest rectangle that fits inside them. Our example: [${HEIGHTS.join(', ')}] gives 12, height 3 over the bars at indices 1 to 4.`,
    `Даны высоты столбиков, стоящих вплотную, ширина каждого 1. Найдите площадь самого большого прямоугольника, который помещается внутри них. Наш пример: [${HEIGHTS.join(', ')}] даёт 12 — высота 3 над столбиками с индексами 1–4.`,
  ),
  example: T(
    `[${HEIGHTS.join(', ')}]. The stack keeps indices of bars whose heights rise towards the top; a bar is measured when a lower one pops it. The dashed rectangle is the best so far.`,
    `[${HEIGHTS.join(', ')}]. В стеке индексы столбиков, высоты к верху растут; столбик меряют, когда его снимает более низкий. Пунктир — лучший прямоугольник на сейчас.`,
  ),
  why: {
    en: [
      'The largest rectangle is as high as the lowest bar under it, and it can stretch from that bar to the first lower bar on each side. So it is enough to measure every bar once, at that full width.',
      'A bar is popped by the first lower bar on its right, at i. The bar under it on the stack is the first lower one on its left: the bars in between were taller and already popped. So it spans left to i − 1.',
      'The extra step with height 0 is lower than every bar, so no bar stays unmeasured at the end.',
    ],
    ru: [
      'Самый большой прямоугольник высотой с самый низкий столбик под ним и может тянуться от этого столбика до первого более низкого с каждой стороны. Поэтому достаточно измерить каждый столбик один раз на всю эту ширину.',
      'Столбик снимает первый более низкий справа, на i. Под ним в стеке — первый более низкий слева: те, что между, были выше и уже сняты. Поэтому он тянется от left до i − 1.',
      'Лишний шаг с высотой 0 ниже любого столбика, поэтому в конце ни один не останется неизмеренным.',
    ],
  },
  complexity: T(
    'Time O(n): each bar is pushed once and popped once, and each pop is measured in O(1). Memory O(n) for the stack.',
    'Время O(n): каждый столбик кладётся один раз и снимается один раз, а каждое снятие меряется за O(1). Память O(n) на стек.',
  ),
  code: [
    'function largestRectangleArea(heights):',
    '    best = 0',
    '    stack = empty stack  // indices, rising heights',
    '    for i from 0 to len(heights):  // one past the end',
    '        h = heights[i] if i < len(heights) else 0',
    '        while stack not empty and h < heights[top]:',
    '            bar = pop from stack',
    '            left = top + 1 if stack not empty else 0',
    '            area = heights[bar] * (i - left)',
    '            best = max(best, area)',
    '        push i onto stack',
    '    return best',
  ],
  legend: [
    ['new', T('not reached', 'ещё не дошли')],
    ['cur', T('bar i', 'столбик i')],
    ['fr', T('on the stack', 'в стеке')],
    ['alt', T('bar being checked or measured', 'проверяемый или измеряемый столбик')],
    ['done', T('measured', 'измерен')],
  ],
  frames,
  render,
  check(fs) {
    let want = 0;
    for (let a = 0; a < N; a++) for (let b = a; b < N; b++) want = Math.max(want, Math.min(...HEIGHTS.slice(a, b + 1)) * (b - a + 1));
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'best')?.[1]);
    return last?.line === 11 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
