// 92. Reverse Linked List II, on our own example: before stops in front of the part, the card's loop reverses the part
// on its own (it ends in none for a moment), and two links sew it back in: before → its new first node, its new last → cur.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, chainOrder, circle, circleAt, labelBox, link, noneBox, tags, walk } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const VALS = [3, 8, 1, 6, 4, 2];
const LEFT = 2;
const RIGHT = 5;
const N = VALS.length;
const DUMMY = N;
const R = 14;
const Y = 66;
const SLOT = (k: number): number => 76 + k * 42;
const DUMMY_SPOT = boxAt(28, Y, 22);
const NONE_X = 338;

type View = {
  next: (number | null)[];
  // Nodes left to right as drawn: the list from the dummy, then nodes it no longer reaches.
  order: number[];
  before: number | null;
  first: number | null;
  prev: number | null;
  cur: number | null;
  nxt: number | null;
  // Nodes of the part already turned around.
  turned: number[];
  hot: number | null;
  sewn: number[];
  end: boolean;
};

const want = (): number[] => [...VALS.slice(0, LEFT - 1), ...VALS.slice(LEFT - 1, RIGHT).reverse(), ...VALS.slice(RIGHT)];

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i + 1 < N ? i + 1 : null));
  next.push(0);
  let order = VALS.map((_, i) => i);
  let before: number | null = null;
  let first: number | null = null;
  let prev: number | null = null;
  let cur: number | null = null;
  let nxt: number | null = null;
  // prev, cur and next are '–' until their lines run; after that null is none.
  const set = { prev: false, cur: false, next: false };
  const turned: number[] = [];
  const sewn: number[] = [];
  const name = (i: number | null): string => (i === null ? 'none' : i === DUMMY ? 'dummy' : String(VALS[i]));
  const val = (i: number | null, ok = true): string => (ok ? name(i) : '–');
  const push = (line: number, en: string, ru: string, hot: number | null = null, end = false): void => {
    order = chainOrder(next, next[DUMMY] ?? null, order);
    f.push({
      line,
      vars: [
        ['before', before === null ? '–' : name(before)],
        ['first', first === null ? '–' : name(first)],
        ['prev', val(prev, set.prev)],
        ['cur', val(cur, set.cur)],
        ['next', val(nxt, set.next)],
      ],
      cap: T(en, ru),
      view: { next: [...next], order: [...order], before, first, prev, cur, nxt, turned: [...turned], hot, sewn: [...sewn], end },
    });
  };

  push(1, 'A dummy node in front of the head: there is always a node before the part, even when the part starts at the head', 'Фиктивный узел перед головой: перед отрезком всегда есть узел, даже если отрезок начинается с головы');
  before = DUMMY;
  push(2, 'before = dummy', 'before = dummy');
  for (let s = 0; s < LEFT - 1; s++) {
    push(3, `Take ${LEFT - 1} step${LEFT - 1 === 1 ? '' : 's'}: before has to stop right in front of position ${LEFT}`, `Делаем ${LEFT - 1} шаг: before должен встать прямо перед позицией ${LEFT}`);
    before = next[before ?? DUMMY] ?? null;
    push(4, `before = ${name(before)}: the part starts right after it`, `before = ${name(before)}: отрезок начинается сразу за ним`);
  }
  first = before === null ? null : (next[before] ?? null);
  push(5, `first = ${name(first)}: the part's first node, which will end up its last`, `first = ${name(first)}: первый узел отрезка, он окажется последним`);
  prev = null;
  set.prev = true;
  push(6, 'prev = none: the reversed part is empty', 'prev = none: развёрнутая часть пуста');
  cur = first;
  set.cur = true;
  push(7, `cur = first, ${name(cur)}`, `cur = first, ${name(cur)}`);
  const count = RIGHT - LEFT + 1;
  for (let t = 0; t < count; t++) {
    push(8, `Node ${t + 1} of the ${count} in the part`, `Узел ${t + 1} из ${count} в отрезке`);
    const c = cur ?? 0;
    nxt = next[c] ?? null;
    set.next = true;
    push(9, `next = ${name(nxt)}: save the rest`, `next = ${name(nxt)}: запоминаем остаток`);
    next[c] = prev;
    turned.push(c);
    push(
      10,
      prev === null
        ? `cur.next = prev = none: ${name(c)} is cut off from ${name(nxt)}. ${name(before)} still points at it; it will be the last node of the part`
        : `cur.next = prev: ${name(c)} now points back to ${name(prev)}`,
      prev === null
        ? `cur.next = prev = none: ${name(c)} отцеплен от ${name(nxt)}. ${name(before)} всё ещё указывает на него; он станет последним узлом отрезка`
        : `cur.next = prev: теперь ${name(c)} указывает назад, на ${name(prev)}`,
      c,
    );
    prev = c;
    push(11, `prev = ${name(prev)}`, `prev = ${name(prev)}`);
    cur = nxt;
    push(12, `cur = next, ${name(cur)}`, `cur = next, ${name(cur)}`);
  }
  if (before !== null) next[before] = prev;
  sewn.push(before ?? DUMMY);
  push(
    13,
    `The part is reversed: prev is its new first node, ${name(prev)}. before.next = prev: ${name(before)} → ${name(prev)}, and the drawing follows the list`,
    `Отрезок развёрнут: prev — его новый первый узел, ${name(prev)}. before.next = prev: ${name(before)} → ${name(prev)}, и рисунок идёт по списку`,
    before,
  );
  if (first !== null) next[first] = cur;
  sewn.push(first ?? DUMMY);
  push(
    14,
    `first.next = cur: ${name(first)}, now the last node of the part, points to ${name(cur)}, the rest of the list`,
    `first.next = cur: ${name(first)}, теперь последний узел отрезка, указывает на ${name(cur)} — остаток списка`,
    first,
  );
  const got = walk(next, next[DUMMY] ?? null, VALS);
  push(15, `Return dummy.next: ${got.join(' → ')}`, `Возвращаем dummy.next: ${got.join(' → ')}`, null, true);
  return f;
}

function render(view: View): string {
  let s = '';
  const slot = new Map(view.order.map((id, k) => [id, k]));
  const spot = (id: number): Spot => (id === DUMMY ? DUMMY_SPOT : circleAt(SLOT(slot.get(id) ?? 0), Y, R));
  const last = view.order.at(-1);
  const inPart = new Set(VALS.map((_, i) => i).filter((i) => i >= LEFT - 1 && i < RIGHT));
  const nones: string[] = [];
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : view.sewn.includes(i) || view.turned.includes(i) ? 'tree' : 'new';
    if (j === null) {
      // The list's last node points to the none on the right; a node cut off mid-list, to a none right over it.
      const at = i === last ? boxAt(NONE_X, Y, 18, 9) : boxAt(spot(i).x, Y - 46, 18, 9);
      s += link(spot(i), at, kind);
      if (i !== last) nones.push(noneBox(at.x, at.y));
      return;
    }
    s += link(spot(i), spot(j), kind);
  });
  s += noneBox(NONE_X, Y) + nones.join('');
  s += labelBox(DUMMY_SPOT, view.end ? 'out' : view.before === DUMMY ? 'fr' : 'new', 'dummy');
  VALS.forEach((v, i) => {
    const st: CellState = view.end
      ? inPart.has(i)
        ? 'done'
        : 'new'
      : i === view.cur
        ? 'cur'
        : view.turned.includes(i)
          ? 'done'
          : i === view.nxt
            ? 'alt'
            : i === view.before
              ? 'fr'
              : 'new';
    s += circle(spot(i), st, v);
  });
  const list: Tag[] = [];
  if (!view.end) {
    if (view.before !== null) list.push({ at: spot(view.before), name: 'before' });
    if (view.first !== null) list.push({ at: spot(view.first), name: 'first' });
    if (view.prev !== null) list.push({ at: spot(view.prev), name: 'prev' });
    if (view.cur !== null) list.push({ at: spot(view.cur), name: 'cur' });
    if (view.nxt !== null && view.nxt !== view.cur) list.push({ at: spot(view.nxt), name: 'next' });
  }
  s += tags(list);
  return svg(Y + 60, s, VALS.join(' → '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'reverse-linked-list-ii',
  pattern: 'linked-list',
  titleRu: 'Обращение связного списка II',
  hook: T('Stop before the part, reverse it with the usual loop, then sew it back with two links: O(n).', 'Встаём перед отрезком, разворачиваем его обычным циклом и пришиваем двумя связями, O(n).'),
  retold: T(
    `You get a linked list and two positions, left and right, counted from 1. Reverse only the nodes from position left to position right, keep the rest as it is, and return the head. Our example: ${VALS.join(' → ')}, left = ${LEFT}, right = ${RIGHT} — the answer is ${want().join(' → ')}.`,
    `Дан связный список и две позиции, left и right, считая с 1. Нужно развернуть только узлы с позиции left по позицию right, остальное оставить как есть и вернуть начало. Наш пример: ${VALS.join(' → ')}, left = ${LEFT}, right = ${RIGHT} — ответ ${want().join(' → ')}.`,
  ),
  example: T(
    `reverse positions ${LEFT}..${RIGHT} of ${VALS.join(' → ')}: the part ${VALS.slice(LEFT - 1, RIGHT).join(' → ')}.`,
    `развернуть позиции ${LEFT}..${RIGHT} в ${VALS.join(' → ')}: отрезок ${VALS.slice(LEFT - 1, RIGHT).join(' → ')}.`,
  ),
  why: {
    en: [
      'before stops on the node in front of the part, and the dummy guarantees there is one: with left = 1 before stays on the dummy, and dummy.next becomes the new head.',
      'Inside the part it is the card\'s reverse loop, run exactly right − left + 1 times; then cur stands on the first node after the part.',
      'Two links sew the part back: before → prev, its new first node, and first, now its last node, → cur. Every other link is untouched.',
    ],
    ru: [
      'before останавливается на узле перед отрезком, а фиктивный узел гарантирует, что такой есть: при left = 1 before остаётся на dummy, и dummy.next становится новым началом.',
      'Внутри отрезка — цикл разворота с карточки, ровно right − left + 1 раз; после него cur стоит на первом узле за отрезком.',
      'Две ссылки пришивают отрезок обратно: before → prev, его новый первый узел, и first, теперь его последний узел, → cur. Остальные ссылки не меняются.',
    ],
  },
  complexity: T(
    'Time O(n): before walks to the part, the loop walks through it, each node once at most. Memory O(1): a few pointers and one dummy node.',
    'Время O(n): before идёт до отрезка, цикл проходит по нему, каждый узел не больше одного раза. Память O(1): несколько указателей и один фиктивный узел.',
  ),
  code: [
    'function reverseBetween(head, left, right):',
    '    dummy = new node whose next is head',
    '    before = dummy',
    '    repeat left - 1 times:',
    '        before = before.next',
    '    first = before.next',
    '    prev = none',
    '    cur = first',
    '    repeat right - left + 1 times:',
    '        next = cur.next',
    '        cur.next = prev',
    '        prev = cur',
    '        cur = next',
    '    before.next = prev',
    '    first.next = cur',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('not touched', 'не трогаем')],
    ['fr', T('before, in front of the part', 'before, перед отрезком')],
    ['cur', T('cur', 'cur')],
    ['alt', T('next, saved', 'next, запомнили')],
    ['done', T('turned around', 'развёрнуты')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = walk(last.view.next, last.view.next[DUMMY] ?? null, VALS);
    return last.line === 15 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list [${got.join(', ')}], brute force [${want().join(', ')}]` };
  },
};

export default walkthrough;
