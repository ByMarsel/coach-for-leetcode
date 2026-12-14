// 146. LRU Cache, on our own calls: a map finds a key's node, and a doubly linked list between two dummies, head and
// tail, keeps the nodes from most to least recently used. Updating 4 moves it to the front, so 9 pushes out 7, not 4.
import { T, cell, row, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, labelBox, link, tags } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const CAPACITY = 2;
type Call = ['put', number, number] | ['get', number];
const CALLS: Call[] = [
  ['put', 4, 40],
  ['put', 7, 70],
  ['put', 4, 45],
  ['put', 9, 90],
  ['get', 7],
  ['get', 4],
];
const HEAD = 0;
const TAIL = 1;
const Y_MAP = 8;
const Y_UP = 96;
const Y = 166;
const HALF = 22;

type View = {
  key: (number | null)[];
  val: (number | null)[];
  prev: (number | null)[];
  next: (number | null)[];
  // Nodes drawn: head and tail once made, and every entry until it is dropped.
  shown: number[];
  out: number[];
  mapKeys: number[];
  // The key the call works with, and whether it is in the map.
  key0: number | null;
  node: number | null;
  hot: [number, 'next' | 'prev'][];
  made: boolean;
  linked: boolean;
  returned: number[];
};

// What the calls must return, and the keys from most to least recently used at the end, by a plain simulation.
const brute = (): { returned: number[]; order: number[] } => {
  const m = new Map<number, number>();
  const returned: number[] = [];
  for (const c of CALLS) {
    if (c[0] === 'get') {
      const v = m.get(c[1]);
      if (v === undefined) returned.push(-1);
      else {
        m.delete(c[1]);
        m.set(c[1], v);
        returned.push(v);
      }
    } else {
      m.delete(c[1]);
      m.set(c[1], c[2]);
      if (m.size > CAPACITY) m.delete(m.keys().next().value as number);
    }
  }
  return { returned, order: [...m.keys()].reverse() };
};

const label = (k: number | null | undefined, v: number | null | undefined): string => `${k}:${v}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const key: (number | null)[] = [null, null];
  const val: (number | null)[] = [null, null];
  const prev: (number | null)[] = [null, null];
  const next: (number | null)[] = [null, null];
  const shown: number[] = [];
  const out: number[] = [];
  const map = new Map<number, number>();
  const returned: number[] = [];
  let made = false;
  let linked = false;
  let k0: number | null = null;
  let node: number | null = null;
  let mapMade = false;
  const name = (id: number | null): string => (id === null ? '–' : id === HEAD ? 'head' : id === TAIL ? 'tail' : label(key[id], val[id]));
  const push = (line: number, en: string, ru: string, hot: [number, 'next' | 'prev'][] = []): void => {
    f.push({
      line,
      vars: [
        ['key', k0 === null ? '–' : String(k0)],
        ['node', name(node)],
        ['map', mapMade ? `{${[...map.keys()].join(', ')}}` : '–'],
      ],
      cap: T(en, ru),
      view: {
        key: [...key],
        val: [...val],
        prev: [...prev],
        next: [...next],
        shown: [...shown],
        out: [...out],
        mapKeys: [...map.keys()],
        key0: k0,
        node,
        hot,
        made,
        linked,
        returned: [...returned],
      },
    });
  };
  const unlink = (id: number): void => {
    const p = prev[id] ?? HEAD;
    const n = next[id] ?? TAIL;
    next[p] = n;
    push(
      22,
      `node.prev.next = node.next: ${name(p)} now skips ${name(id)} and points to ${name(n)}`,
      `node.prev.next = node.next: ${name(p)} теперь минует ${name(id)} и указывает на ${name(n)}`,
      [[p, 'next']],
    );
    prev[n] = p;
    push(
      23,
      `node.next.prev = node.prev: ${name(n)} points back to ${name(p)}. ${name(id)} is out of the list`,
      `node.next.prev = node.prev: ${name(n)} указывает назад на ${name(p)}. ${name(id)} вне списка`,
      [[n, 'prev']],
    );
  };
  const addFront = (id: number): void => {
    const first = next[HEAD] ?? TAIL;
    prev[id] = HEAD;
    next[id] = first;
    push(
      25,
      `node.prev = head, node.next = ${name(first)}: ${name(id)} points to both sides of the front slot`,
      `node.prev = head, node.next = ${name(first)}: ${name(id)} указывает на обе стороны места в начале`,
      [
        [id, 'prev'],
        [id, 'next'],
      ],
    );
    prev[first] = id;
    next[HEAD] = id;
    push(
      26,
      `${name(first)}.prev = node, head.next = node: ${name(id)} is first, the most recently used`,
      `${name(first)}.prev = node, head.next = node: ${name(id)} первый, самый свежий`,
      [
        [first, 'prev'],
        [HEAD, 'next'],
      ],
    );
  };

  push(1, `LRUCache(${CAPACITY}): a cache for at most ${CAPACITY} keys`, `LRUCache(${CAPACITY}): кэш не больше чем на ${CAPACITY} ключа`);
  mapMade = true;
  push(2, 'An empty map: it will find the node of any key in one step', 'Пустой словарь: он за один шаг найдёт узел любого ключа');
  made = true;
  shown.push(HEAD, TAIL);
  push(3, 'Two dummy nodes, head and tail: the real nodes will always sit between them', 'Два фиктивных узла, head и tail: настоящие узлы всегда будут между ними');
  next[HEAD] = TAIL;
  prev[TAIL] = HEAD;
  linked = true;
  push(
    4,
    'head.next = tail, tail.prev = head: an empty list. Fresh nodes go in after head, old ones are taken from before tail',
    'head.next = tail, tail.prev = head: пустой список. Свежие узлы встают после head, старые берём перед tail',
    [
      [HEAD, 'next'],
      [TAIL, 'prev'],
    ],
  );

  for (const c of CALLS) {
    out.length = 0;
    k0 = c[1];
    node = null;
    if (c[0] === 'put') {
      const [, k, v] = c;
      push(12, `put(${k}, ${v})`, `put(${k}, ${v})`);
      const old = map.get(k);
      if (old !== undefined) {
        node = old;
        push(
          13,
          `${k} is already in the map: take its old node ${name(old)} out of the list first`,
          `${k} уже есть в словаре: сначала убираем из списка его старый узел ${name(old)}`,
        );
        unlink(old);
        out.push(old);
      } else push(13, `${k} is not in the map yet`, `${k} в словаре ещё нет`);
      const id = key.length;
      key.push(k);
      val.push(v);
      prev.push(null);
      next.push(null);
      shown.push(id);
      node = id;
      push(14, `A new node ${name(id)}, not in the list yet`, `Новый узел ${name(id)}, пока вне списка`);
      map.set(k, id);
      if (old !== undefined) shown.splice(shown.indexOf(old), 1);
      push(
        15,
        old !== undefined ? `map[${k}] = node: the map now leads to ${name(id)}, and the old ${name(old)} is gone` : `map[${k}] = node`,
        old !== undefined ? `map[${k}] = node: словарь теперь ведёт к ${name(id)}, а старый ${name(old)} забыт` : `map[${k}] = node`,
      );
      out.length = 0;
      push(16, `Put ${name(id)} at the front`, `Ставим ${name(id)} в начало`);
      addFront(id);
      if (map.size > CAPACITY) {
        push(17, `${map.size} keys, more than ${CAPACITY}: one has to go`, `${map.size} ключа, больше ${CAPACITY}: один должен уйти`);
        node = prev[TAIL] ?? null;
        push(
          18,
          `node = tail.prev, ${name(node)}: the least recently used. Not 4, though 4 was put first: the update made it fresh`,
          `node = tail.prev, ${name(node)}: давнее всех использованный. Не 4, хотя 4 положили первым: обновление сделало его свежим`,
        );
        push(19, `Take ${name(node)} out of the list`, `Убираем ${name(node)} из списка`);
        const lru = node ?? TAIL;
        unlink(lru);
        map.delete(key[lru] ?? -1);
        out.push(lru);
        push(20, `Remove ${key[lru]} from the map too: the cache holds ${[...map.keys()].join(' and ')}`, `Удаляем ${key[lru]} и из словаря: в кэше ${[...map.keys()].join(' и ')}`);
        shown.splice(shown.indexOf(lru), 1);
      } else push(17, `${map.size} key${map.size === 1 ? '' : 's'}, not more than ${CAPACITY}: nothing to drop`, `${map.size} ${map.size === 1 ? 'ключ' : 'ключа'}, не больше ${CAPACITY}: выбрасывать нечего`);
    } else {
      const [, k] = c;
      push(5, `get(${k})`, `get(${k})`);
      const id = map.get(k);
      if (id === undefined) {
        push(6, `${k} is not in the map`, `${k} нет в словаре`);
        returned.push(-1);
        push(7, `Return -1: ${k} was pushed out of the cache`, `Возвращаем -1: ${k} вытеснили из кэша`);
        continue;
      }
      push(6, `${k} is in the map`, `${k} есть в словаре`);
      node = id;
      push(8, `node = map[${k}], ${name(id)}: found without walking the list`, `node = map[${k}], ${name(id)}: нашли, не проходя по списку`);
      push(9, `It was just used: take it out of its place`, `Его только что использовали: вынимаем с его места`);
      unlink(id);
      push(10, 'and put it at the front', 'и ставим в начало');
      addFront(id);
      returned.push(val[id] ?? NaN);
      push(11, `Return ${val[id]}, the value from put(${k}, ${val[id]})`, `Возвращаем ${val[id]}, значение из put(${k}, ${val[id]})`);
    }
  }
  return f;
}

function render(view: View): string {
  let s = row('map', view.mapKeys.map((k) => [k, k === view.key0 ? 'cur' : 'fr'] as [number, CellState]), Y_MAP);
  s += text(352, Y_MAP + 15, `capacity ${CAPACITY}`, 'ts', 'end');
  if (!view.made) return svg(Y + 50, s);
  // The list from head: the nodes it runs through sit on the row, evenly; any other shown node is lifted over it.
  const chain: number[] = [];
  if (view.linked) for (let i = view.next[HEAD] ?? null; i !== null && i !== TAIL && chain.length < 10; i = view.next[i] ?? null) chain.push(i);
  const pos = new Map<number, Spot>();
  pos.set(HEAD, boxAt(30, Y, HALF, 12));
  pos.set(TAIL, boxAt(330, Y, HALF, 12));
  chain.forEach((id, k) => pos.set(id, boxAt(30 + ((k + 1) * 300) / (chain.length + 1), Y, HALF, 14)));
  for (const id of view.shown) {
    if (pos.has(id)) continue;
    const p = view.prev[id];
    const n = view.next[id];
    const a = p !== null && p !== undefined ? pos.get(p) : pos.get(HEAD);
    const b = n !== null && n !== undefined ? pos.get(n) : pos.get(chain[0] ?? TAIL);
    pos.set(id, boxAt(((a?.x ?? 30) + (b?.x ?? 330)) / 2, Y_UP, HALF, 14));
  }
  const isHot = (id: number, dir: 'next' | 'prev'): boolean => view.hot.some(([i, d]) => i === id && d === dir);
  for (const id of view.shown) {
    const from = pos.get(id);
    if (!from) continue;
    const gone = view.out.includes(id);
    for (const dir of ['next', 'prev'] as const) {
      const to = view[dir][id];
      const at = to === null || to === undefined ? undefined : pos.get(to);
      if (!at) continue;
      const kind: EdgeKind = isHot(id, dir) ? 'cur' : gone ? 'out' : dir === 'next' ? 'tree' : 'new';
      // Two neighbours on the row: next bows up, prev bows down, so both arrows show.
      s += link(from, at, kind, from.y === at.y ? -8 : 0);
    }
  }
  for (const id of [HEAD, TAIL]) {
    const at = pos.get(id);
    if (at) s += labelBox(at, 'new', id === HEAD ? 'head' : 'tail');
  }
  for (const id of view.shown) {
    if (id === HEAD || id === TAIL) continue;
    const at = pos.get(id);
    if (!at) continue;
    const st: CellState = view.out.includes(id) ? 'out' : id === view.node ? 'cur' : at.y === Y ? 'done' : 'fr';
    s += cell(at.x - HALF, at.y - 14, HALF * 2, 28, st, label(view.key[id], view.val[id]));
  }
  const list: Tag[] = [];
  const at = view.node === null ? undefined : pos.get(view.node);
  if (at && view.shown.includes(view.node ?? -1)) list.push({ at, name: 'node', up: at.y !== Y });
  s += tags(list);
  return svg(Y + 50, s, 'LRU cache');
}

const walkthrough: Walkthrough<View> = {
  slug: 'lru-cache',
  pattern: 'linked-list',
  titleRu: 'Кэш LRU',
  hook: T('A map finds the node and a doubly linked list keeps the order of use, so get and put are O(1).', 'Карта находит узел, двусвязный список хранит порядок использования, и get и put работают за O(1).'),
  retold: T(
    `Design a cache for at most capacity keys. get(key) returns the key's value, or -1 if it is not there. put(key, value) adds the key or replaces its value; if that makes too many keys, the key used longest ago is dropped. Both have to run in O(1). Our calls, capacity ${CAPACITY}: put(4, 40), put(7, 70), put(4, 45), put(9, 90), get(7), get(4) — get(7) returns -1, get(4) returns 45.`,
    `Нужно сделать кэш не больше чем на capacity ключей. get(key) возвращает значение ключа или -1, если его нет. put(key, value) добавляет ключ или меняет его значение; если ключей стало слишком много, выбрасывается тот, которым пользовались давнее всех. Обе операции должны работать за O(1). Наши вызовы, capacity ${CAPACITY}: put(4, 40), put(7, 70), put(4, 45), put(9, 90), get(7), get(4) — get(7) вернёт -1, get(4) вернёт 45.`,
  ),
  example: T(
    `capacity ${CAPACITY}; put(4, 40), put(7, 70), put(4, 45), put(9, 90), get(7), get(4). A node shows key:value.`,
    `capacity ${CAPACITY}; put(4, 40), put(7, 70), put(4, 45), put(9, 90), get(7), get(4). Узел показан как ключ:значение.`,
  ),
  why: {
    en: [
      'The list is kept in order of use: every get and put moves its node right after head, so the node right before tail is always the one used longest ago.',
      'The map gives a key\'s node in one step, and prev links let a node be taken out of the middle with two assignments. Nothing is searched, so get and put are O(1).',
      'head and tail are dummies: a node always has neighbours on both sides, so taking out the only node or adding to an empty list needs no special case.',
    ],
    ru: [
      'Список держится в порядке использования: каждый get и put переносит свой узел сразу за head, поэтому узел прямо перед tail — всегда тот, которым пользовались давнее всех.',
      'Словарь даёт узел ключа за один шаг, а ссылки prev позволяют вынуть узел из середины двумя присваиваниями. Ничего не ищем, поэтому get и put — O(1).',
      'head и tail — фиктивные узлы: у узла всегда есть соседи с обеих сторон, поэтому вынуть единственный узел или вставить в пустой список можно без отдельного случая.',
    ],
  },
  complexity: T(
    'Time O(1) per get and put: one map lookup and a fixed number of links. Memory O(capacity): a node and a map entry per key.',
    'Время O(1) на get и put: одно обращение к словарю и несколько ссылок. Память O(capacity): узел и запись в словаре на каждый ключ.',
  ),
  code: [
    'class LRUCache:',
    '    function init(capacity):',
    '        map = empty map  // key → node',
    '        head = new node; tail = new node',
    '        head.next = tail; tail.prev = head',
    '    function get(key):',
    '        if key not in map:',
    '            return -1',
    '        node = map[key]',
    '        unlink(node)',
    '        addFront(node)',
    '        return node.val',
    '    function put(key, val):',
    '        if key in map: unlink(map[key])',
    '        node = new node(key, val)',
    '        map[key] = node',
    '        addFront(node)',
    '        if len(map) > capacity:',
    '            node = tail.prev',
    '            unlink(node)',
    '            remove node.key from map',
    '    function unlink(node):',
    '        node.prev.next = node.next',
    '        node.next.prev = node.prev',
    '    function addFront(node):',
    '        node.prev = head; node.next = head.next',
    '        head.next.prev = node; head.next = node',
  ],
  legend: [
    ['done', T('in the list', 'в списке')],
    ['cur', T('node', 'node')],
    ['fr', T('out of the list for now', 'пока вне списка')],
    ['out', T('dropped', 'выброшен')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const v = last.view;
    const order: number[] = [];
    for (let i = v.next[HEAD] ?? null; i !== null && i !== TAIL && order.length < 10; i = v.next[i] ?? null) order.push(v.key[i] ?? NaN);
    const back: number[] = [];
    for (let i = v.prev[TAIL] ?? null; i !== null && i !== HEAD && back.length < 10; i = v.prev[i] ?? null) back.push(v.key[i] ?? NaN);
    const want = brute();
    if (v.returned.join() !== want.returned.join()) return { ok: false, msg: `returned ${v.returned.join(', ')}, brute force ${want.returned.join(', ')}` };
    if (order.join() !== want.order.join()) return { ok: false, msg: `order ${order.join(', ')}, brute force ${want.order.join(', ')}` };
    if ([...back].reverse().join() !== order.join()) return { ok: false, msg: 'prev links disagree with next links' };
    return { ok: true };
  },
};

export default walkthrough;
