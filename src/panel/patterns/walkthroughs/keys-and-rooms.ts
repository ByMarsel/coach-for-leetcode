// 841. Keys and Rooms, on our own example: rooms are vertices and the keys inside a room are its edges, so BFS from
// room 0 opens every room it can. Rooms 2 and 4 hold each other's keys, but no room BFS reaches has a key to either.
import { T, edge, node, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

// ROOMS[i] are the keys lying in room i.
const ROOMS = [[1, 3], [3, 0], [4], [], [2]];
const N = ROOMS.length;
const R = 15;
const NY = 40;
const POS: [number, number][] = [
  [40, NY],
  [110, NY],
  [260, NY],
  [180, NY],
  [330, NY],
];
// How much each key arrow bends, so the two arrows between a pair of rooms and the long one over room 1 stay apart.
const BEND: Record<string, number> = { '0-1': -14, '1-0': -14, '0-3': -50, '1-3': 0, '2-4': -14, '4-2': -14 };
const QY = 108;

type View = {
  states: CellState[];
  // The key arrows by "room-key": what each one looks like now.
  keys: Record<string, EdgeKind>;
  queue: number[];
};

const ruRooms = (n: number): string => (n % 10 === 1 && n % 100 !== 11 ? 'комната' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'комнаты' : 'комнат');
const list = (xs: readonly number[]): string => xs.join(', ');
// [2, 4] → «2 and 4», [1, 2, 4] → «1, 2 and 4».
const both = (xs: readonly number[], and: string): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}` : list(xs));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const searched = new Set<number>();
  const opened = new Set<string>();
  let visited: Set<number> | null = null;
  let queue: number[] | null = null;
  let room: number | null = null;
  let key: number | null = null;
  let end = false;
  const vars = (): [string, string][] => [
    ['visited', show(visited)],
    ['queue', show(queue)],
    ['room', show(room)],
    ['key', show(key)],
  ];
  const view = (): View => {
    const states = ROOMS.map((_, i): CellState => {
      if (i === room && !end) return 'cur';
      if (searched.has(i)) return 'done';
      if (visited?.has(i)) return 'fr';
      return end ? 'out' : 'new';
    });
    const keys: Record<string, EdgeKind> = {};
    ROOMS.forEach((ks, i) => ks.forEach((k) => (keys[`${i}-${k}`] = opened.has(`${i}-${k}`) ? 'tree' : 'new')));
    if (room !== null && key !== null && !end) keys[`${room}-${key}`] = 'cur';
    return { states, keys, queue: [...(queue ?? [])] };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  visited = new Set([0]);
  push(1, 'Room 0 is open from the start: visited = {0}', 'Комната 0 открыта с самого начала: visited = {0}');
  queue = [0];
  push(2, 'Put room 0 in the queue', 'Кладём комнату 0 в очередь');
  for (;;) {
    if (room !== null) searched.add(room);
    key = null;
    if (!queue.length) {
      push(3, 'The queue is empty: no more keys to use', 'Очередь пуста: ключей, которые можно применить, больше нет');
      break;
    }
    push(3, `The queue is not empty: ${show(queue)}`, `Очередь не пуста: ${show(queue)}`);
    const head = queue.shift();
    if (head === undefined) break;
    room = head;
    const ks = ROOMS[room] ?? [];
    push(
      4,
      ks.length ? `Enter room ${room}: it holds the keys ${list(ks)}` : `Enter room ${room}: there are no keys in it`,
      ks.length ? `Входим в комнату ${room}: в ней ключи ${list(ks)}` : `Входим в комнату ${room}: ключей в ней нет`,
    );
    for (const k of ks) {
      key = k;
      push(5, `Take the key to room ${k}`, `Берём ключ от комнаты ${k}`);
      if (visited.has(k)) {
        const why = searched.has(k) || k === room
          ? T('it is open and already searched', 'она открыта и уже обыскана')
          : T('its key was found earlier', 'ключ от неё нашли раньше');
        push(6, `Room ${k} is already in visited: ${why.en}. Skip`, `Комната ${k} уже в visited: ${why.ru}. Пропускаем`);
        continue;
      }
      push(6, `Room ${k} is not in visited yet`, `Комнаты ${k} ещё нет в visited`);
      visited.add(k);
      opened.add(`${room}-${k}`);
      push(7, `Mark room ${k}: its key is found, so it can be opened`, `Отмечаем комнату ${k}: ключ от неё найден, её можно открыть`);
      queue.push(k);
      push(8, `Put room ${k} at the back of the queue`, `Кладём комнату ${k} в конец очереди`);
    }
  }
  end = true;
  const locked = ROOMS.map((_, i) => i).filter((i) => !visited?.has(i));
  const ok = visited.size === N;
  push(
    9,
    ok
      ? `${visited.size} of ${N} rooms are open: return true`
      : `${visited.size} of ${N} rooms open: return false. Rooms ${both(locked, 'and')} hold each other's keys, and no open room has a key to them`,
    ok
      ? `Открыто ${visited.size} ${ruRooms(visited.size)} из ${N}: возвращаем true`
      : `Открыто ${visited.size} ${ruRooms(visited.size)} из ${N}: возвращаем false. В комнатах ${both(locked, 'и')} ключи друг от друга, а ключа к ним нет ни в одной открытой`,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'keys-and-rooms',
  pattern: 'bfs',
  titleRu: 'Ключи и комнаты',
  hook: T('Keys are edges between rooms, so BFS from room 0 opens all it can reach: O(n + k).', 'Ключи — рёбра между комнатами, и BFS из комнаты 0 открывает всё, до чего дотянется, — O(n + k).'),
  retold: T(
    `There are n locked rooms numbered from 0, and only room 0 is open. Each room has some keys lying in it, each opening one room. Find out whether you can get into every room. Our example: the keys in rooms 0 to ${N - 1} are ${ROOMS.map((ks) => `[${list(ks)}]`).join(', ')} — the answer is false.`,
    `Есть n запертых комнат с номерами от 0, открыта только комната 0. В каждой комнате лежат ключи, каждый открывает одну комнату. Нужно понять, получится ли попасть во все комнаты. Наш пример: в комнатах от 0 до ${N - 1} лежат ключи ${ROOMS.map((ks) => `[${list(ks)}]`).join(', ')} — ответ false.`,
  ),
  example: T(
    `find out whether every room opens when the rooms hold the keys ${ROOMS.map((ks) => `[${list(ks)}]`).join(', ')}.`,
    `понять, откроются ли все комнаты, если в них лежат ключи ${ROOMS.map((ks) => `[${list(ks)}]`).join(', ')}.`,
  ),
  why: {
    en: [
      'A key is an edge from the room it lies in to the room it opens, so the rooms you can get into are exactly the ones reachable from room 0.',
      'A room is marked as soon as its key is found, so each room is queued and searched once, however many keys to it there are.',
      'When the queue runs dry, every key in every opened room has been tried; any room still unmarked has no key in reach.',
    ],
    ru: [
      'Ключ — это ребро из комнаты, где он лежит, в комнату, которую он открывает, поэтому попасть можно ровно в те комнаты, до которых есть путь из комнаты 0.',
      'Комнату отмечаем, как только нашли ключ от неё, поэтому каждая комната попадает в очередь и обыскивается один раз, сколько бы ключей от неё ни было.',
      'Когда очередь опустела, все ключи во всех открытых комнатах уже испробованы; неотмеченная комната — та, ключа от которой не достать.',
    ],
  },
  complexity: T(
    'Time O(n + k), where k is the number of keys: each room is searched once and each key is looked at once. Memory O(n) for visited and the queue.',
    'Время O(n + k), где k — число ключей: каждую комнату обыскиваем один раз и на каждый ключ смотрим один раз. Память O(n) на visited и очередь.',
  ),
  code: [
    'function canVisitAllRooms(rooms):',
    '    visited = {0}',
    '    queue = [0]',
    '    while queue is not empty:',
    '        room = queue.popFront()',
    '        for key in rooms[room]:',
    '            if key not in visited:',
    '                visited.add(key)',
    '                queue.pushBack(key)',
    '    return visited.size == rooms.size',
  ],
  legend: [
    ['new', T('locked, no key yet', 'заперта, ключа пока нет')],
    ['fr', T('key found, in the queue', 'ключ найден, в очереди')],
    ['cur', T('room being searched', 'комнату обыскиваем')],
    ['done', T('searched', 'обыскана')],
    ['out', T('never opened', 'так и не открыли')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    ROOMS.forEach((ks, i) =>
      ks.forEach((k) => {
        const [x1, y1] = POS[i] ?? [0, 0];
        const [x2, y2] = POS[k] ?? [0, 0];
        s += edge(x1, y1, x2, y2, view.keys[`${i}-${k}`] ?? 'new', { r1: R, r2: R, arrow: true, curve: BEND[`${i}-${k}`] ?? 0 });
      }),
    );
    ROOMS.forEach((ks, i) => {
      const [x, y] = POS[i] ?? [0, 0];
      s += node(x, y, R, view.states[i] ?? 'new', i);
      // Two short lines, so the labels of rooms 70px apart never run into each other.
      s += text(x, y + R + 14, lang === 'ru' ? 'ключи' : 'keys', 'ts');
      s += text(x, y + R + 28, ks.length ? list(ks) : '—', 'ts');
    });
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QY, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128 });
    return svg(QY + 38, s, ROOMS.map((ks) => `[${list(ks)}]`).join(', '));
  },
  check(fs) {
    // Brute force: depth-first search from room 0 through every key.
    const reach = new Set<number>();
    const dfs = (i: number): void => {
      if (reach.has(i)) return;
      reach.add(i);
      for (const k of ROOMS[i] ?? []) dfs(k);
    };
    dfs(0);
    const want = reach.size === N;
    const last = fs.at(-1);
    if (!last || last.line !== 9) return { ok: false, msg: 'the run does not end on the return' };
    const shown = last.vars.find(([k]) => k === 'visited')?.[1] ?? '';
    const got = shown.replace(/[{}]/g, '').split(', ').filter(Boolean).map(Number);
    const sameRooms = got.length === reach.size && got.every((i) => reach.has(i));
    const said = /return (true|false)/.exec(last.cap.en)?.[1] === String(want);
    return sameRooms && said ? { ok: true } : { ok: false, msg: `visited ${shown}, brute force reaches ${[...reach].join(', ')}` };
  },
};

export default walkthrough;
