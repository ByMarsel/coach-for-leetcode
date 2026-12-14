// 206. Reverse Linked List, on our own example: prev, cur and next walk the list once and turn every link around.
// head never moves, so at the end it points at the last node: the answer is prev.
import { T, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { circle, circleAt, link, noneBox, tags } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const VALS = [4, 7, 2, 9];
const N = VALS.length;
// One none drawn twice: on the left, where the reversed part ends, and on the right, where the list ends.
const NONE_L = -1;
const NONE_R = N;
const R = 15;
const Y = 44;
const X = (i: number): number => (i === NONE_L ? 24 : i === NONE_R ? 336 : 84 + i * 64);
const BOX = 18;

type View = {
  next: number[];
  prev: number | null;
  cur: number | null;
  nxt: number | null;
  // How many nodes from the left are turned around.
  done: number;
  hot: [number, EdgeKind] | null;
  end: boolean;
};

const name = (i: number | null): string => (i === null ? show(i) : i === NONE_L || i === NONE_R ? 'none' : String(VALS[i]));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next = VALS.map((_, i) => i + 1);
  let prev: number | null = null;
  let cur: number | null = null;
  let nxt: number | null = null;
  let done = 0;
  const push = (line: number, en: string, ru: string, hot: [number, EdgeKind] | null = null, end = false): void => {
    f.push({
      line,
      vars: [['prev', name(prev)], ['cur', name(cur)], ['next', name(nxt)]],
      cap: T(en, ru),
      view: { next: [...next], prev, cur, nxt, done, hot, end },
    });
  };

  prev = NONE_L;
  push(1, 'prev = none: nothing is reversed yet', 'prev = none: пока ничего не развёрнуто');
  cur = 0;
  push(2, `cur = head, node ${name(cur)}`, `cur = head, узел ${name(cur)}`);
  for (;;) {
    if (cur === NONE_R) {
      push(3, 'cur is none: every link points the other way now', 'cur стал none: все ссылки теперь смотрят в обратную сторону');
      break;
    }
    push(3, `cur is ${name(cur)}, not none`, `cur — ${name(cur)}, не none`);
    const c: number = cur;
    nxt = next[c] ?? NONE_R;
    push(
      4,
      `next = ${name(nxt)}: remember the rest of the list before the link to it is overwritten`,
      `next = ${name(nxt)}: запоминаем остаток списка, пока ссылку на него не перезаписали`,
      [c, 'alt'],
    );
    next[c] = prev;
    push(
      5,
      c === 0
        ? `cur.next = prev: the head ${name(c)} now points to none. It will be the last node, and only next still leads to ${name(nxt)}`
        : `cur.next = prev: ${name(c)} now points back to ${name(prev)}`,
      c === 0
        ? `cur.next = prev: голова ${name(c)} теперь указывает на none. Она станет последним узлом, а к ${name(nxt)} ведёт только next`
        : `cur.next = prev: теперь ${name(c)} указывает назад, на ${name(prev)}`,
      [c, 'cur'],
    );
    prev = c;
    done = c + 1;
    push(6, `prev = ${name(prev)}: the reversed part starts at ${name(prev)}`, `prev = ${name(prev)}: развёрнутая часть начинается с ${name(prev)}`);
    cur = nxt;
    push(7, `cur = next: on to ${name(cur)}`, `cur = next: переходим к ${name(cur)}`);
  }
  const order: string[] = [];
  for (let i: number | null = prev; i !== null && i >= 0 && i < N && order.length <= N; i = next[i] ?? null) order.push(name(i));
  push(
    8,
    `Return prev, ${name(prev)}: ${order.join(' → ')}. Not head: it still points at ${name(0)}, which is now the last node`,
    `Возвращаем prev, ${name(prev)}: ${order.join(' → ')}. Не head: он всё ещё указывает на ${name(0)}, а это теперь последний узел`,
    null,
    true,
  );
  return f;
}

function render(view: View): string {
  let s = '';
  const spot = (i: number): Spot => circleAt(X(i), Y, R);
  const boxSpot = (i: number): Spot => ({ x: X(i), y: Y, half: BOX, hh: 9 });
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot?.[0] === i ? view.hot[1] : j < i ? 'tree' : 'new';
    s += link(spot(i), j === NONE_L || j === NONE_R ? boxSpot(j) : spot(j), kind);
  });
  s += noneBox(X(NONE_L), Y) + noneBox(X(NONE_R), Y);
  VALS.forEach((v, i) => {
    const st: CellState = view.end || i < view.done ? 'done' : i === view.cur ? 'cur' : i === view.nxt ? 'alt' : 'new';
    s += circle(spot(i), st, v);
  });
  const at = (i: number): Spot => (i === NONE_L || i === NONE_R ? boxSpot(i) : spot(i));
  const list: Tag[] = [{ at: spot(0), name: 'head' }];
  if (view.prev !== null) list.push({ at: at(view.prev), name: 'prev' });
  if (!view.end) {
    if (view.cur !== null) list.push({ at: at(view.cur), name: 'cur' });
    if (view.nxt !== null && view.nxt !== view.cur) list.push({ at: at(view.nxt), name: 'next' });
  }
  s += tags(list);
  return svg(Y + R + 46, s, VALS.join(' → '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'reverse-linked-list',
  pattern: 'linked-list',
  titleRu: 'Обращение связного списка',
  hook: T('prev, cur and next walk the list once and turn every link around: O(n) time, O(1) memory.', 'prev, cur и next проходят список один раз и разворачивают каждую связь: O(n), память O(1).'),
  retold: T(
    `You get the head of a singly linked list. Turn the list around so that every link points the other way, and return the new head. Our example: ${VALS.join(' → ')} — the answer is ${[...VALS].reverse().join(' → ')}.`,
    `Дан первый узел односвязного списка. Нужно развернуть список, чтобы каждая ссылка смотрела в обратную сторону, и вернуть новое начало. Наш пример: ${VALS.join(' → ')} — ответ ${[...VALS].reverse().join(' → ')}.`,
  ),
  example: T(`reverse ${VALS.join(' → ')} in place.`, `развернуть ${VALS.join(' → ')} на месте.`),
  why: {
    en: [
      'next is saved before cur.next is overwritten, so the rest of the list is never lost: it is the only way to it.',
      'Everything left of cur is already reversed and starts at prev; each step moves one node from the old list to the front of the reversed one.',
      'The old head ends up last, pointing to none, and head still points at it. The new head is the last node prev reached.',
    ],
    ru: [
      'next запоминаем до того, как перезаписать cur.next, поэтому остаток списка не теряется: другого пути к нему нет.',
      'Всё левее cur уже развёрнуто и начинается с prev; каждый шаг переносит один узел из старого списка в начало развёрнутого.',
      'Старая голова оказывается последней и указывает на none, а head всё ещё смотрит на неё. Новое начало — последний узел, до которого дошёл prev.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, each node is turned around once. Memory O(1): three pointers, no new nodes.',
    'Время O(n): один проход, каждый узел разворачиваем один раз. Память O(1): три указателя, новых узлов нет.',
  ),
  code: [
    'function reverseList(head):',
    '    prev = none',
    '    cur = head',
    '    while cur is not none:',
    '        next = cur.next',
    '        cur.next = prev',
    '        prev = cur',
    '        cur = next',
    '    return prev',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('cur', 'cur')],
    ['alt', T('next, saved', 'next, запомнили')],
    ['done', T('reversed, starts at prev', 'развёрнуты, начало в prev')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got: number[] = [];
    for (let i = last.view.prev; i !== null && i >= 0 && i < N && got.length <= N; i = last.view.next[i] ?? null) got.push(VALS[i] ?? NaN);
    const want = [...VALS].reverse();
    return last.line === 8 && show(got) === show(want) ? { ok: true } : { ok: false, msg: `list ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
