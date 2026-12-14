// 417. Pacific Atlantic Water Flow, on our own 3 × 3 island: instead of letting water run downhill from every cell,
// each ocean climbs uphill from its own edges. The Atlantic's climb from (1, 2), height 2, goes up to the peak 5, and its
// climb from (2, 0) goes up to (1, 0), a cell on the Pacific's edge; the cells both climbs reach are the answer.
import { T, callStack, row as boxes, show, svg, text, edge } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { DIRS, at, callRow, drawGrid, key, short } from './grid-drawing.ts';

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
  pacific: { en: 'Pacific', ru: 'Тихого океана', to: 'Тихий океан', edgeEn: 'top or left edge', edgeRu: 'верхнем или левом краю' },
  atlantic: { en: 'Atlantic', ru: 'Атлантического океана', to: 'Атлантический океан', edgeEn: 'bottom or right edge', edgeRu: 'нижнем или правом краю' },
};
const onEdge = (o: Ocean, r: number, c: number): boolean => (o === 'pacific' ? r === 0 || c === 0 : r === ROWS - 1 || c === COLS - 1);
const CELLS: [number, number][] = H.flatMap((line, r) => line.map((_, c): [number, number] => [r, c]));

// Brute force: from every cell, follow water downhill (to a neighbour no higher) and see which edges it can reach.
const ANSWER: string[] = CELLS.filter(([r, c]) => {
  const seen = new Set<string>([key(r, c)]);
  const todo: [number, number][] = [[r, c]];
  const hit = new Set<Ocean>();
  for (let cur = todo.pop(); cur; cur = todo.pop()) {
    const [a, b] = cur;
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

type Call = { r: number; c: number; nr: number | null; nc: number | null };
type View = {
  reached: Record<Ocean, string[]>;
  ocean: Ocean | null;
  stack: Call[];
  scan: [number, number] | null;
  both: string[] | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const reached: Record<Ocean, Set<string>> = { pacific: new Set(), atlantic: new Set() };
  const stack: Call[] = [];
  let ocean: Ocean | null = null;
  let row: number | null = null;
  let col: number | null = null;
  let both: string[] | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const t = stack.at(-1);
    f.push({
      line,
      vars: [['heights', `${ROWS} × ${COLS}`], ['row', show(row)], ['col', show(col)], ['ocean', show(t ? ocean : null)], ['r', show(t?.r)], ['c', show(t?.c)], ['nr', show(t?.nr)], ['nc', show(t?.nc)]],
      cap: T(en, ru),
      view: {
        reached: { pacific: [...reached.pacific], atlantic: [...reached.atlantic] },
        ocean,
        stack: stack.map((x) => ({ ...x })),
        scan: row === null || col === null ? null : [row, col],
        both,
      },
      calls: calls.snapshot(),
    });
  };

  const climb = (r: number, c: number, o: Ocean): void => {
    const me: Call = { r, c, nr: null, nc: null };
    stack.push(me);
    calls.enter('climb', `${r}, ${c}, ${o}`);
    reached[o].add(key(r, c));
    const n = NAME[o];
    const crossed = !onEdge(o, r, c) && OCEANS.some((x) => x !== o && onEdge(x, r, c));
    push(
      10,
      crossed
        ? `Enter climb${at(r, c)}: add it to ${o}. ${at(r, c)} is on the other ocean’s edge, and its water reaches the ${n.en} too`
        : `Enter climb${at(r, c)}: add it to ${o}, water from here reaches the ${n.en}`,
      crossed
        ? `Входим в climb${at(r, c)}: добавляем в ${o}. ${at(r, c)} лежит на краю другого океана, а её вода доходит и до ${n.ru}`
        : `Входим в climb${at(r, c)}: добавляем в ${o}, вода отсюда доходит до ${n.ru}`,
    );
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inside(nr, nc) || reached[o].has(key(nr, nc))) continue;
      me.nr = nr;
      me.nc = nc;
      const hn = height(nr, nc);
      const h = height(r, c);
      if (hn < h) {
        push(
          12,
          `${at(nr, nc)} is ${hn} < ${h}: water cannot run up from it into ${at(r, c)}, skip it`,
          `${at(nr, nc)}: ${hn} < ${h}, вода не потечёт из неё вверх в ${at(r, c)}, пропускаем`,
        );
        continue;
      }
      push(
        12,
        `${at(nr, nc)} is ${hn} ≥ ${h}: water runs from it down into ${at(r, c)}, so it reaches the ${n.en} too`,
        `${at(nr, nc)}: ${hn} ≥ ${h}, вода стечёт из неё вниз в ${at(r, c)}, значит, тоже дойдёт до ${n.ru}`,
      );
      push(13, `Climb up to it: climb(${nr}, ${nc}, ${o})`, `Поднимаемся к ней: climb(${nr}, ${nc}, ${o})`);
      climb(nr, nc, o);
      push(13, `climb${at(nr, nc)} is done: back in climb${at(r, c)}`, `climb${at(nr, nc)} закончил: вернулись в climb${at(r, c)}`);
    }
    me.nr = null;
    me.nc = null;
    push(11, `Every neighbour of ${at(r, c)} is checked: return`, `Все соседи ${at(r, c)} проверены: возвращаемся`);
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('pacificAtlantic', 'heights');
  push(
    1,
    'pacific = empty set: the cells whose water reaches the Pacific. We fill it by climbing up from the coast, not by running down from every cell',
    'pacific = пустое множество: клетки, вода из которых доходит до Тихого океана. Заполним его, поднимаясь от берега, а не спускаясь из каждой клетки',
  );
  push(2, 'atlantic = empty set: the same for the Atlantic, on the bottom and right', 'atlantic = пустое множество: то же для Атлантического, снизу и справа');
  for (const o of OCEANS) {
    ocean = o;
    const n = NAME[o];
    for (const [i, j] of CELLS) {
      if (!onEdge(o, i, j)) continue;
      row = i;
      col = j;
      const loop = o === 'pacific' ? 3 : 5;
      if (reached[o].has(key(i, j))) {
        push(
          loop,
          `${at(i, j)} is on the ${n.edgeEn}, but already in ${o}: a climb got there before`,
          `${at(i, j)} на ${n.edgeRu}, но уже в ${o}: до неё раньше дошёл подъём`,
        );
        continue;
      }
      push(
        loop + 1,
        `${at(i, j)} is on the ${n.edgeEn}: its water flows straight into the ${n.en}. Climb from it: climb(${i}, ${j}, ${o})`,
        `${at(i, j)} на ${n.edgeRu}: её вода сразу течёт в ${n.to}. Поднимаемся от неё: climb(${i}, ${j}, ${o})`,
      );
      climb(i, j, o);
      push(
        loop + 1,
        `climb${at(i, j)} is done: every cell it climbed to is in ${o}`,
        `climb${at(i, j)} закончил: все клетки, до которых он поднялся, в ${o}`,
      );
    }
  }
  row = null;
  col = null;
  ocean = null;
  both = CELLS.map(([r, c]) => key(r, c)).filter((k) => reached.pacific.has(k) && reached.atlantic.has(k));
  const list = `[${both.map((k) => `[${k.replace(',', ', ')}]`).join(', ')}]`;
  root.ret = list;
  push(
    7,
    `Return the cells in both sets, ${list}: water from each of them reaches both oceans`,
    `Возвращаем клетки из обоих множеств, ${list}: вода из каждой доходит до обоих океанов`,
  );
  return f;
}

const CW = 30;
const GAP = 3;
const Y0 = 62;
const X0: Record<Ocean, number> = { pacific: 44, atlantic: 220 };

function render(view: View, lang: 'en' | 'ru'): string {
  const top = view.stack.at(-1);
  let s = '';
  let bottom = 0;
  for (const o of OCEANS) {
    const mine = view.ocean === o;
    const on = new Set(mine ? view.stack.map((x) => key(x.r, x.c)) : []);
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
        if (mine && top) {
          if (top.r === r && top.c === c) return ['cur', h];
          if (top.nr === r && top.nc === c) return [h < height(top.r, top.c) ? 'out' : 'alt', h];
        } else if (mine && view.scan && view.scan[0] === r && view.scan[1] === c) return ['cur', h];
        if (on.has(key(r, c))) return ['fr', h];
        return [view.reached[o].includes(key(r, c)) ? 'done' : 'new', h];
      },
    });
    bottom = g.bottom;
    const mid = (g.left + g.right) / 2;
    s += g.svg;
    s += text(mid, 10, o, 'th');
    // Which edges the ocean washes; the retelling names the oceans, and the drawing has only half the width each.
    s += text(
      mid,
      26,
      lang === 'ru' ? (o === 'pacific' ? 'сверху и слева' : 'снизу и справа') : o === 'pacific' ? 'top and left' : 'bottom and right',
      'ts',
    );
    // The ocean's coast, along the edges its water flows into.
    const [x1, y1, x2, y2] = [g.left - 4, Y0 - 4, g.right + 4, g.bottom + 4];
    if (o === 'pacific') s += edge(x1, y1, x2, y1, 'tree') + edge(x1, y1, x1, y2, 'tree');
    else s += edge(x1, y2, x2, y2, 'tree') + edge(x2, y1, x2, y2, 'tree');
  }
  s += callRow(lang, view.stack.map((x) => short(x.r, x.c)), bottom + 18);
  s += boxes(lang === 'ru' ? 'в обоих' : 'in both', (view.both ?? []).map((k): [string, CellState] => [k, 'done']), bottom + 56, { x0: 124, w: 34, gap: 4 });
  return svg(bottom + 94, s);
}

const walkthrough: Walkthrough<View> = {
  slug: 'pacific-atlantic-water-flow',
  pattern: 'dfs',
  titleRu: 'Течение воды в Тихий и Атлантический океаны',
  hook: T('Climb uphill from each ocean coast with DFS and keep the cells both climbs reach: O(rows × cols).', 'Поднимаемся DFS от берега каждого океана и берём клетки, куда дошли оба подъёма, — O(rows × cols).'),
  retold: T(
    `You get a grid of heights, an island between two oceans: the Pacific washes its top and left edges, the Atlantic its bottom and right ones. Rain runs from a cell to a side neighbour that is no higher, and from an edge cell into the ocean there. List the cells whose water can reach both oceans. Our heights: 1 2 3, 4 5 2, 3 1 1 — the answer is ${ANSWER.length} cells: (0, 2), (1, 0), (1, 1) and (2, 0).`,
    `Дана сетка высот — остров между двумя океанами: Тихий омывает его верхний и левый края, Атлантический — нижний и правый. Дождь стекает из клетки в соседнюю по стороне, если она не выше, а из клетки на краю — в океан у этого края. Нужно перечислить клетки, вода из которых может дойти до обоих океанов. Наши высоты: 1 2 3, 4 5 2, 3 1 1 — ответ ${ANSWER.length} клетки: (0, 2), (1, 0), (1, 1) и (2, 0).`,
  ),
  example: T(
    'find the cells of a 3 × 3 island whose rain can run down to both oceans, by climbing up from each ocean’s coast.',
    'найти клетки острова 3 × 3, дождь из которых стекает в оба океана, поднимаясь от берега каждого океана.',
  ),
  why: {
    en: [
      'Water runs from a cell down into a neighbour no higher than it. Reversed, a climb from the coast to neighbours at least as high reaches exactly the cells whose water can run down to that coast.',
      'So two climbs, one from each ocean’s coast, mark everything at once, instead of a separate downhill walk from every cell.',
      'A cell belongs to the answer exactly when both climbs reached it.',
    ],
    ru: [
      'Вода стекает из клетки в соседнюю не выше её. Если идти наоборот — от берега к соседям не ниже, — дойдём ровно до тех клеток, вода из которых может стечь к этому берегу.',
      'Поэтому два подъёма, по одному от берега каждого океана, отмечают всё сразу, вместо отдельного спуска из каждой клетки.',
      'Клетка входит в ответ ровно тогда, когда до неё дошли оба подъёма.',
    ],
  },
  complexity: T(
    'Time O(rows × cols): each climb enters every cell at most once, and there are two climbs. Memory O(rows × cols) for the two sets and the call stack.',
    'Время O(rows × cols): каждый подъём входит в каждую клетку не больше одного раза, а подъёмов два. Память O(rows × cols) на два множества и стек вызовов.',
  ),
  code: [
    'function pacificAtlantic(heights):',
    '    pacific = empty set',
    '    atlantic = empty set',
    '    for each cell (row, col) on the top or left edge, not in pacific:',
    '        climb(row, col, pacific)',
    '    for each cell (row, col) on the bottom or right edge, not in atlantic:',
    '        climb(row, col, atlantic)',
    '    return cells in both pacific and atlantic',
    '',
    'function climb(r, c, ocean):',
    '    ocean.add((r, c))',
    '    for each neighbour (nr, nc) not in ocean:',
    '        if heights[nr][nc] >= heights[r][c]:',
    '            climb(nr, nc, ocean)',
  ],
  legend: [
    ['new', T('not reached by this ocean’s climb', 'подъём этого океана не дошёл')],
    ['fr', T('on the call stack', 'в стеке вызовов')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('neighbour at least as high: climb to it', 'сосед не ниже: поднимаемся к нему')],
    ['out', T('lower neighbour: its water cannot run up here', 'сосед ниже: его вода сюда не поднимется')],
    ['done', T('reached: its water flows to this ocean', 'дошли: вода отсюда течёт в этот океан')],
  ],
  // A breadth-first climb from each whole coast, without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/pacific-atlantic-water-flow.ts') },
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.view.both?.join(' ') ?? '';
    return last?.line === 7 && got === ANSWER.join(' ') ? { ok: true } : { ok: false, msg: `both ${got}, brute force ${ANSWER.join(' ')}` };
  },
};

export default walkthrough;
