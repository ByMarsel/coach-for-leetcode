import { T, svg, text, cell, edge, array, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';
import grid from './dp-grid.ts';
import kadane from './dp-kadane.ts';
import states from './dp-states.ts';
import twoStrings from './dp-two-strings.ts';

type Arrow = [number, EdgeKind];
type View = { best: (number | null)[]; house: CellState[]; cell: CellState[]; cur: number | null; arrows: Arrow[] };
type Look = { cur?: number | null; houses?: Record<number, CellState>; cells?: Record<number, CellState>; arrows?: Arrow[] };

const MONEY = [3, 7, 3, 2, 6, 8, 6, 1] as const;
const N = MONEY.length;
const ROW = { y: 26, w: 32, gap: 5, h: 32, x0: 63 };
const BEST_Y = 70;
const ARROW_Y = 104;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let best: (number | null)[] | null = null;
  let i: number | null = null;
  let skip: number | null = null;
  let take: number | null = null;
  const won: ('take' | 'skip')[] = [];
  const fmt = (a: readonly (number | null)[] | null): string => (a ? `[${a.map((v) => (v === null ? '–' : v)).join(', ')}]` : show(null));
  const vars = (): [string, string][] => [['best', fmt(best)], ['i', show(i)], ['skip', show(skip)], ['take', show(take)]];
  const scene = ({ cur = null, houses = {}, cells = {}, arrows = [] }: Look = {}): View => ({
    best: best ? [...best] : MONEY.map(() => null),
    house: MONEY.map((_, k) => houses[k] ?? 'new'),
    cell: MONEY.map((_, k) => (k === cur ? 'cur' : cells[k] ?? (best && best[k] !== null ? 'fr' : 'new'))),
    cur,
    arrows,
  });
  const push = (line: number, en: string, ru: string, look?: Look) => f.push({ line, vars: vars(), cap: T(en, ru), view: scene(look) });

  best = MONEY.map(() => null);
  push(1, 'An empty table, one cell per house', 'Пустая таблица, по ячейке на дом');
  best[0] = MONEY[0];
  push(2, `Only house 0: best[0] = ${best[0]}`, `Только дом 0: best[0] = ${best[0]}`, { cur: 0, houses: { 0: 'alt' } });
  best[1] = Math.max(MONEY[0], MONEY[1]);
  const richer = MONEY[1] > MONEY[0] ? 1 : 0;
  const formula1 = `best[1] = max(${MONEY[0]}, ${MONEY[1]}) = ${best[1]}`;
  push(3, `Houses 0–1: ${formula1}`, `Дома 0–1: ${formula1}`, { cur: 1, houses: { [richer]: 'alt', [1 - richer]: 'out' } });
  for (let k = 2; k < N; k++) {
    i = k;
    push(4, `best[${i}]: the most from houses 0–${i}`, `best[${i}]: максимум из домов 0–${i}`, { cur: i, houses: { [i]: 'cur' } });
    skip = best[i - 1] ?? 0;
    const skipLook: Look = { cur: i, houses: { [i]: 'out' }, cells: { [i - 1]: 'alt' } };
    push(5, `Skip house ${i}: skip = best[${i - 1}] = ${skip}`, `Пропускаем дом ${i}: skip = best[${i - 1}] = ${skip}`, {
      ...skipLook,
      arrows: [[i - 1, 'alt']],
    });
    take = (best[i - 2] ?? 0) + (MONEY[i] ?? 0);
    const takeLook: Look = { cur: i, houses: { [i]: 'alt', [i - 1]: 'out' }, cells: { [i - 2]: 'alt' } };
    const sum = `best[${i - 2}] + ${MONEY[i]} = ${take}`;
    push(6, `Rob house ${i}: take = ${sum}`, `Грабим дом ${i}: take = ${sum}`, { ...takeLook, arrows: [[i - 2, 'alt']] });
    best[i] = Math.max(skip, take);
    won[i] = take > skip ? 'take' : 'skip';
    const formula = `best[${i}] = max(${skip}, ${take}) = ${best[i]}`;
    push(7, formula, formula, {
      ...(won[i] === 'take' ? takeLook : skipLook),
      arrows: [[i - 1, won[i] === 'skip' ? 'alt' : 'out'], [i - 2, won[i] === 'take' ? 'alt' : 'out']],
    });
  }
  // The pseudocode returns only the amount; the robbed houses are traced back for the picture.
  const robbed: number[] = [];
  for (let k = N - 1; k >= 0; ) {
    if (k === 0 || (k === 1 ? richer === 1 : won[k] === 'take')) {
      robbed.unshift(k);
      k -= 2;
    } else k -= 1;
  }
  const answer = `best[${N - 1}] = ${best[N - 1]}`;
  push(8, `Answer: ${answer}, houses ${robbed.join(', ')}`, `Ответ: ${answer}, дома ${robbed.join(', ')}`, {
    houses: Object.fromEntries(robbed.map((k): [number, CellState] => [k, 'done'])),
    cells: { [N - 1]: 'done' },
  });
  return f;
}

const pattern: Pattern<View> = {
  id: 'dp',
  group: 'choices',
  order: 2,
  name: T('Dynamic programming (DP)', 'Динамическое программирование (DP)'),
  short: T('Best value or number of ways', 'Максимум, минимум или число способов'),
  label: T('1D array', 'Одномерный массив'),
  variants: [grid, kadane, twoStrings, states],
  example: T(
    `a robber walks down a street; the houses hold ${show(MONEY)} in money. Robbing two neighbouring houses sets off the alarm. What is the most the robber can take? Answer: 19, from houses 1, 4 and 6.`,
    `грабитель идёт вдоль улицы, в домах лежит ${show(MONEY)} денег. Если ограбить два соседних дома, сработает сигнализация. Сколько он может унести самое большее? Ответ: 19 — дома 1, 4 и 6.`,
  ),
  recognise: T(
    'the most, the least or the number of ways, where each choice limits the next ones and the same smaller question comes up again and again.',
    'максимум, минимум или число способов, где каждый выбор ограничивает следующие, а один и тот же меньший вопрос возникает снова и снова.',
  ),
  idea: T(
    'Break the problem into small subproblems and keep each answer in a table. Brute force solves the same subproblems again and again; this way each one is solved once.',
    'Разбиваем задачу на маленькие подзадачи и запоминаем каждый ответ в таблице. Перебор решает одни и те же подзадачи снова и снова, а так каждая решается один раз.',
  ),
  how: {
    en: [
      'Say what one cell means: best[i] is the answer for the first i + 1 items.',
      'Write how a cell follows from earlier cells by looking at the last choice.',
      'Fill the base cases, then the cells in an order where everything a cell reads is ready.',
      'Take the answer from the last cell. To save memory, keep only the cells you still read.',
    ],
    ru: [
      'Сформулируй, что значит одна ячейка: best[i] — ответ для первых i + 1 элементов.',
      'Запиши, как ячейка получается из прежних, глядя на последний выбор.',
      'Заполни базовые случаи, потом ячейки в таком порядке, чтобы всё, что ячейка читает, уже было готово.',
      'Возьми ответ из последней ячейки. Чтобы сэкономить память, храни только те ячейки, которые ещё читаешь.',
    ],
  },
  code: [
    'function rob(money):',
    '    best = new array of size len(money)',
    '    best[0] = money[0]',
    '    best[1] = max(money[0], money[1])',
    '    for i from 2 to len(money) - 1:',
    '        skip = best[i - 1]',
    '        take = best[i - 2] + money[i]',
    '        best[i] = max(skip, take)',
    '    return best[len(money) - 1]',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('filled', 'заполнено')],
    ['alt', T('read from', 'берём отсюда')],
    ['out', T('not robbed', 'не грабим')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const top = array({ ...ROW, values: MONEY, states: view.house });
    const bot = array({ ...ROW, y: BEST_Y, values: view.best.map((v) => (v === null ? '' : v)), states: view.cell, index: false });
    let s = text(8, ROW.y + ROW.h / 2, lang === 'ru' ? 'дома' : 'houses', 'th', 'start');
    s += text(8, BEST_Y + ROW.h / 2, 'best', 'th', 'start') + top.svg + bot.svg;
    const mid = (k: number): number => bot.X(k) + bot.w / 2;
    const { cur } = view;
    if (cur !== null)
      for (const [k, kind] of view.arrows) {
        const near = k === cur - 1;
        s += edge(mid(k), ARROW_Y, mid(cur) + (near ? -5 : 5), ARROW_Y, kind, { arrow: true, curve: near ? 20 : 34 });
      }
    return svg(128, s);
  },
  uses: [
    {
      name: T('Line breaks in TeX', 'Переносы строк в TeX'),
      text: T(
        'TeX chooses where to break lines for the whole paragraph at once: for each possible break it remembers the best way to get there.',
        'TeX выбирает, где разорвать строки, сразу для всего абзаца: для каждого возможного места разрыва он запоминает лучший способ до него дойти.',
      ),
    },
    {
      name: T('Comparing DNA', 'Сравнение ДНК'),
      text: T(
        'The Needleman–Wunsch and Smith–Waterman algorithms line up two DNA sequences with a table where each cell is the best answer for the starts of the two sequences. EMBOSS has them as needle and water.',
        'Алгоритмы Нидлмана — Вунша и Смита — Ватермана выравнивают две последовательности ДНК по таблице, где каждая клетка — лучший ответ для начал двух последовательностей. В пакете EMBOSS это программы needle и water.',
      ),
    },
    {
      name: T('Mobile networks and Wi-Fi', 'Мобильная связь и Wi-Fi'),
      text: T(
        'The Viterbi algorithm decodes a noisy signal: for each step it keeps the best path to every state instead of trying every sequence.',
        'Алгоритм Витерби расшифровывает сигнал с помехами: на каждом шаге он хранит лучший путь до каждого состояния, а не перебирает все цепочки.',
      ),
    },
  ],
  thumb() {
    // A table filled in order: solved cells are dark, the current one (blue) is built from the cells above and to the left (orange).
    const st = (r: number, c: number): CellState =>
      r === 1 && c === 2 ? 'cur' : (r === 0 && c === 2) || (r === 1 && c === 1) ? 'alt' : r === 0 || (r === 1 && c < 2) ? 'done' : 'new';
    let s = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += cell(1 + c * 12, 2 + r * 10, 10, 8, st(r, c));
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    let brute = 0;
    for (let mask = 0; mask < 2 ** N; mask++) {
      if (mask & (mask >> 1)) continue;
      brute = Math.max(brute, MONEY.reduce((a, v, j) => a + ((mask >> j) & 1 ? v : 0), 0));
    }
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'best')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no best in the last step' };
    const table: number[] = JSON.parse(shown);
    const got = table.at(-1);
    const robbed = last.view.house.flatMap((st, j) => (st === 'done' ? [j] : []));
    const sum = robbed.reduce((a, j) => a + (MONEY[j] ?? 0), 0);
    const apart = robbed.every((j, k) => {
      const prev = robbed[k - 1];
      return prev === undefined || j - prev > 1;
    });
    if (got !== brute) return { ok: false, msg: `best ${got}, brute force ${brute}` };
    if (sum !== brute || !apart) return { ok: false, msg: `drawn houses ${robbed.join()} give ${sum}` };
    return { ok: true };
  },
};

export default pattern;
