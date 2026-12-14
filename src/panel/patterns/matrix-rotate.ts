import { T, svg, text, cell, edge, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const START = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
];
const N = START.length;
const CW = 40;
const CH = 30;
const GAP = 8;
const GX = 28;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);
const SIDE = N * CW + (N - 1) * GAP;

type Phase = 'transpose' | 'mirror' | 'done';
type View = { m: number[][]; phase: Phase; swapped: string[]; pair: [number, number][]; mirrored: number };

const at = (r: number, c: number): string => `(${r}, ${c})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const m = START.map((r) => [...r]);
  let n: number | null = null;
  let i: number | null = null;
  let j: number | null = null;
  let phase: Phase = 'transpose';
  const swapped: string[] = [];
  let pair: [number, number][] = [];
  let mirrored = 0;
  const get = (r: number, c: number): number => m[r]?.[c] ?? 0;
  const swap = (a: [number, number], b: [number, number]): void => {
    const ra = m[a[0]];
    const rb = m[b[0]];
    if (!ra || !rb) return;
    [ra[a[1]], rb[b[1]]] = [rb[b[1]] ?? 0, ra[a[1]] ?? 0];
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [['n', show(n)], ['i', show(i)], ['j', show(j)]],
      cap: T(en, ru),
      view: { m: m.map((r) => [...r]), phase, swapped: [...swapped], pair: pair.map(([r, c]) => [r, c]), mirrored },
    });
  };

  n = N;
  push(1, `n = ${n}: cell (r, c) must end up at (c, ${n - 1} - r)`, `n = ${n}: клетка (r, c) должна попасть в (c, ${n - 1} - r)`);
  for (i = 0; i < N; i++) {
    j = null;
    pair = [];
    push(
      2,
      i === 0 ? 'Step 1, transpose: row i swaps with column i' : `Row ${i}: rows above are already swapped`,
      i === 0 ? 'Шаг 1, транспонирование: строка i меняется со столбцом i' : `Строка ${i}: строки выше уже обменяны`,
    );
    if (i + 1 >= N)
      push(
        3,
        `j would start at ${i + 1}: row ${i} has nothing right of the diagonal`,
        `j начался бы с ${i + 1}: в строке ${i} правее диагонали ничего нет`,
      );
    for (j = i + 1; j < N; j++) {
      pair = [[i, j], [j, i]];
      push(
        3,
        `${at(i, j)} and ${at(j, i)} mirror each other across the diagonal`,
        `${at(i, j)} и ${at(j, i)} — зеркальные клетки относительно диагонали`,
      );
      swap([i, j], [j, i]);
      swapped.push(`${i},${j}`, `${j},${i}`);
      push(4, `Swap them: ${get(i, j)} goes to ${at(i, j)}, ${get(j, i)} to ${at(j, i)}`, `Меняем: ${get(i, j)} встаёт в ${at(i, j)}, ${get(j, i)} — в ${at(j, i)}`);
    }
  }
  phase = 'mirror';
  pair = [];
  for (i = 0; i < N; i++) {
    j = null;
    pair = [];
    push(
      5,
      i === 0 ? 'Step 2: the rows are the old columns, now reverse each row' : `Row ${i}: reverse it the same way`,
      i === 0 ? 'Шаг 2: строки — это бывшие столбцы, теперь разворачиваем каждую строку' : `Строка ${i}: разворачиваем так же`,
    );
    for (j = 0; j < Math.floor(N / 2); j++) {
      pair = [[i, j], [i, N - 1 - j]];
      push(
        6,
        `j = ${j}: column ${j} pairs with column ${N - 1} - ${j} = ${N - 1 - j}`,
        `j = ${j}: столбец ${j} в паре со столбцом ${N - 1} - ${j} = ${N - 1 - j}`,
      );
      swap([i, j], [i, N - 1 - j]);
      push(
        7,
        `Swap ${get(i, N - 1 - j)} and ${get(i, j)}: now ${get(i, j)} is at ${at(i, j)}`,
        `Меняем ${get(i, N - 1 - j)} и ${get(i, j)}: теперь ${get(i, j)} стоит в ${at(i, j)}`,
      );
    }
    mirrored = i + 1;
  }
  phase = 'done';
  pair = [];
  i = N;
  j = null;
  push(5, 'Every row is reversed: the matrix has turned 90° clockwise', 'Все строки развёрнуты: матрица повернулась на 90° по часовой стрелке');
  return f;
}

const variant: Variant<View> = {
  id: 'rotate',
  label: T('Rotate', 'Поворот'),
  example: T(
    `rotate the ${N} × ${N} matrix [${START.map((r) => show(r)).join(', ')}] by 90° clockwise, like a picture, in place, without a second matrix. Answer: the first row becomes [13, 9, 5, 1].`,
    `повернуть матрицу ${N} × ${N} [${START.map((r) => show(r)).join(', ')}] на 90° по часовой стрелке, как картинку, на месте, без второй матрицы. Ответ: первая строка станет [13, 9, 5, 1].`,
  ),
  idea: T(
    'The same, but the grid is rotated in place. A rotation splits into two mirror flips, and each flip is just swapping cells in pairs, so no second grid is needed.',
    'То же, но таблицу поворачиваем на месте. Поворот раскладывается на два отражения, а каждое отражение — это обмен клеток парами, поэтому вторая таблица не нужна.',
  ),
  how: {
    en: [
      'Write where a cell goes as a formula, then find flips that build it: transpose, reverse rows, reverse columns.',
      'Swap pairs so that every pair is visited once: in a transpose, only cells right of the diagonal.',
      'To mark rows and columns in place (set matrix zeroes), use the first row and first column as the markers, and remember separately whether they had a zero themselves.',
      'When every cell needs the old values of its neighbours (Game of Life), keep old and new state in the same cell: 2 = was alive, now dead; 3 = was dead, now alive. Decode it in a second pass.',
    ],
    ru: [
      'Запиши формулой, куда идёт клетка, и найди отражения, из которых она складывается: транспонирование, разворот строк, разворот столбцов.',
      'Меняй пары так, чтобы каждую пройти один раз: при транспонировании — только клетки правее диагонали.',
      'Чтобы пометить строки и столбцы на месте (обнуление матрицы), храни пометки в первой строке и первом столбце, а то, был ли ноль в них самих, запомни отдельно.',
      'Если каждой клетке нужны старые значения соседей («Жизнь»), храни старое и новое состояние в одной клетке: 2 — была живой, стала мёртвой; 3 — была мёртвой, стала живой. Расшифруй вторым проходом.',
    ],
  },
  code: [
    'function rotate(m):',
    '    n = len(m)',
    '    for i from 0 to n - 1:  // transpose',
    '        for j from i + 1 to n - 1:',
    '            swap m[i][j], m[j][i]',
    '    for i from 0 to n - 1:  // reverse rows',
    '        for j from 0 to n / 2 - 1:',
    '            swap m[i][j], m[i][n - 1 - j]',
  ],
  legend: [
    ['new', T('not moved yet', 'ещё не двигали')],
    ['alt', T('on the diagonal: stays put', 'на диагонали: остаётся')],
    ['cur', T('being swapped', 'меняем местами')],
    ['fr', T('transposed', 'транспонировано')],
    ['done', T('in its final place', 'на своём месте')],
  ],
  frames,
  render(view, lang) {
    const isPair = (r: number, c: number): boolean => view.pair.some(([a, b]) => a === r && b === c);
    const state = (r: number, c: number): CellState => {
      if (view.phase === 'done') return 'done';
      if (isPair(r, c)) return 'cur';
      if (view.phase === 'mirror') return r < view.mirrored ? 'done' : 'fr';
      if (r === c) return 'alt';
      return view.swapped.includes(`${r},${c}`) ? 'fr' : 'new';
    };
    let s = '';
    // The mirror axis, drawn under the cells so it shows only in the gaps.
    const cx = (k: number): number => X(k) + CW / 2;
    const cy = (k: number): number => Y(k) + CH / 2;
    if (view.phase === 'transpose') s += edge(cx(-0.45), cy(-0.45), cx(N - 0.55), cy(N - 0.55), 'out');
    if (view.phase === 'mirror') s += edge(GX + SIDE / 2, GY - 4, GX + SIDE / 2, Y(N - 1) + CH + 4, 'out');
    for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
    for (let r = 0; r < N; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += cell(X(c), Y(r), CW, CH, state(r, c), view.m[r]?.[c]);
    const steps: [Phase, string][] = [
      ['transpose', lang === 'ru' ? '1. транспонируем' : '1. transpose'],
      ['mirror', lang === 'ru' ? '2. разворот строк' : '2. reverse rows'],
    ];
    const tx = GX + SIDE + 16;
    steps.forEach(([p, label], k) => (s += text(tx, Y(1) + k * 22, label, view.phase === p ? 'th' : 'ts', 'start')));
    if (view.phase === 'done') s += text(tx, Y(2) + 40, lang === 'ru' ? 'готово: 90° ↻' : 'done: 90° ↻', 'th', 'start');
    return svg(Y(N - 1) + CH + 8, s);
  },
  check(fs) {
    const want = START.map((_, r) => START.map((__, c) => START[N - 1 - c]?.[r]));
    const got = fs.at(-1)?.view.m;
    return JSON.stringify(got) === JSON.stringify(want) ? { ok: true } : { ok: false, msg: `got ${JSON.stringify(got)}, brute force ${JSON.stringify(want)}` };
  },
};

export default variant;
