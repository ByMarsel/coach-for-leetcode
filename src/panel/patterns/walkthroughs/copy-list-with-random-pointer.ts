// 138. Copy List with Random Pointer, on our own example: the first pass makes a copy of every node and remembers
// it in a map, old node → new; the second pass takes every next and random of a copy from that map.
import { T, edge, node, pointer, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const VALS = [3, 8, 5, 1];
// random of each node, by index; null is none. 1 points at itself.
const RANDOM: (number | null)[] = [2, 0, null, 3];
const N = VALS.length;

type ListNode = { val: number; next: ListNode | null; random: ListNode | null };

// Where a link of a copy points: a copy node, a node of the original list (never, if the copy is right), or none.
export type Target = ['copy' | 'orig', number] | null;

type View = {
  // Which copies exist yet, and their links as set so far; undefined means the line that sets it has not run.
  made: boolean[];
  next: (Target | undefined)[];
  random: (Target | undefined)[];
  // The original node the run stands on (node), and the copy link this step has just set.
  at: number | null;
  hot: ['next' | 'random', number] | null;
  // The copy is being made (pass 1) or linked (pass 2) on this step.
  busy: number | null;
  done: boolean;
};

const prime = (v: number): string => `${v}′`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  // The original list, as real objects, so the copy can be checked against it by identity.
  const orig: ListNode[] = VALS.map((val) => ({ val, next: null, random: null }));
  orig.forEach((n, i) => {
    n.next = orig[i + 1] ?? null;
    const r = RANDOM[i];
    n.random = r === null || r === undefined ? null : (orig[r] ?? null);
  });
  const head = orig[0] ?? null;
  let copy: Map<ListNode, ListNode> | null = null;
  // Copies by the index of their original, in the order they were made.
  const copies: (ListNode | undefined)[] = orig.map(() => undefined);
  const nextSet: boolean[] = orig.map(() => false);
  const randomSet: boolean[] = orig.map(() => false);
  let cur: ListNode | null = null;
  // node is unassigned until line 2 runs; after that null means none.
  let started = false;
  let hot: View['hot'] = null;
  let busy: number | null = null;
  let done = false;

  const idx = (n: ListNode | null): number | null => (n === null ? null : orig.indexOf(n));
  const name = (n: ListNode | null): string => (n === null ? 'none' : String(n.val));
  const target = (n: ListNode | null): Target => {
    if (n === null) return null;
    const c = copies.indexOf(n);
    if (c >= 0) return ['copy', c];
    return ['orig', orig.indexOf(n)];
  };
  const vars = (): [string, string][] => [
    ['node', started ? name(cur) : '–'],
    ['copy', copy === null ? '–' : `{${[...copy].map(([o, c]) => `${o.val}: ${prime(c.val)}`).join(', ')}}`],
  ];
  const view = (): View => ({
    made: copies.map((c) => c !== undefined),
    next: copies.map((c, i) => (c && nextSet[i] ? target(c.next) : undefined)),
    random: copies.map((c, i) => (c && randomSet[i] ? target(c.random) : undefined)),
    at: idx(cur),
    hot,
    busy,
    done,
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  copy = new Map();
  push(1, 'An empty map: it will tell, for every old node, which new node is its copy', 'Пустой словарь: для каждого старого узла он будет хранить его копию');
  cur = head;
  started = true;
  push(2, `Pass 1 starts at the head: node = ${name(cur)}`, `Первый проход начинаем с головы: node = ${name(cur)}`);
  while (cur !== null) {
    const i = idx(cur) ?? 0;
    push(3, `node is ${name(cur)}, not none: it needs a copy`, `node — ${name(cur)}, не none: ему нужна копия`);
    const c: ListNode = { val: cur.val, next: null, random: null };
    copies[i] = c;
    copy.set(cur, c);
    busy = i;
    push(
      4,
      `New node ${prime(cur.val)} with the same value, no links yet: copy[${cur.val}] = ${prime(cur.val)}`,
      `Новый узел ${prime(cur.val)} с тем же значением, пока без ссылок: copy[${cur.val}] = ${prime(cur.val)}`,
    );
    busy = null;
    cur = cur.next;
    push(5, cur === null ? 'node = node.next: the list is over, node is none' : `node = node.next: on to ${name(cur)}`, cur === null ? 'node = node.next: список кончился, node — none' : `node = node.next: переходим к ${name(cur)}`);
  }
  push(
    3,
    `node is none: every node has its copy. The links wait, as a random may point to a node not copied when we passed it`,
    `node — none: копия есть у каждого узла. Ссылки ждали: random мог смотреть на узел, у которого тогда ещё не было копии`,
  );
  cur = head;
  push(6, `Pass 2, back at the head: node = ${name(cur)}`, `Второй проход, снова с головы: node = ${name(cur)}`);
  while (cur !== null) {
    const i = idx(cur) ?? 0;
    const c = copy.get(cur);
    if (!c) break;
    push(7, `node is ${name(cur)}: give ${prime(cur.val)} its links`, `node — ${name(cur)}: даём ${prime(cur.val)} его ссылки`);
    busy = i;
    c.next = cur.next === null ? null : (copy.get(cur.next) ?? null);
    nextSet[i] = true;
    hot = ['next', i];
    push(
      8,
      cur.next === null
        ? `${cur.val} is the last node: copy[none] is none, so ${prime(cur.val)}.next = none`
        : `${cur.val}.next is ${cur.next.val}, and copy[${cur.next.val}] = ${prime(cur.next.val)}: ${prime(cur.val)}.next = ${prime(cur.next.val)}`,
      cur.next === null
        ? `${cur.val} — последний узел: copy[none] — none, значит ${prime(cur.val)}.next = none`
        : `${cur.val}.next — это ${cur.next.val}, а copy[${cur.next.val}] = ${prime(cur.next.val)}: ${prime(cur.val)}.next = ${prime(cur.next.val)}`,
    );
    c.random = cur.random === null ? null : (copy.get(cur.random) ?? null);
    randomSet[i] = true;
    hot = ['random', i];
    const r = cur.random;
    push(
      9,
      r === null
        ? `${cur.val}.random is none, and so is copy[none]: ${prime(cur.val)}.random = none`
        : r === cur
          ? `${cur.val}.random is ${cur.val} itself, so the copy points at itself too: ${prime(cur.val)}.random = ${prime(r.val)}`
          : `${cur.val}.random is ${r.val}, and copy[${r.val}] = ${prime(r.val)}: ${prime(cur.val)}.random = ${prime(r.val)}`,
      r === null
        ? `${cur.val}.random — none, и copy[none] тоже none: ${prime(cur.val)}.random = none`
        : r === cur
          ? `${cur.val}.random — сам ${cur.val}, поэтому и копия смотрит на себя: ${prime(cur.val)}.random = ${prime(r.val)}`
          : `${cur.val}.random — это ${r.val}, а copy[${r.val}] = ${prime(r.val)}: ${prime(cur.val)}.random = ${prime(r.val)}`,
    );
    hot = null;
    busy = null;
    cur = cur.next;
    push(10, cur === null ? 'node = node.next: the list is over, node is none' : `node = node.next: on to ${name(cur)}`, cur === null ? 'node = node.next: список кончился, node — none' : `node = node.next: переходим к ${name(cur)}`);
  }
  push(7, 'node is none: every copy has its next and random', 'node — none: у каждой копии есть next и random');
  done = true;
  const h = head === null ? null : (copy.get(head) ?? null);
  push(
    11,
    `Return copy[${name(head)}] = ${h ? prime(h.val) : 'none'}: a new list, and none of its links leads into the old one`,
    `Возвращаем copy[${name(head)}] = ${h ? prime(h.val) : 'none'}: новый список, и ни одна его ссылка не ведёт в старый`,
  );
  return f;
}

// The drawing: the original list on top with its random links as arcs above it, the copy below with its arcs
// under it, mirrored. A link of the copy shows up on the step that sets it.
const R = 15;
const H = 34;
const Y1 = R + H + 6;
const Y2 = Y1 + 2 * R + 46;
const X = (i: number): number => 70 + i * 68;
const NONE_X = X(N) - 8;
const BOX = 18;

// A random link as an arc over (dir −1) or under (dir 1) the row, from the side of one node to another;
// a node that points at itself gets a small loop.
function arc(i: number, j: number, y: number, dir: 1 | -1, kind: EdgeKind): string {
  const top = y + dir * R;
  const mark = ` marker-end="url(#arr-${kind})"`;
  if (i === j) {
    const x = X(i);
    const c = top + dir * 30;
    return `<path class="ed-${kind}" fill="none" d="M${x - 7} ${top} C${x - 24} ${c} ${x + 24} ${c} ${x + 7} ${top + dir}"${mark}/>`;
  }
  // The arc leaves from the side facing away from its target and lands on the top of it, so two arcs sharing a node
  // nest inside each other instead of crossing.
  const dx1 = j > i ? -9 : 7;
  const dx2 = j > i ? 0 : 6;
  const x1 = X(i) + dx1;
  const x2 = X(j) + dx2;
  // Both ends sit on the circle.
  const y1 = y + dir * Math.sqrt(R * R - dx1 * dx1);
  const y2 = y + dir * (Math.sqrt(R * R - dx2 * dx2) + 1);
  const peak = Math.min(H, 12 + Math.abs(x2 - x1) / 5);
  const c = top + dir * peak * 2;
  return `<path class="ed-${kind}" fill="none" d="M${x1} ${y1.toFixed(1)} Q${(x1 + x2) / 2} ${c} ${x2} ${y2.toFixed(1)}"${mark}/>`;
}

const noneBox = (y: number): string =>
  `<g class="st-new nil"><rect x="${NONE_X - BOX}" y="${y - 9}" width="${BOX * 2}" height="18" rx="5"/><text x="${NONE_X}" y="${y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;

function render(v: View): string {
  let s = text(8, Y1, 'list', 'th', 'start') + text(8, Y2, 'copy', 'th', 'start');
  // The original: next arrows, then the random arcs.
  VALS.forEach((_, i) => {
    s += edge(X(i), Y1, i + 1 < N ? X(i + 1) : NONE_X - BOX, Y1, 'new', { r1: R, r2: i + 1 < N ? R : 0, arrow: true });
    const r = RANDOM[i];
    if (r !== null && r !== undefined) s += arc(i, r, Y1, -1, 'new');
  });
  s += noneBox(Y1);
  // The copy: only the links set so far.
  const kind = (link: 'next' | 'random', i: number): EdgeKind => (v.hot?.[0] === link && v.hot[1] === i ? 'cur' : 'tree');
  let lastNone = false;
  v.next.forEach((t, i) => {
    if (t === undefined) return;
    if (t === null) {
      lastNone = true;
      s += edge(X(i), Y2, NONE_X - BOX, Y2, kind('next', i), { r1: R, arrow: true });
    } else s += edge(X(i), Y2, X(t[1]), Y2, kind('next', i), { r1: R, r2: R, arrow: true });
  });
  if (lastNone) s += noneBox(Y2);
  v.random.forEach((t, i) => {
    if (t) s += arc(i, t[1], Y2, 1, kind('random', i));
  });
  VALS.forEach((val, i) => {
    s += node(X(i), Y1, R, !v.done && i === v.at ? 'cur' : 'new', val);
    if (!v.made[i]) return;
    const linked = v.next[i] !== undefined && v.random[i] !== undefined;
    const st: CellState = i === v.busy ? 'cur' : v.done || linked ? 'done' : 'fr';
    s += node(X(i), Y2, R, st, prime(val));
  });
  if (v.at !== null && !v.done) s += pointer(X(v.at), Y1 + R + 4, 'node');
  return svg(Y2 + R + H + 6, s, `${VALS.join(' → ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'copy-list-with-random-pointer',
  pattern: 'hash-map',
  titleRu: 'Копирование списка со случайным указателем',
  hook: T('The first pass maps each node to a new copy, the second links the copies via the map: O(n).', 'Первый проход создаёт копию каждого узла в словаре, второй связывает копии по нему, O(n).'),
  label: T('Old node → new', 'Старый узел → новый'),
  retold: T(
    `You get a linked list where every node has, besides next, a link called random to any node of the same list or to none. Make a full copy: new nodes with the same values, and every link of the copy goes to a new node, never to an old one. Our example: ${VALS.join(' → ')}, random 3 → 5, 8 → 3, 5 → none, 1 → 1 (itself).`,
    `Дан связный список: у каждого узла кроме next есть ссылка random на любой узел этого же списка или на none. Нужно сделать полную копию: новые узлы с теми же значениями, и все ссылки копии ведут на новые узлы, а не на старые. Наш пример: ${VALS.join(' → ')}, random 3 → 5, 8 → 3, 5 → none, 1 → 1 (на себя).`,
  ),
  example: T(
    `the list ${VALS.join(' → ')}; the arcs are random links. The copy is drawn below, its nodes marked ′.`,
    `список ${VALS.join(' → ')}; дуги — ссылки random. Копия нарисована снизу, её узлы помечены ′.`,
  ),
  why: {
    en: [
      'A random link may point forward, to a node whose copy does not exist yet. So the first pass only makes the copies, and the second pass links them, when every copy is there.',
      'The map from an old node to its copy is what makes each link one lookup: the copy of node.random is copy[node.random], with no search through the list.',
      'Every link of a copy is taken from the map, and the map holds only new nodes, so nothing in the copy can lead back into the old list.',
    ],
    ru: [
      'random может смотреть вперёд, на узел, у которого копии ещё нет. Поэтому первый проход только делает копии, а второй связывает их, когда все копии уже есть.',
      'Словарь «старый узел → его копия» превращает каждую ссылку в один поиск: копия node.random — это copy[node.random], искать по списку не нужно.',
      'Каждая ссылка копии берётся из словаря, а в словаре только новые узлы, поэтому из копии нельзя попасть в старый список.',
    ],
  },
  complexity: T(
    'Time O(n): two passes over the list, each lookup in the map is O(1). Memory O(n): the map holds one entry per node, besides the copy itself.',
    'Время O(n): два прохода по списку, каждый поиск в словаре — O(1). Память O(n): в словаре по записи на узел, не считая самой копии.',
  ),
  code: [
    'function copyRandomList(head):',
    '    copy = empty map  // copy[none] = none',
    '    node = head',
    '    while node is not none:',
    '        copy[node] = new node(node.val)',
    '        node = node.next',
    '    node = head',
    '    while node is not none:',
    '        copy[node].next = copy[node.next]',
    '        copy[node].random = copy[node.random]',
    '        node = node.next',
    '    return copy[head]',
  ],
  legend: [
    ['new', T('the original list', 'исходный список')],
    ['cur', T('node and its copy', 'node и его копия')],
    ['fr', T('copy, no links yet', 'копия, ещё без ссылок')],
    ['done', T('copy with its links', 'копия со ссылками')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    if (last.line !== 11) return { ok: false, msg: `ends on line ${last.line}` };
    const v = last.view;
    for (let i = 0; i < N; i++) {
      if (!v.made[i]) return { ok: false, msg: `no copy of ${VALS[i]}` };
      const wantNext: Target = i + 1 < N ? ['copy', i + 1] : null;
      const r = RANDOM[i];
      const wantRandom: Target = r === null || r === undefined ? null : ['copy', r];
      for (const [link, got, want] of [
        ['next', v.next[i], wantNext],
        ['random', v.random[i], wantRandom],
      ] as const) {
        if (got === undefined) return { ok: false, msg: `${VALS[i]}′.${link} is never set` };
        if (got?.[0] === 'orig') return { ok: false, msg: `${VALS[i]}′.${link} points into the original list` };
        if (JSON.stringify(got) !== JSON.stringify(want)) return { ok: false, msg: `${VALS[i]}′.${link} = ${JSON.stringify(got)}, want ${JSON.stringify(want)}` };
      }
    }
    return { ok: true };
  },
};

export default walkthrough;
