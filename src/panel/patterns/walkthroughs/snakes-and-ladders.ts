// 909. Snakes and Ladders, on our own 4 × 4 board: each square is a state and one die roll is one move.
// A ladder or a snake is followed before the square is queued, so the bottom of a ladder is never a state of its own.
import { T, svg, text, cell, edge, row } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

export const N = 4;
const LAST = N * N;
// Where a ladder (up) or a snake (down) takes you from the square you land on.
export const JUMP: Record<number, number> = { 2: 11, 14: 4 };
const LADDER: [number, number] = [2, 11];
const SNAKE: [number, number] = [14, 4];

const CW = 40;
const GAP = 4;
const BX = 64;
const BY = 12;
const QUEUE_Y = BY + N * (CW + GAP) + 8;

// Squares go left to right along the bottom row, then right to left along the next one, and so on.
const place = (s: number): [number, number] => {
  const fromBottom = Math.floor((s - 1) / N);
  const k = (s - 1) % N;
  return [fromBottom % 2 ? N - 1 - k : k, N - 1 - fromBottom];
};
const cx = (s: number): number => BX + place(s)[0] * (CW + GAP) + CW / 2;
const cy = (s: number): number => BY + place(s)[1] * (CW + GAP) + CW / 2;

type View = {
  dist: Map<number, number>;
  queue: number[];
  square: number | null;
  next: number | null;
  done: number[];
  // The ladder or snake being followed on this step.
  jump: number | null;
  answer: number | null;
};

const movesEn = (n: number): string => `${n} ${n === 1 ? 'move' : 'moves'}`;
const movesRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? 'ход' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'хода' : 'ходов'}`;
};
const fmtDist = (d: Map<number, number> | null): string => (d ? `{${[...d].map(([s, n]) => `${s}: ${n}`).join(', ')}}` : '–');

// Every square one roll of 1 to 6 takes you to, after a ladder or a snake, in the order of the roll.
const afterRoll = (s: number): { roll: number; landed: number; next: number }[] => {
  const out: { roll: number; landed: number; next: number }[] = [];
  for (let roll = 1; roll <= 6 && s + roll <= LAST; roll++) out.push({ roll, landed: s + roll, next: JUMP[s + roll] ?? s + roll });
  return out;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const done: number[] = [];
  let dist: Map<number, number> | null = null;
  let queue: number[] | null = null;
  let square: number | null = null;
  let next: number | null = null;
  let jump: number | null = null;
  let answer: number | null = null;
  const vars = (): [string, string][] => [
    ['dist', fmtDist(dist)],
    ['queue', queue ? `[${queue.join(', ')}]` : '–'],
    ['square', square === null ? '–' : String(square)],
    ['next', next === null ? '–' : String(next)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { dist: new Map(dist ?? []), queue: [...(queue ?? [])], square, next, done: [...done], jump, answer },
    });
  };

  dist = new Map([[1, 0]]);
  push(1, 'You start on square 1: 0 moves', 'Старт на клетке 1: 0 ходов');
  queue = [1];
  push(2, 'Put square 1 in the queue', 'Кладём клетку 1 в очередь');
  outer: for (;;) {
    if (square !== null) done.push(square);
    square = null;
    next = null;
    if (!queue.length) {
      push(3, 'The queue is empty', 'Очередь пуста');
      break;
    }
    push(3, 'The queue is not empty', 'Очередь не пуста');
    const s = queue.shift() ?? 0;
    square = s;
    const d = dist.get(s) ?? 0;
    push(
      4,
      d === 0 ? `Take square ${s} from the front` : `Take square ${s} from the front: ${movesEn(d)} from the start`,
      d === 0 ? `Берём клетку ${s} из начала очереди` : `Берём клетку ${s} из начала очереди: ${movesRu(d)} от старта`,
    );
    for (const { roll, landed, next: to } of afterRoll(s)) {
      next = to;
      jump = landed !== to ? landed : null;
      const up = to > landed;
      push(
        5,
        jump === null
          ? `Roll ${roll}: square ${to}`
          : up
            ? `Roll ${roll} lands on ${landed}, and the ladder lifts you to ${to}: next is ${to}, not ${landed}`
            : `Roll ${roll} lands on ${landed}, and the snake takes you down to ${to}`,
        jump === null
          ? `Бросок ${roll}: клетка ${to}`
          : up
            ? `Бросок ${roll} приводит на ${landed}, и лестница поднимает на ${to}: next — это ${to}, а не ${landed}`
            : `Бросок ${roll} приводит на ${landed}, и змея спускает на ${to}`,
      );
      jump = null;
      if (to === LAST) {
        push(6, `${to} is the last square`, `${to} — последняя клетка`);
        answer = d + 1;
        push(
          7,
          `Return ${d} + 1 = ${answer}: squares are taken fewest moves first, so no shorter way exists`,
          `Возвращаем ${d} + 1 = ${answer}: клетки берём по возрастанию ходов, значит короче не бывает`,
        );
        break outer;
      }
      const seen = dist.get(to);
      if (seen !== undefined) {
        push(
          8,
          `${to} was already reached in ${movesEn(seen)}: skip`,
          `До ${to} уже дошли за ${movesRu(seen)}: пропускаем`,
        );
        continue;
      }
      dist.set(to, d + 1);
      push(
        9,
        up && landed !== to
          ? `dist[${to}] = ${d} + 1 = ${d + 1}. Square ${landed} gets no moves: you never stand on it`
          : `${to} is new: dist[${to}] = ${d} + 1 = ${d + 1}`,
        up && landed !== to
          ? `dist[${to}] = ${d} + 1 = ${d + 1}. Клетке ${landed} ходы не ставим: на ней не стоят`
          : `${to} — новая: dist[${to}] = ${d} + 1 = ${d + 1}`,
      );
      queue.push(to);
      push(10, `Put ${to} at the back of the queue`, `Кладём ${to} в конец очереди`);
    }
  }
  if (answer === null) push(11, `${LAST} cannot be reached: return -1`, `До ${LAST} не дойти: возвращаем -1`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'snakes-and-ladders',
  pattern: 'bfs',
  titleRu: 'Змеи и лестницы',
  hook: T('BFS over squares, following a ladder or snake before storing a square; first reach of the end wins, O(n²).', 'BFS по клеткам: сразу идём по лестнице или змее, и первый приход в последнюю клетку — ответ, O(n²).'),
  retold: T(
    `A square board of n × n squares is numbered from 1 in the bottom-left corner: along the bottom row, then back along the next row, like a snake. Some squares start a ladder or a snake that moves you to another square. You start on square 1, and one move is a roll of a die: you go 1 to 6 squares ahead and, if you land where a ladder or a snake starts, follow it (only one per move). Find the fewest moves to reach square n × n, or -1 if you never can. Our example: a 4 × 4 board with a ladder from 2 to 11 and a snake from 14 to 4 — the answer is 2.`,
    `Квадратная доска n × n пронумерована с 1 в левом нижнем углу: по нижнему ряду, потом обратно по следующему, змейкой. С некоторых клеток начинается лестница или змея, которая переносит на другую клетку. Старт на клетке 1, ход — бросок кубика: идёшь на 1–6 клеток вперёд и, если попал на начало лестницы или змеи, переходишь по ней (за ход только по одной). Найти наименьшее число ходов до клетки n × n или -1, если до неё не дойти. Наш пример: доска 4 × 4, лестница с 2 на 11 и змея с 14 на 4 — ответ 2.`,
  ),
  example: T(
    'the fewest die rolls from square 1 to 16 on a 4 × 4 board with a ladder 2 → 11 and a snake 14 → 4.',
    'наименьшее число бросков от клетки 1 до 16 на доске 4 × 4 с лестницей 2 → 11 и змеёй 14 → 4.',
  ),
  why: {
    en: [
      'A square is a state and a roll is an edge, so every move costs the same: BFS takes squares in order of moves, and the first time it reaches the last square is the fewest moves.',
      'The ladder or snake is followed before the square is stored, because you end the move where it takes you: landing on 2 means standing on 11.',
      'A square already in dist was reached in as few moves or fewer, so it is skipped and nothing is queued twice.',
    ],
    ru: [
      'Клетка — состояние, бросок — ребро, и каждый ход стоит одинаково: BFS берёт клетки по возрастанию ходов, и первый раз, когда он дошёл до последней клетки, — это минимум ходов.',
      'Лестницу или змею проходим до того, как запомнить клетку, потому что ход заканчивается там, куда она привела: попасть на 2 — значит стоять на 11.',
      'Клетка, которая уже есть в dist, достигнута не большим числом ходов, поэтому её пропускаем и дважды в очередь ничего не кладём.',
    ],
  },
  complexity: T(
    'Time O(n²): each of the n² squares is queued at most once and tries at most 6 rolls. Memory O(n²) for dist and the queue.',
    'Время O(n²): каждая из n² клеток попадает в очередь не больше одного раза и пробует не больше 6 бросков. Память O(n²) на dist и очередь.',
  ),
  code: [
    'function snakesAndLadders(board):',
    '    dist = {1: 0}',
    '    queue = [1]',
    '    while queue is not empty:',
    '        square = queue.popFront()',
    '        for next in squaresAfterRoll(square):',
    '            if next == n * n:  // the last square',
    '                return dist[square] + 1',
    '            if next not in dist:',
    '                dist[next] = dist[square] + 1',
    '                queue.pushBack(next)',
    '    return -1',
  ],
  legend: [
    ['new', T('not reached', 'не достигнута')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current square', 'текущая клетка')],
    ['alt', T('where the roll takes you', 'куда ведёт бросок')],
    ['done', T('done', 'готова')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    const state = (q: number): CellState =>
      q === view.next
        ? 'alt'
        : q === view.square
          ? 'cur'
          : view.done.includes(q)
            ? 'done'
            : view.queue.includes(q)
              ? 'fr'
              : 'new';
    for (let q = 1; q <= LAST; q++) {
      const [c, r] = place(q);
      s += cell(BX + c * (CW + GAP), BY + r * (CW + GAP), CW, CW, state(q), q);
    }
    const arrow = ([from, to]: [number, number], idle: EdgeKind): string =>
      edge(cx(from), cy(from), cx(to), cy(to), view.jump === from ? 'cur' : idle, { r1: 13, r2: 17, arrow: true });
    s += arrow(LADDER, 'tree') + arrow(SNAKE, 'new');
    const kx = BX + N * (CW + GAP) + 6;
    s += text(kx, cy(SNAKE[0]), lang === 'ru' ? `змея ${SNAKE[0]} → ${SNAKE[1]}` : `snake ${SNAKE[0]} → ${SNAKE[1]}`, 'ts', 'start');
    s += text(kx, cy(LADDER[1]), lang === 'ru' ? `лестница ${LADDER[0]} → ${LADDER[1]}` : `ladder ${LADDER[0]} → ${LADDER[1]}`, 'ts', 'start');
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QUEUE_Y, {
      sub: lang === 'ru' ? 'начало слева' : 'front on the left',
      x0: 128,
      w: 26,
      gap: 3,
    });
    return svg(QUEUE_Y + 38, s, lang === 'ru' ? 'Доска 4 × 4' : 'A 4 × 4 board');
  },
  check(fs) {
    // Brute force: relax every roll from every reached square until nothing improves.
    const best = new Map<number, number>([[1, 0]]);
    for (let changed = true; changed; ) {
      changed = false;
      for (let q = 1; q <= LAST; q++) {
        const d = best.get(q);
        if (d === undefined) continue;
        for (let roll = 1; roll <= 6 && q + roll <= LAST; roll++) {
          const to = JUMP[q + roll] ?? q + roll;
          if ((best.get(to) ?? Infinity) > d + 1) {
            best.set(to, d + 1);
            changed = true;
          }
        }
      }
    }
    const want = best.get(LAST) ?? -1;
    const last = fs.at(-1);
    const got = last?.view.answer ?? -1;
    return got === want ? { ok: true } : { ok: false, msg: `moves ${got}, brute force ${want}` };
  },
};

export default walkthrough;
