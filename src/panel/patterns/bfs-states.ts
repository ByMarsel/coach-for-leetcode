import { T, svg, text, cell, edge, row } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

// A node is a word, not a place: its neighbours are made on the fly by changing one letter.
const START = 'cat';
const GOAL = 'dog';
const WORDS = ['bat', 'cot', 'cut', 'dot', 'cog', 'dog', 'bag'];
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// Where each word sits once it is found: x, and its level (= moves from the start).
const POS: Record<string, [number, number]> = {
  cat: [200, 0],
  bat: [120, 1],
  cot: [200, 1],
  cut: [280, 1],
  bag: [120, 2],
  dot: [175, 2],
  cog: [245, 2],
  dog: [210, 3],
};
const NW = 40;
const NH = 22;
const LEVEL_Y = [13, 51, 89, 127];
const LIST_Y = 150;
const QUEUE_Y = 188;

type View = {
  states: Record<string, CellState>;
  edges: [string, string, EdgeKind][];
  queue: string[];
};

// Every word from the list that differs from w in exactly one letter, in the order they are generated.
const oneLetterAway = (w: string): string[] => {
  const out: string[] = [];
  for (let i = 0; i < w.length; i++)
    for (const ch of LETTERS) {
      const cand = w.slice(0, i) + ch + w.slice(i + 1);
      if (cand !== w && WORDS.includes(cand)) out.push(cand);
    }
  return out;
};
const changed = (a: string, b: string): string => {
  const i = [...a].findIndex((ch, k) => ch !== b[k]);
  return `${a[i]}→${b[i]}`;
};
const movesEn = (n: number): string => `${n} ${n === 1 ? 'move' : 'moves'}`;
const movesRu = (n: number): string => `${n} ${n === 1 ? 'ход' : n >= 2 && n <= 4 ? 'хода' : 'ходов'}`;
const fmtDist = (d: Map<string, number> | null): string => (d ? `{${[...d].map(([w, n]) => `${w}: ${n}`).join(', ')}}` : '–');
const pair = (a: string, b: string): string => [a, b].sort().join('-');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent = new Map<string, string>();
  const finished = new Set<string>();
  const checked = new Set<string>();
  let dist: Map<string, number> | null = null;
  let queue: string[] | null = null;
  let word: string | null = null;
  let next: string | null = null;
  const path: string[] = [];
  const vars = (): [string, string][] => [
    ['queue', queue ? `[${queue.join(', ')}]` : '–'],
    ['dist', fmtDist(dist)],
    ['word', word ?? '–'],
    ['next', next ?? '–'],
  ];
  const view = (): View => {
    const states: Record<string, CellState> = {};
    for (const w of dist?.keys() ?? []) states[w] = finished.has(w) ? 'done' : 'fr';
    if (word) states[word] = path.length ? 'done' : 'cur';
    if (next) states[next] = 'alt';
    const edges: [string, string, EdgeKind][] = [];
    const onPath = new Set(path.slice(1).map((w, k) => pair(path[k] ?? '', w)));
    for (const [child, par] of parent) edges.push([par, child, onPath.has(pair(par, child)) ? 'cur' : 'tree']);
    for (const p of checked) {
      const [a = '', b = ''] = p.split('-');
      if (parent.get(a) !== b && parent.get(b) !== a) edges.push([a, b, 'out']);
    }
    if (word && next) {
      const i = edges.findIndex(([a, b]) => pair(a, b) === pair(word ?? '', next ?? ''));
      if (i >= 0) edges.splice(i, 1);
      edges.push([word, next, 'cur']);
    }
    return { states, edges, queue: [...(queue ?? [])] };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  dist = new Map([[START, 0]]);
  push(1, `The start ${START} is 0 moves away`, `До старта ${START} — 0 ходов`);
  queue = [START];
  push(2, `Put ${START} in the queue`, `Кладём ${START} в очередь`);
  push(3, 'The queue is not empty', 'Очередь не пуста');
  for (;;) {
    if (word) finished.add(word);
    const head = queue.shift();
    if (head === undefined) {
      word = null;
      push(3, 'The queue is empty', 'Очередь пуста');
      break;
    }
    word = head;
    next = null;
    const d = dist.get(word) ?? 0;
    if (word === GOAL) {
      push(4, `Take ${word} from the front: ${movesEn(d)} from ${START}`, `Берём ${word} из начала очереди: ${movesRu(d)} от ${START}`);
      push(5, `${word} is the goal`, `${word} — это цель`);
      for (let w: string | undefined = word; w; w = parent.get(w)) path.unshift(w);
      push(
        6,
        `Stop: words leave the queue fewest moves first, so ${d} is the least`,
        `Останавливаемся: слова выходят из очереди по возрастанию ходов, значит ${d} — минимум`,
      );
      break;
    }
    const all = oneLetterAway(word);
    push(
      4,
      d === 0 ? `Take ${word} from the front. It is not the goal` : `Take ${word} from the front: ${movesEn(d)} away, not the goal`,
      d === 0 ? `Берём ${word} из начала очереди. Это не цель` : `Берём ${word} из начала очереди: ${movesRu(d)}, не цель`,
    );
    for (const w of all) {
      next = w;
      checked.add(pair(word, w));
      if (dist.has(w)) {
        push(
          8,
          `${w} is one letter away (${changed(word, w)}), but it already has a distance: skip`,
          `${w} отличается одной буквой (${changed(word, w)}), но расстояние у него уже есть: пропускаем`,
        );
        continue;
      }
      push(
        7,
        `Change one letter of ${word}: ${changed(word, w)} gives ${w}, which is in the list`,
        `Меняем одну букву в ${word}: ${changed(word, w)} даёт ${w}, и оно есть в списке`,
      );
      dist.set(w, d + 1);
      parent.set(w, word);
      push(9, `${w} is new: dist[${w}] = ${d} + 1 = ${d + 1}`, `${w} — новое: dist[${w}] = ${d} + 1 = ${d + 1}`);
      queue.push(w);
      push(10, `Put ${w} at the back of the queue`, `Кладём ${w} в конец очереди`);
    }
    if (!all.length) push(7, `No word in the list is one letter from ${word}`, `В списке нет слов, отличающихся от ${word} одной буквой`);
    next = null;
  }
  const answer = dist.get(GOAL);
  push(
    11,
    answer === undefined ? `${GOAL} cannot be reached: return none` : `Return dist[${GOAL}] = ${answer}: ${path.join(' → ')}`,
    answer === undefined ? `До ${GOAL} не дойти: возвращаем none` : `Возвращаем dist[${GOAL}] = ${answer}: ${path.join(' → ')}`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'states',
  label: T('States', 'Состояния'),
  example: T(
    `turn ${START} into ${GOAL} in the fewest moves. One move changes one letter, and every word on the way must be in the dictionary [${WORDS.join(', ')}]. Answer: 3, cat → cot → dot → dog.`,
    `превратить ${START} в ${GOAL} за наименьшее число ходов. Ход меняет одну букву, и каждое слово по пути должно быть в словаре [${WORDS.join(', ')}]. Ответ: 3 — cat → cot → dot → dog.`,
  ),
  idea: T(
    "The same, but the vertices are states, such as words that differ by one letter, not places. The graph is not built in advance: a state's neighbours are made up when it is reached.",
    'То же, но вершины — не места, а состояния, например слова, которые отличаются одной буквой. Граф заранее не строим: соседей состояния придумываем, когда до него дошли.',
  ),
  how: {
    en: [
      'Decide what one state is: a word, the dials of a lock, a square on a board. One move is one edge.',
      'Write a function that makes the neighbours of a state; do not build the whole graph up front.',
      'Run BFS from the start and store the moves in dist. A state already in dist is skipped, so nothing is queued twice.',
      'A board game works the same: in Snakes and Ladders each square is a node, a die roll gives up to six neighbours, and a snake or ladder moves you on before the square is queued.',
    ],
    ru: [
      'Реши, что такое одно состояние: слово, положение колёсиков замка, клетка на доске. Один ход — одно ребро.',
      'Напиши функцию, которая строит соседей состояния; весь граф заранее строить не нужно.',
      'Запусти BFS от старта и храни число ходов в dist. Состояние, которое уже есть в dist, пропускают, поэтому в очередь ничего не попадает дважды.',
      'Настольная игра устроена так же: в «Змеях и лестницах» каждая клетка — вершина, бросок кубика даёт до шести соседей, а змея или лестница переносит дальше, прежде чем клетку кладут в очередь.',
    ],
  },
  code: [
    'function fewestMoves(start, goal, words):',
    '    dist = {start: 0}',
    '    queue = [start]',
    '    while queue is not empty:',
    '        word = queue.popFront()',
    '        if word == goal:',
    '            break',
    '        for next in oneLetterAway(word):',
    '            if next not in dist:',
    '                dist[next] = dist[word] + 1',
    '                queue.pushBack(next)',
    '    return dist[goal]  // none if unreached',
  ],
  legend: [
    ['new', T('not reached', 'не достигнуто')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current word', 'текущее слово')],
    ['alt', T('one letter away', 'на одну букву дальше')],
    ['done', T('done', 'готово')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    LEVEL_Y.forEach((y, k) => (s += text(8, y, lang === 'ru' ? movesRu(k) : movesEn(k), 'ts', 'start')));
    for (const [a, b, kind] of view.edges) {
      const [xa, la] = POS[a] ?? [0, 0];
      const [xb, lb] = POS[b] ?? [0, 0];
      const ya = LEVEL_Y[la] ?? 0;
      const yb = LEVEL_Y[lb] ?? 0;
      const arrow = kind !== 'out';
      if (la === lb) {
        const dir = xb > xa ? 1 : -1;
        s += edge(xa + (dir * NW) / 2, ya, xb - (dir * NW) / 2, yb, kind, { arrow });
      } else {
        const dir = lb > la ? 1 : -1;
        s += edge(xa, ya + (dir * NH) / 2, xb, yb - (dir * NH) / 2, kind, { arrow });
      }
    }
    for (const [w, st] of Object.entries(view.states)) {
      const [x, lvl] = POS[w] ?? [0, 0];
      s += cell(x - NW / 2, (LEVEL_Y[lvl] ?? 0) - NH / 2, NW, NH, st, w);
    }
    s += row(lang === 'ru' ? 'список' : 'list', WORDS.map((w): [string, CellState] => [w, view.states[w] ?? 'new']), LIST_Y, { x0: 108, w: 32, gap: 3 });
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QUEUE_Y, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 108, w: 32, gap: 3 });
    return svg(QUEUE_Y + 32, s);
  },
  check(fs) {
    // Brute force: relax every one-letter link until nothing improves.
    const all = [START, ...WORDS.filter((w) => w !== START)];
    const near = (a: string, b: string): boolean => a.length === b.length && [...a].filter((ch, k) => ch !== b[k]).length === 1;
    const best = new Map<string, number>([[START, 0]]);
    for (let changedAny = true; changedAny; ) {
      changedAny = false;
      for (const a of all)
        for (const b of WORDS) {
          const da = best.get(a);
          if (da === undefined || !near(a, b)) continue;
          if ((best.get(b) ?? Infinity) > da + 1) {
            best.set(b, da + 1);
            changedAny = true;
          }
        }
    }
    const last = fs.at(-1);
    const shown = last?.vars.find(([k]) => k === 'dist')?.[1] ?? '';
    const got = shown.match(new RegExp(`\\b${GOAL}: (\\d+)`))?.[1];
    const want = best.get(GOAL);
    return last?.line === 11 && Number(got) === want ? { ok: true } : { ok: false, msg: `dist[${GOAL}] ${got}, brute force ${want}` };
  },
};

export default variant;
