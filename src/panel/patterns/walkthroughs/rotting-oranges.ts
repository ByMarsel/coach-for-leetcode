// 994. Rotting Oranges, on our own example: BFS from every rotten orange at once, one round of the queue per minute.
// The two waves meet in the middle, and the loop stops as soon as nothing fresh is left, without an empty extra minute.
import { W, T, cell, row, show, svg, text } from '../core.ts';
import type { CellState, Frame, Text, Walkthrough } from '../core.ts';

// R rotten, F fresh, . an empty cell.
const GRID = ['RFF.', 'F.FF', 'FF.R'];
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const DIRS: [number, number, Text][] = [
  [-1, 0, T('above', 'сверху')],
  [1, 0, T('below', 'снизу')],
  [0, -1, T('to the left', 'слева')],
  [0, 1, T('to the right', 'справа')],
];
const CW = 40;
const GAP = 4;
const GX = (W - (COLS * CW + (COLS - 1) * GAP)) / 2;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);
const QY = Y(ROWS) - GAP + 16;
const at = (r: number, c: number): string => `(${r}, ${c})`;
const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const cellsEn = (n: number): string => `${n} ${n === 1 ? 'cell' : 'cells'}`;
const cellsRu = (n: number): string => `${n} ${ruPlural(n, 'клетка', 'клетки', 'клеток')}`;
const minutesEn = (n: number): string => `${n} ${n === 1 ? 'minute' : 'minutes'}`;
const freshRu = (n: number): string => `${n} ${ruPlural(n, 'свежий апельсин', 'свежих апельсина', 'свежих апельсинов')}`;
const freshEn = (n: number): string => `${n} fresh ${n === 1 ? 'orange' : 'oranges'}`;

type View = { states: CellState[][]; minute: (number | null)[][]; queue: string[] };

// The minute each orange rots at, by spreading to every neighbour at once, minute after minute; none if never.
// Returns the answer the problem asks for too: the last minute, 0 when nothing is fresh, -1 when an orange stays fresh.
function simulate(): { minute: (number | null)[][]; answer: number } {
  const minute = GRID.map((line) => [...line].map((ch): number | null => (ch === 'R' ? 0 : null)));
  let t = 0;
  for (;;) {
    const next: [number, number][] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (GRID[r]?.[c] !== 'F' || minute[r]?.[c] !== null) continue;
        if (DIRS.some(([dr, dc]) => minute[r + dr]?.[c + dc] === t)) next.push([r, c]);
      }
    if (!next.length) break;
    t++;
    for (const [r, c] of next) {
      const line = minute[r];
      if (line) line[c] = t;
    }
  }
  const stuck = GRID.some((line, r) => [...line].some((ch, c) => ch === 'F' && minute[r]?.[c] === null));
  return { minute, answer: stuck ? -1 : t };
}

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const minute = GRID.map((line) => [...line].map((): number | null => null));
  let queue: [number, number][] | null = null;
  let fresh: number | null = null;
  let minutes: number | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let nr: number | null = null;
  let nc: number | null = null;
  const vars = (): [string, string][] => [
    ['queue', show(queue?.map(([a, b]) => at(a, b)))],
    ['fresh', show(fresh)],
    ['minutes', show(minutes)],
    ['r', show(r)],
    ['c', show(c)],
    ['nr', show(nr)],
    ['nc', show(nc)],
  ];
  const view = (): View => {
    const queued = new Set((queue ?? []).map(([a, b]) => at(a, b)));
    const states = GRID.map((line, i) =>
      [...line].map((ch, j): CellState => {
        if (ch === '.') return 'out';
        if (i === nr && j === nc) return 'alt';
        if (minute[i]?.[j] === null) return 'new';
        if (i === r && j === c) return 'cur';
        return queued.has(at(i, j)) ? 'fr' : 'done';
      }),
    );
    return { states, minute: minute.map((line) => [...line]), queue: (queue ?? []).map(([a, b]) => at(a, b)) };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  const sources: [number, number][] = [];
  GRID.forEach((line, i) => [...line].forEach((ch, j) => ch === 'R' && sources.push([i, j])));
  // Which rotten orange's wave reached each cell, to tell the two waves apart where they meet.
  const wave = GRID.map((line) => [...line].map((): string | null => null));
  for (const [i, j] of sources) {
    const line = minute[i];
    if (line) line[j] = 0;
    const w = wave[i];
    if (w) w[j] = at(i, j);
  }
  queue = [...sources];
  const names = sources.map(([i, j]) => at(i, j)).join(' and ');
  const namesRu = sources.map(([i, j]) => at(i, j)).join(' и ');
  push(
    1,
    `Both rotten oranges, ${names}, go into the queue at once: both start at minute 0`,
    `Оба гнилых апельсина, ${namesRu}, сразу кладём в очередь: оба начинают с минуты 0`,
  );
  fresh = GRID.reduce((n, line) => n + [...line].filter((ch) => ch === 'F').length, 0);
  push(2, `Count the fresh oranges: fresh = ${fresh}`, `Считаем свежие апельсины: fresh = ${fresh}`);
  minutes = 0;
  push(3, 'No minute has passed yet: minutes = 0', 'Пока не прошло ни минуты: minutes = 0');
  for (;;) {
    if (!queue.length || fresh === 0) {
      push(
        4,
        fresh === 0
          ? `fresh = 0: stop. ${queue.length ? `${cellsEn(queue.length)} still in the queue, but nothing is left to rot, so no extra minute` : 'Nothing is left to rot'}`
          : `The queue is empty, but fresh = ${fresh}: those oranges can never rot`,
        fresh === 0
          ? `fresh = 0: стоп. ${queue.length ? `В очереди ещё ${cellsRu(queue.length)}, но гнить уже нечему, поэтому лишнюю минуту не считаем` : 'Гнить больше нечему'}`
          : `Очередь пуста, но fresh = ${fresh}: эти апельсины не сгниют никогда`,
      );
      break;
    }
    push(
      4,
      `The queue is not empty and fresh = ${fresh}: one more minute`,
      `Очередь не пуста и fresh = ${fresh}: идёт ещё одна минута`,
    );
    const size = queue.length;
    const t: number = (minutes ?? 0) + 1;
    push(
      5,
      `Minute ${t}: the ${cellsEn(size)} in the queue now rotted at minute ${minutes}. Take exactly ${size}`,
      `Минута ${t}: в очереди сейчас ${cellsRu(size)}, сгнивших на минуте ${minutes}. Берём ровно ${size}`,
    );
    for (let k = 0; k < size; k++) {
      const head = queue.shift();
      if (!head) break;
      [r, c] = head;
      nr = null;
      nc = null;
      push(6, `Take ${at(r, c)} from the front`, `Берём ${at(r, c)} из начала очереди`);
      let any = false;
      for (const [dr, dc, dir] of DIRS) {
        const i = r + dr;
        const j = c + dc;
        if (GRID[i]?.[j] !== 'F' || minute[i]?.[j] !== null) continue;
        any = true;
        nr = i;
        nc = j;
        push(7, `Fresh neighbour ${dir.en}: ${at(nr, nc)}`, `Свежий сосед ${dir.ru}: ${at(nr, nc)}`);
        const line = minute[nr];
        if (line) line[nc] = t;
        const w = wave[nr];
        if (w) w[nc] = wave[r]?.[c] ?? null;
        push(8, `${at(nr, nc)} rots at minute ${t}`, `${at(nr, nc)} гниёт на минуте ${t}`);
        fresh--;
        push(
          9,
          fresh === 0 ? 'fresh = 0: that was the last fresh orange' : `${freshEn(fresh)} left: fresh = ${fresh}`,
          fresh === 0 ? 'fresh = 0: это был последний свежий апельсин' : `${ruPlural(fresh, 'Остался', 'Осталось', 'Осталось')} ${freshRu(fresh)}: fresh = ${fresh}`,
        );
        queue.push([nr, nc]);
        push(10, `Put ${at(nr, nc)} at the back: it spreads next minute`, `Кладём ${at(nr, nc)} в конец: соседей он испортит в следующую минуту`);
      }
      if (!any) {
        const mine = wave[r]?.[c];
        const met = DIRS.map(([dr, dc]): [number, number] => [(r ?? 0) + dr, (c ?? 0) + dc]).find(
          ([i, j]) => GRID[i]?.[j] === 'F' && wave[i]?.[j] !== mine,
        );
        const by = met ? wave[met[0]]?.[met[1]] : null;
        push(
          7,
          met && by
            ? `${at(r, c)} has no fresh neighbours: ${at(...met)} was already spoiled by the wave from ${by}`
            : `${at(r, c)} has no fresh neighbours`,
          met && by
            ? `У ${at(r, c)} нет свежих соседей: ${at(...met)} уже испортила волна от ${by}`
            : `У ${at(r, c)} нет свежих соседей`,
        );
      }
      nr = null;
      nc = null;
    }
    r = null;
    c = null;
    minutes = t;
    push(11, `Minute ${t} is over: minutes = ${t}`, `Минута ${t} прошла: minutes = ${t}`);
  }
  push(
    12,
    fresh > 0 ? `fresh = ${fresh}: some oranges stayed fresh` : 'fresh = 0: every orange has rotted',
    fresh > 0 ? `fresh = ${fresh}: какие-то апельсины остались свежими` : 'fresh = 0: сгнили все апельсины',
  );
  if (fresh > 0) push(13, 'Return -1', 'Возвращаем -1');
  else {
    const total = minutes ?? 0;
    push(14, `Return ${total}: every orange is rotten after ${minutesEn(total)}`, `Возвращаем ${total}: все апельсины сгнили за ${total} ${ruPlural(total, 'минуту', 'минуты', 'минут')}`);
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'rotting-oranges',
  pattern: 'bfs',
  titleRu: 'Гниющие апельсины',
  hook: T('BFS from every rotten orange at once, one queue round per minute: O(rows · cols).', 'BFS сразу от всех гнилых апельсинов, один круг очереди — одна минута: O(rows · cols).'),
  retold: T(
    `A grid holds empty cells, fresh oranges and rotten ones. Every minute each rotten orange spoils the fresh oranges right above, below, left and right of it. Find how many minutes pass until no fresh orange is left, or -1 if some never rot. Our example: ${GRID.join(' / ')} (R rotten, F fresh, . empty) — the answer is ${simulate().answer}.`,
    `В сетке есть пустые клетки, свежие апельсины и гнилые. Каждую минуту гнилой апельсин портит соседние свежие: сверху, снизу, слева и справа. Нужно найти, сколько минут пройдёт, пока не останется свежих, или -1, если какие-то не сгниют никогда. Наш пример: ${GRID.join(' / ')} (R — гнилой, F — свежий, . — пусто) — ответ ${simulate().answer}.`,
  ),
  example: T(
    `find the minutes until every orange in ${GRID.join(' / ')} is rotten.`,
    `найти, через сколько минут сгниют все апельсины в ${GRID.join(' / ')}.`,
  ),
  why: {
    en: [
      'All rotten oranges start in the queue together, so the waves spread from every one of them at the same pace.',
      'One round takes exactly the cells that were in the queue at its start: those rotted in the previous minute, so a round is one minute.',
      'Each fresh orange is counted down once, when it first rots. When fresh hits 0 the loop stops; if the queue runs dry first, some orange is cut off and the answer is -1.',
    ],
    ru: [
      'Все гнилые апельсины сразу лежат в очереди, поэтому волны расходятся от каждого из них с одной скоростью.',
      'Круг берёт ровно те клетки, что лежали в очереди в его начале: они сгнили в прошлую минуту, поэтому один круг — одна минута.',
      'Каждый свежий апельсин вычитаем один раз, когда он впервые гниёт. Когда fresh стал 0, цикл останавливается; если раньше опустела очередь, какой-то апельсин отрезан и ответ -1.',
    ],
  },
  complexity: T(
    'Time O(rows · cols): each cell enters the queue at most once and checks four neighbours. Memory O(rows · cols) for the queue.',
    'Время O(rows · cols): каждая клетка попадает в очередь не больше одного раза и проверяет четырёх соседей. Память O(rows · cols) на очередь.',
  ),
  code: [
    'function orangesRotting(grid):',
    '    queue = every rotten cell',
    '    fresh = number of fresh cells',
    '    minutes = 0',
    '    while queue is not empty and fresh > 0:',
    '        repeat queue.size times:',
    '            (r, c) = queue.popFront()',
    '            for each fresh neighbour (nr, nc):',
    '                grid[nr][nc] = rotten',
    '                fresh = fresh - 1',
    '                queue.pushBack((nr, nc))',
    '        minutes = minutes + 1',
    '    if fresh > 0:',
    '        return -1',
    '    return minutes',
  ],
  legend: [
    ['new', T('fresh orange, F', 'свежий апельсин, F')],
    ['fr', T('rotten at the minute shown, in the queue', 'сгнил на этой минуте, в очереди')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('neighbour rotting now', 'сосед, который гниёт')],
    ['done', T('rotten, done', 'гнилой, готов')],
    ['out', T('empty cell', 'пустая клетка')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
    view.states.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, view.minute[r]?.[c] ?? (GRID[r]?.[c] === 'F' ? 'F' : undefined)))));
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QY, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128, w: 48 });
    return svg(QY + 38, s, GRID.join(' / '));
  },
  check(fs) {
    const want = simulate();
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const minutes = Number(last.vars.find(([k]) => k === 'minutes')?.[1]);
    const got = last.line === 13 ? -1 : last.line === 14 ? minutes : NaN;
    if (got !== want.answer) return { ok: false, msg: `answer ${got}, brute force ${want.answer}` };
    for (let i = 0; i < ROWS; i++)
      for (let j = 0; j < COLS; j++)
        if ((last.view.minute[i]?.[j] ?? null) !== (want.minute[i]?.[j] ?? null))
          return { ok: false, msg: `${at(i, j)} rots at ${last.view.minute[i]?.[j]}, brute force ${want.minute[i]?.[j]}` };
    return { ok: true };
  },
};

export default walkthrough;
