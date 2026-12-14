// 48. Rotate Image, on our own 4 × 4 matrix of letters: ring by ring, four cells at a time trade places in a cycle,
// with one spare variable for the value the first move overwrites. The card's own run gets there by two flips instead.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Text, Walkthrough } from '../core.ts';

const START = [
  ['A', 'B', 'C', 'D'],
  ['E', 'F', 'G', 'H'],
  ['I', 'J', 'K', 'L'],
  ['M', 'N', 'O', 'P'],
];
const N = START.length;
// Turned 90° clockwise: the new row r is the old column r read from the bottom up.
const WANT = START.map((_, r) => START.map((__, c) => START[N - 1 - c]?.[r] ?? ''));
const grid = (m: readonly string[][]): string => m.map((r) => r.join('')).join(' ');
const at = (r: number, c: number): string => `(${r}, ${c})`;

type Cell = [number, number];
type View = {
  m: string[][];
  // The four cells of the cycle running now, in the order top, right, bottom, left.
  cycle: Cell[];
  // The move at this step: read from one cell (or tmp), written to another (or tmp).
  from: Cell | 'tmp' | null;
  to: Cell | 'tmp' | null;
  // Cells whose cycle is over: they hold their final letter.
  placed: string[];
  tmp: string | null;
  layer: number | null;
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const m = START.map((r) => [...r]);
  let n: number | null = null;
  let layer: number | null = null;
  let last: number | null = null;
  let i: number | null = null;
  let tmp: string | null = null;
  let cycle: Cell[] = [];
  let from: View['from'] = null;
  let to: View['to'] = null;
  const placed: string[] = [];
  let finished = false;
  const get = (r: number, c: number): string => m[r]?.[c] ?? '';
  const put = (r: number, c: number, v: string): void => {
    const row = m[r];
    if (row) row[c] = v;
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['n', show(n)],
        ['layer', show(layer)],
        ['last', show(last)],
        ['i', show(i)],
        ['tmp', show(tmp)],
      ],
      cap: T(en, ru),
      view: { m: m.map((r) => [...r]), cycle: cycle.map(([r, c]) => [r, c]), from, to, placed: [...placed], tmp, layer, finished },
    });
  };
  // One move of the cycle: the value at `src` goes to `dst`.
  const move = (line: number, src: Cell, dst: Cell, en: string, ru: string, more?: Text): void => {
    const v = get(...src);
    put(...dst, v);
    from = src;
    to = dst;
    push(
      line,
      `${en}: ${v} from ${at(...src)} goes to ${at(...dst)}${more?.en ?? ''}`,
      `${ru}: ${v} из ${at(...src)} переходит в ${at(...dst)}${more?.ru ?? ''}`,
    );
  };

  n = N;
  push(
    1,
    `n = ${n}. Turning clockwise sends the cell (r, c) to (c, ${n - 1} - r): the top row becomes the right column`,
    `n = ${n}. Поворот по часовой стрелке отправляет клетку (r, c) в (c, ${n - 1} - r): верхняя строка становится правым столбцом`,
  );
  for (layer = 0; layer < Math.floor(N / 2); layer++) {
    i = null;
    cycle = [];
    from = null;
    to = null;
    push(
      2,
      layer === 0 ? 'Layer 0: the outer ring. A ring turns into itself, so each ring is turned on its own' : `Layer ${layer}: the ring inside`,
      layer === 0 ? 'Слой 0: внешнее кольцо. Кольцо поворачивается само в себя, поэтому каждое кольцо крутим отдельно' : `Слой ${layer}: кольцо внутри`,
    );
    last = N - 1 - layer;
    push(3, `last = ${last}: this ring spans rows and columns ${layer} to ${last}`, `last = ${last}: это кольцо занимает строки и столбцы с ${layer} по ${last}`);
    for (i = layer; i < last; i++) {
      const top: Cell = [layer, i];
      const right: Cell = [i, last];
      const bottom: Cell = [last, N - 1 - i];
      const left: Cell = [N - 1 - i, layer];
      cycle = [top, right, bottom, left];
      from = null;
      to = null;
      const four = cycle.map((x) => get(...x)).join(', ');
      push(
        4,
        i === layer && layer === 0
          ? `i = ${i}: ${four} sit in the four corners and move into one another, a quarter turn each. i stops at last - 1 = ${last - 1}: the corner ${at(layer, last)} moves now as the right cell, so it starts no cycle of its own`
          : i === layer
            ? `i = ${i}: the inner ring has only its corners, ${four}: one cycle`
            : `i = ${i}: the next four, ${four}, one step further along each side`,
        i === layer && layer === 0
          ? `i = ${i}: ${four} стоят в четырёх углах и переходят друг в друга, каждая на четверть оборота. i останавливается на last - 1 = ${last - 1}: угол ${at(layer, last)} двигается сейчас как правая клетка, поэтому свой цикл он не начинает`
          : i === layer
            ? `i = ${i}: у внутреннего кольца есть только углы, ${four}: один цикл`
            : `i = ${i}: следующие четыре, ${four}, на шаг дальше по каждой стороне`,
      );
      tmp = get(...top);
      from = top;
      to = 'tmp';
      push(
        5,
        `The top cell is written first, so its ${tmp} would be lost: keep it in tmp`,
        `Верхнюю клетку перезапишем первой, и её буква ${tmp} потеряется: сохраняем её в tmp`,
      );
      // The first cycle says what tmp is for: the overwritten value now lives only there.
      const first = i === layer && layer === 0;
      move(
        6,
        left,
        top,
        'Left to top',
        'Левая — в верхнюю',
        first ? T(`. Now ${tmp} is nowhere in the matrix: only tmp still holds it`, `. Теперь буквы ${tmp} нет нигде в матрице: она осталась только в tmp`) : undefined,
      );
      move(7, bottom, left, 'Bottom to left', 'Нижняя — в левую');
      move(8, right, bottom, 'Right to bottom', 'Правая — в нижнюю');
      put(...right, tmp);
      from = 'tmp';
      to = right;
      push(
        9,
        `${tmp} comes back from tmp to the right cell ${at(...right)}: all four have moved a quarter turn clockwise`,
        `${tmp} возвращается из tmp в правую клетку ${at(...right)}: все четыре сдвинулись на четверть оборота по часовой стрелке`,
      );
      for (const [r, c] of cycle) placed.push(`${r},${c}`);
    }
  }
  layer = null;
  last = null;
  i = null;
  cycle = [];
  from = null;
  to = null;
  finished = true;
  push(
    10,
    `Every ring is turned: the matrix is ${grid(m)}, the old left column, read from the bottom up, ${START.map((r) => r[0]).reverse().join('')}, is now the top row`,
    `Все кольца повёрнуты: матрица — ${grid(m)}, бывший левый столбец, прочитанный снизу вверх, ${START.map((r) => r[0]).reverse().join('')}, стал верхней строкой`,
  );
  return f;
}

// The drawing: the matrix with its row and column numbers, the cell read from and the cell written to, tmp on the right.
const CW = 40;
const CH = 30;
const GAP = 8;
const GX = 28;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);
const SIDE = N * CW + (N - 1) * GAP;
const TX = GX + SIDE + 36;

const same = (a: Cell | 'tmp' | null, r: number, c: number): boolean => Array.isArray(a) && a[0] === r && a[1] === c;

function render(view: View, lang: 'en' | 'ru'): string {
  const inCycle = (r: number, c: number): boolean => view.cycle.some(([a, b]) => a === r && b === c);
  const state = (r: number, c: number): CellState => {
    if (view.finished) return 'done';
    if (same(view.to, r, c)) return 'alt';
    if (same(view.from, r, c)) return 'cur';
    if (inCycle(r, c)) return 'fr';
    return view.placed.includes(`${r},${c}`) ? 'done' : 'new';
  };
  let s = '';
  for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
  for (let r = 0; r < N; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += cell(X(c), Y(r), CW, CH, state(r, c), view.m[r]?.[c]);
  if (view.layer !== null) s += text(TX, GY - 12, lang === 'ru' ? `слой ${view.layer}` : `layer ${view.layer}`, 'th', 'start');
  s += text(TX, Y(1) + CH / 2, 'tmp', 'th', 'start');
  const tmpState: CellState = view.to === 'tmp' ? 'alt' : view.from === 'tmp' ? 'cur' : view.tmp !== null && view.cycle.length ? 'fr' : 'new';
  s += cell(TX, Y(2), CW, CH, tmpState, view.tmp ?? '');
  if (view.finished) s += text(TX, Y(3) + CH / 2, '90° ↻', 'th', 'start');
  return svg(Y(N - 1) + CH + 8, s, grid(START));
}

const walkthrough: Walkthrough<View> = {
  slug: 'rotate-image',
  pattern: 'matrix',
  titleRu: 'Поворот изображения',
  hook: T('Ring by ring, four cells trade places in a cycle with one spare variable: O(n²), in place.', 'Кольцо за кольцом четыре клетки меняются по кругу с одной запасной переменной, O(n²).'),
  retold: T(
    `You get a square n × n matrix, a picture. Turn it 90° clockwise in place: change the matrix itself, without a second one. Our example: the letters ${grid(START)}, row by row. After the turn it reads ${grid(WANT)}: the left column, read from the bottom up, has become the top row.`,
    `Дана квадратная матрица n × n — картинка. Нужно повернуть её на 90° по часовой стрелке на месте: менять саму матрицу, без второй. Наш пример: буквы ${grid(START)}, по строкам. После поворота: ${grid(WANT)} — левый столбец, прочитанный снизу вверх, стал верхней строкой.`,
  ),
  example: T(
    `the letters A to P, ${N} × ${N}: two rings, three cycles of four on the outer one and one on the inner. Each step colours the cell a letter is read from and the cell it is written to.`,
    `буквы от A до P, ${N} × ${N}: два кольца, три цикла по четыре клетки на внешнем и один на внутреннем. На каждом шаге подсвечены клетка, откуда берём букву, и клетка, куда её пишем.`,
  ),
  why: {
    en: [
      'A quarter turn sends the cell (r, c) to (c, n - 1 - r). Applied four times it comes back, so the cells split into cycles of four: one on each side of the same ring, the same distance from a corner.',
      'In a cycle each cell takes the value of the one behind it, so only the first value written over has to be kept aside: tmp holds the top cell until the right cell takes it.',
      'i runs from layer to last - 1, not to last: the corner at the end of a side is the start of the next side, and it already moved in the first cycle. One more step would turn it back.',
    ],
    ru: [
      'Четверть оборота отправляет клетку (r, c) в (c, n - 1 - r). Четыре раза подряд — и клетка вернулась, поэтому клетки разбиваются на циклы по четыре: по одной на каждой стороне одного кольца, на одном расстоянии от угла.',
      'В цикле каждая клетка берёт значение предыдущей, поэтому отложить нужно только первое перезаписанное: tmp держит верхнюю клетку, пока её не заберёт правая.',
      'i идёт от layer до last - 1, а не до last: угол в конце стороны — это начало следующей стороны, и он уже сдвинулся в первом цикле. Ещё один шаг повернул бы его обратно.',
    ],
  },
  complexity: T(
    'Time O(n²): every cell is moved once. Memory O(1): one spare variable, tmp, no second matrix.',
    'Время O(n²): каждая клетка переставляется один раз. Память O(1): одна запасная переменная tmp, второй матрицы нет.',
  ),
  code: [
    'function rotate(m):',
    '    n = len(m)',
    '    for layer from 0 to n / 2 - 1:',
    '        last = n - 1 - layer',
    '        for i from layer to last - 1:',
    '            tmp = m[layer][i]  // top',
    '            m[layer][i] = m[n - 1 - i][layer]',
    '            m[n - 1 - i][layer] = m[last][n - 1 - i]',
    '            m[last][n - 1 - i] = m[i][last]',
    '            m[i][last] = tmp',
    '    return m',
  ],
  legend: [
    ['new', T('not moved yet', 'ещё не двигали')],
    ['fr', T('in this cycle of four', 'в этом цикле из четырёх')],
    ['cur', T('read from', 'откуда берём')],
    ['alt', T('just written', 'куда записали')],
    ['done', T('in its final place', 'на своём месте')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.m;
    return last?.line === 10 && JSON.stringify(got) === JSON.stringify(WANT)
      ? { ok: true }
      : { ok: false, msg: `got ${JSON.stringify(got)}, brute force ${JSON.stringify(WANT)}` };
  },
};

export default walkthrough;
