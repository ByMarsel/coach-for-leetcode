// 25. Reverse Nodes in k-Group, on our own example: end first counts k nodes ahead of before; only a whole group is
// reversed, with the card's loop, and sewn back. The last two nodes are fewer than k, so they are never touched.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, chainOrder, circle, circleAt, labelBox, link, noneBox, tags, walk } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const VALS = [4, 1, 7, 3, 9, 2, 8, 5];
const K = 3;
const N = VALS.length;
const DUMMY = N;
const R = 13;
const Y = 62;
const SLOT = (k: number): number => 66 + k * 39;
const DUMMY_SPOT = boxAt(22, Y, 20);

type View = {
  next: (number | null)[];
  order: number[];
  phase: 'count' | 'flip' | 'end';
  before: number | null;
  end: number | null;
  first: number | null;
  prev: number | null;
  cur: number | null;
  nxt: number | null;
  counted: number[];
  turned: number[];
  done: number[];
  hot: number | null;
};

const want = (): number[] => {
  const out: number[] = [];
  let i = 0;
  for (; i + K <= N; i += K) out.push(...VALS.slice(i, i + K).reverse());
  return [...out, ...VALS.slice(i)];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i + 1 < N ? i + 1 : null));
  next.push(0);
  let order = VALS.map((_, i) => i);
  let before: number | null = null;
  let end: number | null = null;
  let first: number | null = null;
  let prev: number | null = null;
  let cur: number | null = null;
  let nxt: number | null = null;
  // Which variables have had their line run: until then they show '–'; after it null is none.
  const set = new Set<string>();
  let phase: View['phase'] = 'count';
  const counted: number[] = [];
  const turned: number[] = [];
  const done: number[] = [];
  const name = (i: number | null): string => (i === null ? 'none' : i === DUMMY ? 'dummy' : String(VALS[i]));
  const v = (k: string, i: number | null): [string, string] => [k, set.has(k) ? name(i) : '–'];
  const push = (line: number, en: string, ru: string, hot: number | null = null): void => {
    order = chainOrder(next, next[DUMMY] ?? null, order);
    f.push({
      line,
      vars: [v('before', before), v('end', end), v('first', first), v('prev', prev), v('cur', cur), v('next', nxt)],
      cap: T(en, ru),
      view: {
        next: [...next],
        order: [...order],
        phase,
        before,
        end,
        first,
        prev,
        cur,
        nxt,
        counted: [...counted],
        turned: [...turned],
        done: [...done],
        hot,
      },
    });
  };

  push(1, 'A dummy node in front of the head: the first group gets a node before it too', 'Фиктивный узел перед головой: у первой группы тоже есть узел перед ней');
  before = DUMMY;
  set.add('before');
  push(2, 'before = dummy: the node in front of the next group', 'before = dummy: узел перед следующей группой');
  let group = 0;
  for (;;) {
    phase = 'count';
    counted.length = 0;
    push(3, group === 0 ? 'Look for a group' : 'Look for the next group', group === 0 ? 'Ищем группу' : 'Ищем следующую группу');
    end = before;
    set.add('end');
    push(4, `end = before: count ${K} nodes ahead before changing anything`, `end = before: отсчитываем ${K} узла вперёд, прежде чем что-то менять`);
    let whole = true;
    for (let s = 0; s < K; s++) {
      push(5, `Step ${s + 1} of ${K}`, `Шаг ${s + 1} из ${K}`);
      end = end === null ? null : (next[end] ?? null);
      if (end !== null) counted.push(end);
      push(6, `end = end.next, ${name(end)}`, `end = end.next, ${name(end)}`);
      if (end === null) {
        push(
          7,
          `end is none after ${s + 1} step${s === 0 ? '' : 's'}: only ${s} node${s === 1 ? '' : 's'} left, fewer than k = ${K}`,
          `end стал none на шаге ${s + 1}: осталось только ${s} ${s === 1 ? 'узел' : 'узла'}, меньше k = ${K}`,
        );
        whole = false;
        break;
      }
      push(7, `end is ${name(end)}, not none`, `end — ${name(end)}, не none`);
    }
    if (!whole) break;
    phase = 'flip';
    first = before === null ? null : (next[before] ?? null);
    set.add('first');
    push(
      9,
      `${K} nodes, ${counted.map((i) => name(i)).join(', ')}: a whole group. first = ${name(first)}, it will end up last`,
      `${K} узла, ${counted.map((i) => name(i)).join(', ')}: целая группа. first = ${name(first)}, он окажется последним`,
    );
    prev = null;
    set.add('prev');
    push(10, 'prev = none: the reversed group is empty', 'prev = none: развёрнутая группа пуста');
    cur = first;
    set.add('cur');
    push(11, `cur = first, ${name(cur)}`, `cur = first, ${name(cur)}`);
    for (let t = 0; t < K; t++) {
      push(12, `Node ${t + 1} of the ${K} in the group`, `Узел ${t + 1} из ${K} в группе`);
      const c: number = cur ?? 0;
      nxt = next[c] ?? null;
      set.add('next');
      push(13, `next = ${name(nxt)}: save the rest`, `next = ${name(nxt)}: запоминаем остаток`);
      next[c] = prev;
      turned.push(c);
      push(
        14,
        prev === null
          ? `cur.next = none: ${name(c)} is cut off from ${name(nxt)}; ${name(before)} still points at it`
          : `cur.next = prev: ${name(c)} now points back to ${name(prev)}`,
        prev === null
          ? `cur.next = none: ${name(c)} отцеплен от ${name(nxt)}; ${name(before)} всё ещё указывает на него`
          : `cur.next = prev: теперь ${name(c)} указывает назад, на ${name(prev)}`,
        c,
      );
      prev = c;
      push(15, `prev = ${name(prev)}`, `prev = ${name(prev)}`);
      cur = nxt;
      push(16, `cur = next, ${name(cur)}`, `cur = next, ${name(cur)}`);
    }
    const b: number = before ?? DUMMY;
    next[b] = prev;
    done.push(...turned);
    turned.length = 0;
    push(
      17,
      b === DUMMY
        ? `before.next = prev: dummy → ${name(prev)}, the group's new first node. The drawing follows the list`
        : `before.next = prev: ${name(b)} → ${name(prev)}. The last node of the previous group leads into this one, reversed`,
      b === DUMMY
        ? `before.next = prev: dummy → ${name(prev)}, новый первый узел группы. Рисунок идёт по списку`
        : `before.next = prev: ${name(b)} → ${name(prev)}. Последний узел прошлой группы ведёт в эту, уже развёрнутую`,
      b,
    );
    const fs: number = first ?? 0;
    next[fs] = cur;
    push(
      18,
      `first.next = cur: ${name(fs)}, now last in its group, points to ${name(cur)}, where the rest of the list starts`,
      `first.next = cur: ${name(fs)}, теперь последний в своей группе, указывает на ${name(cur)} — начало остатка списка`,
      fs,
    );
    before = first;
    push(19, `before = first, ${name(before)}: it stands in front of the next group`, `before = first, ${name(before)}: он стоит перед следующей группой`);
    group++;
  }
  phase = 'end';
  const got = walk(next, next[DUMMY] ?? null, VALS);
  push(
    8,
    `Return dummy.next: ${got.join(' → ')}. The last ${N % K} nodes were counted but never touched`,
    `Возвращаем dummy.next: ${got.join(' → ')}. Последние ${N % K} узла посчитали, но не трогали`,
  );
  return f;
}

function render(view: View): string {
  let s = '';
  const slot = new Map(view.order.map((id, k) => [id, k]));
  const spot = (id: number): Spot => (id === DUMMY ? DUMMY_SPOT : circleAt(SLOT(slot.get(id) ?? 0), Y, R));
  const nones: string[] = [];
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : view.done.includes(i) || view.turned.includes(i) ? 'tree' : 'new';
    if (j === null) {
      // A node that points to none gets a none right over it: the list's last node, or a group's first while it is cut off.
      const at = boxAt(spot(i).x, Y - 44, 18, 9);
      s += link(spot(i), at, kind);
      nones.push(noneBox(at.x, at.y));
      return;
    }
    s += link(spot(i), spot(j), kind);
  });
  s += nones.join('');
  s += labelBox(DUMMY_SPOT, view.phase === 'end' ? 'out' : view.before === DUMMY ? 'fr' : 'new', 'dummy');
  VALS.forEach((val, i) => {
    let st: CellState = 'new';
    if (view.phase === 'end') st = view.done.includes(i) ? 'done' : 'new';
    else if (i === view.cur && view.phase === 'flip') st = 'cur';
    else if (view.turned.includes(i)) st = 'done';
    else if (i === view.nxt && view.phase === 'flip') st = 'alt';
    else if (i === view.before) st = 'fr';
    else if (view.phase === 'count' && view.counted.includes(i)) st = 'alt';
    else if (view.done.includes(i)) st = 'done';
    s += circle(spot(i), st, val);
  });
  const list: Tag[] = [];
  const add = (id: number | null, nm: string): void => {
    if (id !== null) list.push({ at: spot(id), name: nm });
  };
  if (view.phase !== 'end') add(view.before, 'before');
  if (view.phase === 'count') add(view.end, 'end');
  if (view.phase === 'flip') {
    if (view.first !== view.before) add(view.first, 'first');
    add(view.prev, 'prev');
    add(view.cur, 'cur');
    if (view.nxt !== view.cur) add(view.nxt, 'next');
  }
  s += tags(list);
  return svg(Y + 58, s, `${VALS.join(' → ')}, k = ${K}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'reverse-nodes-in-k-group',
  pattern: 'linked-list',
  titleRu: 'Обращение узлов списка группами по k',
  hook: T('Count k nodes ahead first, reverse only a whole group and sew it back; the tail stays: O(n).', 'Сначала отсчитываем k узлов, разворачиваем только полную группу и пришиваем её назад, O(n).'),
  retold: T(
    `You get a linked list and a number k. Reverse the nodes in groups of k: the first k, then the next k, and so on. If fewer than k nodes are left at the end, they keep their order. Only links may change, not the values. Our example: ${VALS.join(' → ')}, k = ${K} — the answer is ${want().join(' → ')}.`,
    `Дан связный список и число k. Нужно развернуть узлы группами по k: первые k, потом следующие k и так далее. Если в конце осталось меньше k узлов, их порядок не меняется. Менять можно только ссылки, не значения. Наш пример: ${VALS.join(' → ')}, k = ${K} — ответ ${want().join(' → ')}.`,
  ),
  example: T(
    `${VALS.join(' → ')}, k = ${K}: two whole groups and ${N % K} nodes left over.`,
    `${VALS.join(' → ')}, k = ${K}: две целые группы и ${N % K} узла в остатке.`,
  ),
  why: {
    en: [
      'end counts k nodes before a single link changes, so a short tail is found while it is still intact and is left as it is.',
      'Each group is reversed by the card\'s loop, run exactly k times; after it, prev is the group\'s new first node and cur the first node after the group.',
      'before.next = prev and first.next = cur sew the group back in, and the old first node, now its last, becomes before for the next group.',
    ],
    ru: [
      'end отсчитывает k узлов раньше, чем меняется хоть одна ссылка, поэтому короткий хвост находится, пока он цел, и остаётся как был.',
      'Каждая группа разворачивается циклом с карточки ровно k раз; после него prev — новый первый узел группы, а cur — первый узел за ней.',
      'before.next = prev и first.next = cur пришивают группу обратно, а бывший первый узел, теперь последний, становится before для следующей группы.',
    ],
  },
  complexity: T(
    'Time O(n): every node is counted once and turned around at most once. Memory O(1): a few pointers and one dummy node.',
    'Время O(n): каждый узел считаем один раз и разворачиваем не больше одного раза. Память O(1): несколько указателей и один фиктивный узел.',
  ),
  code: [
    'function reverseKGroup(head, k):',
    '    dummy = new node whose next is head',
    '    before = dummy',
    '    while true:',
    '        end = before',
    '        repeat k times:',
    '            end = end.next',
    '            if end is none:',
    '                return dummy.next',
    '        first = before.next',
    '        prev = none',
    '        cur = first',
    '        repeat k times:',
    '            next = cur.next',
    '            cur.next = prev',
    '            prev = cur',
    '            cur = next',
    '        before.next = prev',
    '        first.next = cur',
    '        before = first',
  ],
  legend: [
    ['new', T('not touched', 'не трогаем')],
    ['fr', T('before, in front of the group', 'before, перед группой')],
    ['alt', T('counted / next, saved', 'посчитаны / next, запомнили')],
    ['cur', T('cur', 'cur')],
    ['done', T('turned around', 'развёрнуты')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = walk(last.view.next, last.view.next[DUMMY] ?? null, VALS);
    return last.line === 8 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list [${got.join(', ')}], brute force [${want().join(', ')}]` };
  },
};

export default walkthrough;
