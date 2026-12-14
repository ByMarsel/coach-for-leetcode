// 417. Pacific Atlantic Water Flow without recursion (MAR-288), on the same 3 × 3 island as the recursive walkthrough.
// Each ocean climbs breadth-first: its whole coast goes into a queue at once, and the queue climbs from all of it in
// waves. The Pacific's queue climbs from (0, 1) to the peak 5; the Atlantic's from (1, 2) to 5 and from (2, 0) to (1, 0).
import { T, row as boxes, svg, text, edge } from '../../core.ts';
import type { AltRun, CellState, ContentLang, Frame } from '../../core.ts';
import { DIRS, at, drawGrid, key, short, todoRow } from '../grid-drawing.ts';

const H = [
  [1, 2, 3],
  [4, 5, 2],
  [3, 1, 1],
];
const ROWS = H.length;
const COLS = H[0]?.length ?? 0;
const height = (r: number, c: number): number => H[r]?.[c] ?? 0;
const inside = (r: number, c: number): boolean => r >= 0 && r < ROWS && c >= 0 && c < COLS;
type Ocean = 'pacific' | 'atlantic';
const OCEANS: Ocean[] = ['pacific', 'atlantic'];
const NAME: Record<Ocean, { en: string; ru: string; to: string; edgeEn: string; edgeRu: string }> = {
  pacific: { en: 'Pacific', ru: 'Тихого океана', to: 'Тихий океан', edgeEn: 'top and left edges', edgeRu: 'верхнем и левом краях' },
  atlantic: { en: 'Atlantic', ru: 'Атлантического океана', to: 'Атлантический океан', edgeEn: 'bottom and right edges', edgeRu: 'нижнем и правом краях' },
};
const cellsRu = (n: number): string => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'клетка' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'клетки' : 'клеток'}`;
const onEdge = (o: Ocean, r: number, c: number): boolean => (o === 'pacific' ? r === 0 || c === 0 : r === ROWS - 1 || c === COLS - 1);
const CELLS: [number, number][] = H.flatMap((line, r) => line.map((_, c): [number, number] => [r, c]));

// Brute force: from every cell, follow water downhill (to a neighbour no higher) and see which edges it can reach.
const ANSWER: string[] = CELLS.filter(([r, c]) => {
  const seen = new Set<string>([key(r, c)]);
  const todo: [number, number][] = [[r, c]];
  const hit = new Set<Ocean>();
  for (let i = 0; i < todo.length; i++) {
    const [a, b] = todo[i] as [number, number];
    for (const o of OCEANS) if (onEdge(o, a, b)) hit.add(o);
    for (const [dr, dc] of DIRS) {
      const x = a + dr;
      const y = b + dc;
      if (inside(x, y) && !seen.has(key(x, y)) && height(x, y) <= height(a, b)) {
        seen.add(key(x, y));
        todo.push([x, y]);
      }
    }
  }
  return hit.size === 2;
}).map(([r, c]) => key(r, c));

type Cell = [number, number];
type View = {
  reached: Record<Ocean, string[]>;
  ocean: Ocean | null;
  queue: Cell[];
  cur: Cell | null;
  // The neighbour the step looks at, and whether it is lower; the cells this step has just put in the queue.
  nb: Cell | null;
  lower: boolean;
  pushed: string[];
  both: string[] | null;
};

const list = (cells: readonly Cell[]): string => `[${cells.map(([a, b]) => at(a, b)).join(', ')}]`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const reached: Record<Ocean, Set<string>> = { pacific: new Set(), atlantic: new Set() };
  const queue: Cell[] = [];
  let ocean: Ocean | null = null;
  let cur: Cell | null = null;
  let nb: Cell | null = null;
  let lower = false;
  let pushed: string[] = [];
  let both: string[] | null = null;
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['heights', `${ROWS} × ${COLS}`],
        ['ocean', ocean ?? '–'],
        ['queue', ocean ? list(queue) : '–'],
        ['r', cur ? String(cur[0]) : '–'],
        ['c', cur ? String(cur[1]) : '–'],
        ['nr', nb ? String(nb[0]) : '–'],
        ['nc', nb ? String(nb[1]) : '–'],
      ],
      cap: T(en, ru),
      view: {
        reached: { pacific: [...reached.pacific], atlantic: [...reached.atlantic] },
        ocean,
        queue: queue.map((x) => [...x] as Cell),
        cur,
        nb,
        lower,
        pushed,
        both,
      },
    });
    pushed = [];
  };

  push(
    1,
    'pacific = empty set: the cells whose water reaches the Pacific. We fill it by climbing up from the coast, not by running down from every cell',
    'pacific = пустое множество: клетки, вода из которых доходит до Тихого океана. Заполним его, поднимаясь от берега, а не спускаясь из каждой клетки',
  );
  push(2, 'atlantic = empty set: the same for the Atlantic, on the bottom and right', 'atlantic = пустое множество: то же для Атлантического, снизу и справа');
  for (const o of OCEANS) {
    ocean = o;
    cur = null;
    nb = null;
    const n = NAME[o];
    push(3, `Now the ${n.en}: ocean = ${o}`, `Теперь ${n.to}: ocean = ${o}`);
    const coast = CELLS.filter(([i, j]) => onEdge(o, i, j));
    queue.push(...coast);
    pushed = coast.map(([i, j]) => key(i, j));
    push(
      4,
      `queue = the ${coast.length} cells on the ${n.edgeEn}, all at once: their water flows straight into the ${n.en}`,
      `queue = сразу все ${cellsRu(coast.length)} на ${n.edgeRu}: их вода прямо течёт в ${n.to}`,
    );
    for (const [i, j] of coast) reached[o].add(key(i, j));
    push(5, `Add them all to ${o}: the climb starts from the whole coast`, `Добавляем их все в ${o}: подъём начинается сразу со всего берега`);
    for (;;) {
      cur = null;
      nb = null;
      if (!queue.length) {
        push(6, `The queue is empty: ${o} holds every cell the ${n.en} reaches`, `Очередь пуста: в ${o} все клетки, вода из которых доходит до ${n.ru}`);
        break;
      }
      push(6, `The queue holds ${queue.length === 1 ? 'one cell' : `${queue.length} cells`}: go on`, `В очереди ${queue.length === 1 ? 'одна клетка' : cellsRu(queue.length)}: продолжаем`);
      const [r, c] = queue.shift() as Cell;
      cur = [r, c];
      push(7, `Take ${at(r, c)}, height ${height(r, c)}, from the front of the queue`, `Берём ${at(r, c)}, высота ${height(r, c)}, из начала очереди`);
      let any = false;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inside(nr, nc) || reached[o].has(key(nr, nc))) continue;
        any = true;
        nb = [nr, nc];
        const hn = height(nr, nc);
        const h = height(r, c);
        lower = hn < h;
        push(8, `${at(nr, nc)} is not in ${o} yet`, `${at(nr, nc)} ещё нет в ${o}`);
        if (lower) {
          push(
            9,
            `${at(nr, nc)} is ${hn} < ${h}: water cannot run up from it into ${at(r, c)}, skip it`,
            `${at(nr, nc)}: ${hn} < ${h}, вода не потечёт из неё вверх в ${at(r, c)}, пропускаем`,
          );
          continue;
        }
        push(
          9,
          `${at(nr, nc)} is ${hn} ≥ ${h}: water runs from it down into ${at(r, c)}, so it reaches the ${n.en} too`,
          `${at(nr, nc)}: ${hn} ≥ ${h}, вода стечёт из неё вниз в ${at(r, c)}, значит, тоже дойдёт до ${n.ru}`,
        );
        reached[o].add(key(nr, nc));
        push(10, `Add ${at(nr, nc)} to ${o}`, `Добавляем ${at(nr, nc)} в ${o}`);
        queue.push([nr, nc]);
        pushed = [key(nr, nc)];
        push(11, `Put ${at(nr, nc)} at the back of the queue: climb on from it later`, `Ставим ${at(nr, nc)} в конец очереди: поднимемся от неё потом`);
      }
      nb = null;
      lower = false;
      push(
        8,
        any ? `Every neighbour of ${at(r, c)} is checked` : `Every neighbour of ${at(r, c)} is in ${o} already`,
        any ? `Все соседи ${at(r, c)} проверены` : `Все соседи ${at(r, c)} уже в ${o}`,
      );
    }
  }
  ocean = null;
  cur = null;
  both = CELLS.map(([r, c]) => key(r, c)).filter((k) => reached.pacific.has(k) && reached.atlantic.has(k));
  const out = `[${both.map((k) => `[${k.replace(',', ', ')}]`).join(', ')}]`;
  push(
    12,
    `Return the cells in both sets, ${out}: the same as with recursion`,
    `Возвращаем клетки из обоих множеств, ${out}: то же, что и с рекурсией`,
  );
  return f;
}

const CW = 30;
const GAP = 3;
const Y0 = 62;
const X0: Record<Ocean, number> = { pacific: 44, atlantic: 220 };

function render(view: View, lang: ContentLang): string {
  const is = (x: Cell | null, r: number, c: number): boolean => x !== null && x[0] === r && x[1] === c;
  let s = '';
  let bottom = 0;
  for (const o of OCEANS) {
    const mine = view.ocean === o;
    const waiting = new Set(mine ? view.queue.map(([r, c]) => key(r, c)) : []);
    const g = drawGrid({
      rows: ROWS,
      cols: COLS,
      x0: X0[o],
      y0: Y0,
      cw: CW,
      gap: GAP,
      indexGap: 16,
      look: (r, c): [CellState, unknown] => {
        const h = height(r, c);
        if (mine) {
          if (is(view.cur, r, c)) return ['cur', h];
          if (is(view.nb, r, c)) return [view.lower ? 'out' : 'alt', h];
          if (view.pushed.includes(key(r, c))) return ['alt', h];
          if (waiting.has(key(r, c))) return ['fr', h];
        }
        return [view.reached[o].includes(key(r, c)) ? 'done' : 'new', h];
      },
    });
    bottom = g.bottom;
    const mid = (g.left + g.right) / 2;
    s += g.svg;
    s += text(mid, 10, o, 'th');
    s += text(
      mid,
      26,
      lang === 'ru' ? (o === 'pacific' ? 'сверху и слева' : 'снизу и справа') : o === 'pacific' ? 'top and left' : 'bottom and right',
      'ts',
    );
    const [x1, y1, x2, y2] = [g.left - 4, Y0 - 4, g.right + 4, g.bottom + 4];
    if (o === 'pacific') s += edge(x1, y1, x2, y1, 'tree') + edge(x1, y1, x1, y2, 'tree');
    else s += edge(x1, y2, x2, y2, 'tree') + edge(x2, y1, x2, y2, 'tree');
  }
  const items = view.queue.map(([r, c]): [string, CellState] => [short(r, c), view.pushed.includes(key(r, c)) ? 'alt' : 'fr']);
  s += todoRow(lang === 'ru' ? 'очередь' : 'queue', lang === 'ru' ? 'начало слева' : 'front on the left', items, bottom + 18, 'queue');
  s += boxes(lang === 'ru' ? 'в обоих' : 'in both', (view.both ?? []).map((k): [string, CellState] => [k, 'done']), bottom + 56, { x0: 124, w: 34, gap: 4 });
  return svg(bottom + 94, s, 'heights 1 2 3, 4 5 2, 3 1 1');
}

const alt: AltRun<View> = {
  example: T(
    'find the same cells without recursion: each ocean’s whole coast goes into a queue, and the climb goes up from all of it, wave by wave.',
    'найти те же клетки без рекурсии: весь берег каждого океана кладём в очередь, и подъём идёт сразу от всего берега, волнами.',
  ),
  why: {
    en: [
      'Reversed, water flow is a climb from the coast to neighbours at least as high. The queue starts with the whole coast and adds every such neighbour once, so it reaches exactly the cells whose water runs down to that ocean.',
      'A cell goes into the set when it is put in the queue, so it is never queued twice; which order the climb takes does not change which cells it reaches.',
      'A cell belongs to the answer exactly when both climbs reached it.',
    ],
    ru: [
      'Течение воды наоборот — подъём от берега к соседям не ниже. Очередь начинается со всего берега и добавляет каждого такого соседа один раз, поэтому доходит ровно до клеток, вода из которых стекает в этот океан.',
      'Клетка попадает в множество, когда её ставят в очередь, поэтому дважды в очередь она не встанет; в каком порядке идёт подъём, не меняет, до каких клеток он дойдёт.',
      'Клетка входит в ответ ровно тогда, когда до неё дошли оба подъёма.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each climb puts every cell in its queue at most once, and there are two climbs. Memory O(rows × cols) for the two sets and the queue, and no call stack.',
    'Время O(rows × cols): каждый подъём ставит каждую клетку в очередь не больше одного раза, а подъёмов два. Память O(rows × cols) на два множества и очередь, а стека вызовов нет.',
  ),
  code: [
    'function pacificAtlantic(heights):',
    '    pacific = empty set',
    '    atlantic = empty set',
    '    for each ocean in [pacific, atlantic]:',
    "        queue = every cell on the ocean's edges",
    '        ocean.add every cell in queue',
    '        while queue is not empty:',
    '            (r, c) = queue.pop from the front',
    '            for each neighbour (nr, nc) not in ocean:',
    '                if heights[nr][nc] >= heights[r][c]:',
    '                    ocean.add((nr, nc))',
    '                    queue.push((nr, nc))',
    '    return cells in both pacific and atlantic',
  ],
  legend: [
    ['new', T('not reached by this ocean’s climb', 'подъём этого океана не дошёл')],
    ['fr', T('reached, waiting in the queue', 'дошли, ждёт в очереди')],
    ['cur', T('cell just taken from the queue', 'клетка, только что взятая из очереди')],
    ['alt', T('neighbour at least as high, or just queued', 'сосед не ниже или только что поставлен в очередь')],
    ['out', T('lower neighbour: its water cannot run up here', 'сосед ниже: его вода сюда не поднимется')],
    ['done', T('reached: its water flows to this ocean', 'дошли: вода отсюда течёт в этот океан')],
  ],
  frames,
  render,
  answer: (fs) => {
    const both = fs.at(-1)?.view.both;
    return both ? `[${both.map((k) => `[${k.replace(',', ', ')}]`).join(', ')}]` : '–';
  },
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.both?.join(' ') ?? '';
    return last?.line === 12 && got === ANSWER.join(' ') ? { ok: true } : { ok: false, msg: `both ${got}, brute force ${ANSWER.join(' ')}` };
  },
};

export default alt;
