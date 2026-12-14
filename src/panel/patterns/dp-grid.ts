import { W, T, svg, text, cell, edge, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

type View = { dp: (number | null)[][]; cur: [number, number] | null; above: boolean; beside: boolean; answer: boolean };
type Look = { cur?: boolean; above?: boolean; beside?: boolean; answer?: boolean };

const M = 3;
const N = 3;
const CW = 56;
const CH = 34;
const GAP = 16;
const GX = (W - (N * CW + (N - 1) * GAP)) / 2;
const GY = 26;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CH + GAP);
const at = (r: number, c: number): string => `(${r}, ${c})`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const pathsEn = (n: number): string => `${n} ${n === 1 ? 'path' : 'paths'}`;
const pathsRu = (n: number): string => `${n} ${ruPlural(n, 'путь', 'пути', 'путей')}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let dp: (number | null)[][] | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let up: number | null = null;
  let left: number | null = null;
  const fmt = (t: (number | null)[][] | null): string =>
    t ? `[${t.map((line) => `[${line.map((v) => (v === null ? '–' : v)).join(', ')}]`).join(', ')}]` : show(null);
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({
      line,
      vars: [['dp', fmt(dp)], ['r', show(r)], ['c', show(c)], ['up', show(up)], ['left', show(left)]],
      cap: T(en, ru),
      view: {
        dp: (dp ?? []).map((line) => [...line]),
        cur: look.cur && r !== null && c !== null ? [r, c] : look.answer ? [M - 1, N - 1] : null,
        above: look.above ?? false,
        beside: look.beside ?? false,
        answer: look.answer ?? false,
      },
    });
  };

  dp = Array.from({ length: M }, () => Array.from({ length: N }, (): number | null => null));
  push(1, `An empty table: ${M} rows, ${N} columns`, `Пустая таблица: ${M} ${ruPlural(M, 'строка', 'строки', 'строк')}, ${N} ${ruPlural(N, 'столбец', 'столбца', 'столбцов')}`);
  for (let i = 0; i < M; i++) {
    r = i;
    push(
      2,
      i === 0 ? 'Row 0: the top edge of the grid' : `Row ${i}: row ${i - 1} above it is complete`,
      i === 0 ? 'Строка 0: верхний край сетки' : `Строка ${i}: строка ${i - 1} над ней уже готова`,
    );
    for (let j = 0; j < N; j++) {
      c = j;
      push(3, `Cell ${at(i, j)}`, `Клетка ${at(i, j)}`, { cur: true });
      const line = dp[i];
      if (!line) continue;
      if (i === 0 || j === 0) {
        push(
          4,
          i === 0 && j === 0
            ? 'r == 0 and c == 0: the start cell itself'
            : i === 0
              ? 'r == 0: the top row, reached only by moving right'
              : 'c == 0: the left column, reached only by moving down',
          i === 0 && j === 0
            ? 'r == 0 и c == 0: это сама стартовая клетка'
            : i === 0
              ? 'r == 0: верхняя строка, сюда попадают только шагами вправо'
              : 'c == 0: левый столбец, сюда попадают только шагами вниз',
          { cur: true },
        );
        line[j] = 1;
        push(5, `One way to get here: dp[${i}][${j}] = 1`, `Сюда ведёт один путь: dp[${i}][${j}] = 1`, { cur: true });
        continue;
      }
      push(4, `r = ${i}, c = ${j}: neither is 0, the cell is inside`, `r = ${i}, c = ${j}: ни одно не 0, клетка внутри`, { cur: true });
      push(
        6,
        `The last move into ${at(i, j)} comes from above ${at(i - 1, j)} or from the left ${at(i, j - 1)}`,
        `В ${at(i, j)} последним шагом приходят сверху из ${at(i - 1, j)} или слева из ${at(i, j - 1)}`,
        { cur: true, above: true, beside: true },
      );
      const fromUp = dp[i - 1]?.[j] ?? 0;
      up = fromUp;
      push(
        7,
        `Paths ending with a move down: up = dp[${i - 1}][${j}] = ${fromUp}`,
        `Пути, где последний шаг вниз: up = dp[${i - 1}][${j}] = ${fromUp}`,
        { cur: true, above: true },
      );
      const fromLeft = line[j - 1] ?? 0;
      left = fromLeft;
      push(
        8,
        `Paths ending with a move right: left = dp[${i}][${j - 1}] = ${fromLeft}`,
        `Пути, где последний шаг вправо: left = dp[${i}][${j - 1}] = ${fromLeft}`,
        { cur: true, beside: true },
      );
      const paths = fromUp + fromLeft;
      line[j] = paths;
      const sum = `dp[${i}][${j}] = ${fromUp} + ${fromLeft} = ${paths}`;
      push(9, `${sum}: ${pathsEn(paths)} reach ${at(i, j)}`, `${sum}: в ${at(i, j)} ведут ${pathsRu(paths)}`, { cur: true, above: true, beside: true });
    }
  }
  const answer = dp[M - 1]?.[N - 1] ?? 0;
  push(10, `Answer: dp[${M - 1}][${N - 1}] = ${answer}, so ${pathsEn(answer)} in total`, `Ответ: dp[${M - 1}][${N - 1}] = ${answer}, всего ${pathsRu(answer)}`, {
    answer: true,
  });
  return f;
}

const variant: Variant<View> = {
  id: 'grid',
  label: T('2D table', 'Двумерная таблица'),
  example: T(
    `a robot stands in the top-left corner of a ${M} × ${N} grid and moves only right or down. How many different paths lead it to the bottom-right corner? Answer: 6.`,
    `робот стоит в левом верхнем углу сетки ${M} × ${N} и ходит только вправо или вниз. Сколькими разными путями он может дойти до правого нижнего угла? Ответ: 6.`,
  ),
  idea: T(
    'The same, but the table is two-dimensional: a cell depends on neighbouring cells filled earlier, such as the ones above and to the left. It fits paths on a grid.',
    'То же, но таблица двумерная: клетка зависит от соседних клеток, посчитанных раньше, например сверху и слева. Подходит для путей по сетке.',
  ),
  how: {
    en: [
      'Say what one cell means: dp[r][c] is the answer for the part of the grid that ends at (r, c).',
      'Find the base cases: the first row and the first column, where only one move leads in.',
      'Write the transition from the last move: here dp[r][c] = dp[r - 1][c] + dp[r][c - 1].',
      'Fill the table in an order where every cell a cell reads is ready: row by row, left to right.',
      'Take the answer from the last cell. A cell reads only its own row and the row above, so one row updated in place is enough.',
    ],
    ru: [
      'Сформулируй, что значит одна клетка: dp[r][c] — ответ для части сетки, которая кончается в (r, c).',
      'Найди базовые случаи: первая строка и первый столбец, куда ведёт только один ход.',
      'Запиши переход по последнему ходу: здесь dp[r][c] = dp[r - 1][c] + dp[r][c - 1].',
      'Заполняй таблицу в таком порядке, чтобы всё, что клетка читает, было готово: по строкам слева направо.',
      'Возьми ответ из последней клетки. Клетка читает только свою строку и строку над ней, так что хватит одной строки, обновляемой на месте.',
    ],
  },
  code: [
    'function uniquePaths(m, n):',
    '    dp = table of m rows and n columns',
    '    for r from 0 to m - 1:',
    '        for c from 0 to n - 1:',
    '            if r == 0 or c == 0:',
    '                dp[r][c] = 1',
    '            else:',
    '                up = dp[r - 1][c]',
    '                left = dp[r][c - 1]',
    '                dp[r][c] = up + left',
    '    return dp[m - 1][n - 1]',
  ],
  legend: [
    ['new', T('empty', 'пусто')],
    ['fr', T('filled', 'заполнено')],
    ['cur', T('this step', 'этот шаг')],
    ['alt', T('read from', 'берём отсюда')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view) {
    const { cur } = view;
    const isCur = (r: number, c: number): boolean => cur !== null && cur[0] === r && cur[1] === c;
    const isRead = (r: number, c: number): boolean =>
      cur !== null && ((view.above && r === cur[0] - 1 && c === cur[1]) || (view.beside && r === cur[0] && c === cur[1] - 1));
    let s = '';
    for (let c = 0; c < N; c++) s += text(X(c) + CW / 2, GY - 12, c, 'ts');
    for (let r = 0; r < M; r++) s += text(GX - 12, Y(r) + CH / 2, r, 'ts');
    for (let r = 0; r < M; r++)
      for (let c = 0; c < N; c++) {
        const v = view.dp[r]?.[c] ?? null;
        const state: CellState = isCur(r, c) ? (view.answer ? 'done' : 'cur') : isRead(r, c) ? 'alt' : v === null ? 'new' : 'fr';
        s += cell(X(c), Y(r), CW, CH, state, v);
      }
    if (cur !== null) {
      const [r, c] = cur;
      if (view.above) s += edge(X(c) + CW / 2, Y(r) - GAP + 2, X(c) + CW / 2, Y(r) - 1, 'alt', { arrow: true });
      if (view.beside) s += edge(X(c) - GAP + 2, Y(r) + CH / 2, X(c) - 1, Y(r) + CH / 2, 'alt', { arrow: true });
    }
    return svg(Y(M) - GAP + 10, s);
  },
  check(fs) {
    const walk = (r: number, c: number): number => {
      if (r === M - 1 && c === N - 1) return 1;
      return (r + 1 < M ? walk(r + 1, c) : 0) + (c + 1 < N ? walk(r, c + 1) : 0);
    };
    const brute = walk(0, 0);
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dp')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no dp in the last step' };
    const table: number[][] = JSON.parse(shown);
    const got = table.at(-1)?.at(-1);
    const drawn = last.view.dp.at(-1)?.at(-1);
    if (got !== brute) return { ok: false, msg: `dp ${got}, brute force ${brute}` };
    if (drawn !== brute || !last.view.answer) return { ok: false, msg: `drawn answer ${drawn}, brute force ${brute}` };
    return { ok: true };
  },
};

export default variant;
