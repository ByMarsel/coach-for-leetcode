// 198. House Robber, on our own street of six houses. best[i] is the most money from the first i houses, so best[0] = 0
// stands for an empty street and each cell sits under the last house it covers. The run shows house 4 worth 4 being
// skipped: robbing it would cost the 7 next door.
import { T, array, edge, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const HOUSES = [6, 2, 1, 7, 4, 3] as const;
const N = HOUSES.length;
const list = (a: readonly number[]): string => `[${a.join(', ')}]`;

// Brute force: every set of houses with no two neighbours.
const BRUTE = (() => {
  let most = 0;
  for (let mask = 0; mask < 2 ** N; mask++) {
    if (mask & (mask >> 1)) continue;
    most = Math.max(most, HOUSES.reduce((a, v, j) => a + ((mask >> j) & 1 ? v : 0), 0));
  }
  return most;
})();

type Arrow = [number, EdgeKind];
// house: state of each house; cell: state of each best cell (n + 1 of them); cur: the best cell being filled.
type View = { best: (number | null)[]; house: CellState[]; cell: CellState[]; cur: number | null; arrows: Arrow[] };
type Look = { cur?: number | null; houses?: Record<number, CellState>; cells?: Record<number, CellState>; arrows?: Arrow[] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let best: (number | null)[] | null = null;
  let i: number | null = null;
  let skip: number | null = null;
  let take: number | null = null;
  const fmt = (a: readonly (number | null)[] | null): string => (a ? `[${a.map((v) => (v === null ? '–' : v)).join(', ')}]` : show(null));
  const scene = ({ cur = null, houses = {}, cells = {}, arrows = [] }: Look): View => ({
    best: best ? [...best] : Array.from({ length: N + 1 }, () => null),
    house: HOUSES.map((_, k) => houses[k] ?? 'new'),
    cell: Array.from({ length: N + 1 }, (_, k): CellState => (k === cur ? 'cur' : cells[k] ?? (best && best[k] !== null ? 'fr' : 'new'))),
    cur,
    arrows,
  });
  const push = (line: number, en: string, ru: string, look: Look = {}): void => {
    f.push({ line, vars: [['best', fmt(best)], ['i', show(i)], ['skip', show(skip)], ['take', show(take)]], cap: T(en, ru), view: scene(look) });
  };

  best = Array.from({ length: N + 1 }, (): number | null => null);
  push(1, `A table of ${N + 1} cells: best[i] is the most money from the first i houses`, `Таблица из ${N + 1} клеток: best[i] — больше всего денег из первых i домов`);
  best[0] = 0;
  push(2, 'best[0] = 0: no houses, no money', 'best[0] = 0: нет домов — нет денег', { cur: 0 });
  best[1] = HOUSES[0];
  push(3, `best[1] = ${HOUSES[0]}: with one house, rob it`, `best[1] = ${HOUSES[0]}: если дом один, грабим его`, { cur: 1, houses: { 0: 'alt' } });
  const won: ('skip' | 'take')[] = [];
  for (let k = 2; k <= N; k++) {
    i = k;
    const h = k - 1;
    const money = HOUSES[h] ?? 0;
    push(4, `best[${k}]: the first ${k} houses, the last one is house ${h} with ${money}`, `best[${k}]: первые ${k} домов, последний — дом ${h}, в нём ${money}`, {
      cur: k,
      houses: { [h]: 'cur' },
    });
    skip = best[k - 1] ?? 0;
    const skipLook: Look = { cur: k, houses: { [h]: 'out' }, cells: { [k - 1]: 'alt' } };
    push(5, `Leave house ${h} alone: skip = best[${k - 1}] = ${skip}`, `Не трогаем дом ${h}: skip = best[${k - 1}] = ${skip}`, { ...skipLook, arrows: [[k - 1, 'alt']] });
    take = (best[k - 2] ?? 0) + money;
    const takeLook: Look = { cur: k, houses: { [h]: 'alt', ...(h > 0 ? { [h - 1]: 'out' } : {}) }, cells: { [k - 2]: 'alt' } };
    push(
      6,
      `Rob house ${h}, so not house ${h - 1}: take = best[${k - 2}] + ${money} = ${take}`,
      `Грабим дом ${h}, значит, не дом ${h - 1}: take = best[${k - 2}] + ${money} = ${take}`,
      { ...takeLook, arrows: [[k - 2, 'alt']] },
    );
    best[k] = Math.max(skip, take);
    won[k] = take > skip ? 'take' : 'skip';
    const formula = `best[${k}] = max(${skip}, ${take}) = ${best[k]}`;
    const neighbour = HOUSES[h - 1] ?? 0;
    push(
      7,
      won[k] === 'take'
        ? `${formula}: robbing house ${h} pays`
        : `${formula}: skip wins. Robbing house ${h} rules out house ${h - 1} with ${neighbour}, and ${take} < ${skip}`,
      won[k] === 'take'
        ? `${formula}: грабить дом ${h} выгодно`
        : `${formula}: выгоднее пропустить. Ограбив дом ${h}, теряем дом ${h - 1}, где ${neighbour}, и ${take} < ${skip}`,
      {
        ...(won[k] === 'take' ? takeLook : skipLook),
        arrows: [[k - 1, won[k] === 'skip' ? 'alt' : 'out'], [k - 2, won[k] === 'take' ? 'alt' : 'out']],
      },
    );
  }
  // The pseudocode returns only the amount; the robbed houses are traced back for the picture.
  const robbed: number[] = [];
  for (let k: number = N; k > 0; ) {
    if (k === 1 || won[k] === 'take') {
      robbed.unshift(k - 1);
      k -= 2;
    } else k -= 1;
  }
  i = null;
  const amounts = robbed.map((k) => HOUSES[k]).join(' + ');
  push(
    8,
    `Answer: best[${N}] = ${best[N]} = ${amounts}, houses ${robbed.join(', ')}`,
    `Ответ: best[${N}] = ${best[N]} = ${amounts}, дома ${robbed.join(', ')}`,
    { houses: Object.fromEntries(robbed.map((k): [number, CellState] => [k, 'done'])), cells: { [N]: 'done' } },
  );
  return f;
}

// The drawing, as on the card: houses on top, the table under them. best[i] sits under house i − 1, the last house
// it covers, so best[0] (no houses) stands alone on the left. Arrows under the table point to the cells read.
const CW = 32;
const GAP = 6;
const CH = 32;
const X0 = 58;
const HOUSE_Y = 26;
const BEST_Y = 76;
const ARROW_Y = BEST_Y + CH + 8;
const X = (k: number): number => X0 + k * (CW + GAP);

function render(view: View, lang: 'en' | 'ru'): string {
  const top = array({ values: HOUSES, states: view.house, y: HOUSE_Y, w: CW, gap: GAP, h: CH, x0: X(1) });
  const bot = array({ values: view.best.map((v) => (v === null ? '' : v)), states: view.cell, y: BEST_Y, w: CW, gap: GAP, h: CH, x0: X0, index: false });
  let s = text(8, HOUSE_Y + CH / 2, lang === 'ru' ? 'дома' : 'houses', 'th', 'start');
  s += text(8, BEST_Y + CH / 2, 'best', 'th', 'start') + top.svg + bot.svg;
  const mid = (k: number): number => X(k) + CW / 2;
  const { cur } = view;
  if (cur !== null)
    for (const [k, kind] of view.arrows) {
      const near = k === cur - 1;
      s += edge(mid(k), ARROW_Y, mid(cur) + (near ? -5 : 5), ARROW_Y, kind, { arrow: true, curve: near ? 16 : 30 });
    }
  return svg(ARROW_Y + 34, s, list(HOUSES));
}

const walkthrough: Walkthrough<View> = {
  slug: 'house-robber',
  pattern: 'dp',
  titleRu: 'Грабитель домов',
  hook: T('The best for i houses is the max of skipping house i and best(i - 2) plus its money: O(n).', 'Лучшее для i домов — максимум из пропуска дома i и лучшего для i - 2 плюс его деньги, O(n).'),
  retold: T(
    `Houses stand in a row, each with some money in it. Take as much as you can, but never from two houses side by side: that sets off the alarm. Our example: ${list(HOUSES)} — at most ${BRUTE}, from 6, 7 and 3.`,
    `Дома стоят в ряд, в каждом лежат деньги. Нужно унести как можно больше, но не из двух соседних домов: сработает сигнализация. Наш пример: ${list(HOUSES)} — не больше ${BRUTE}, из 6, 7 и 3.`,
  ),
  example: T(
    `${list(HOUSES)}. Watch house 4: it has money, and still it is better left alone.`,
    `${list(HOUSES)}. Смотрите на дом 4: в нём есть деньги, и всё же его выгоднее не трогать.`,
  ),
  why: {
    en: [
      'Look at the last house of the first i: either it is left alone, and the best is the one for the first i − 1, or it is robbed, and its neighbour is not, so the best of the first i − 2 plus its money. Nothing else is possible.',
      'Robbing a house is not always worth it: house 4 brings 4, but taking it rules out the 7 beside it, and 6 + 1 + 4 = 11 loses to 6 + 7 = 13 without it.',
      'Brute force tries every set of houses, about 2ⁿ of them. The table keeps one best per prefix, and each is built from two earlier cells.',
    ],
    ru: [
      'Посмотрим на последний дом из первых i: либо его не трогают, и лучшее — как для первых i − 1, либо его грабят, и тогда соседа нет, значит, лучшее для первых i − 2 плюс его деньги. Других вариантов нет.',
      'Грабить дом выгодно не всегда: дом 4 даёт 4, но тогда нельзя взять 7 рядом с ним, и 6 + 1 + 4 = 11 проигрывает 6 + 7 = 13 без него.',
      'Перебор пробует все наборы домов, их около 2ⁿ. Таблица хранит одно лучшее значение на префикс, и каждое строится из двух прежних клеток.',
    ],
  },
  complexity: T(
    'Time O(n): one cell per house, each from two earlier cells. Memory O(n) for the table; only the last two cells are ever read, so two variables bring it down to O(1).',
    'Время O(n): по клетке на дом, каждая из двух прежних. Память O(n) на таблицу; читаются только две последние клетки, так что двумя переменными можно довести до O(1).',
  ),
  code: [
    'function rob(houses):',
    '    best = new array of size len(houses) + 1',
    '    best[0] = 0  // no houses yet',
    '    best[1] = houses[0]',
    '    for i from 2 to len(houses):',
    '        skip = best[i - 1]  // leave house i - 1',
    '        take = best[i - 2] + houses[i - 1]',
    '        best[i] = max(skip, take)',
    '    return best[len(houses)]',
  ],
  legend: [
    ['cur', T('this step', 'этот шаг')],
    ['fr', T('filled', 'заполнено')],
    ['alt', T('read from, robbed', 'берём отсюда, грабим')],
    ['out', T('not robbed, not chosen', 'не грабим, не выбрано')],
    ['done', T('answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'best')?.[1];
    if (last === undefined || shown === undefined) return { ok: false, msg: 'no best in the last step' };
    const got = (JSON.parse(shown) as number[]).at(-1);
    if (got !== BRUTE) return { ok: false, msg: `best ${got}, brute force ${BRUTE}` };
    const robbed = last.view.house.flatMap((st, j) => (st === 'done' ? [j] : []));
    const sum = robbed.reduce((a, j) => a + (HOUSES[j] ?? 0), 0);
    const apart = robbed.every((j, k) => k === 0 || j - (robbed[k - 1] ?? -2) > 1);
    if (sum !== BRUTE || !apart) return { ok: false, msg: `drawn houses ${robbed.join()} give ${sum}` };
    return { ok: true };
  },
};

export default walkthrough;
