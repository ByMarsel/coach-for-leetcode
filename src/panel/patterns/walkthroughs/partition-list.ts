// 86. Partition List, on our own example: each node goes to the end of one of two lists, each on its own dummy, and
// the two are joined at the end. The last node of the second list still points into the old list, so it is cut first.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, circle, circleAt, labelBox, link, noneBox, tags, walk } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const VALS = [6, 1, 9, 4, 2];
const X = 5;
const N = VALS.length;
const LESS = N;
const MORE = N + 1;
const R = 14;
const Y0 = 40;
const Y1 = 112;
const Y2 = 184;
const TOP_NONE = boxAt(336, Y0, 18, 9);
const HEAD_X = 36;
const SLOT = (k: number): number => 104 + k * 54;

type View = {
  next: (number | null)[];
  less: number[];
  more: number[];
  node: number | null;
  // node is '–' before the line that sets it.
  nodeSet: boolean;
  lessTail: number | null;
  moreTail: number | null;
  hot: number | null;
  // A link that still leads into the old list where it must not.
  warn: number | null;
  end: boolean;
};

const want = (): number[] => [...VALS.filter((v) => v < X), ...VALS.filter((v) => v >= X)];

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i + 1 < N ? i + 1 : null));
  next.push(null, null);
  const less: number[] = [];
  const more: number[] = [];
  let lessTail: number | null = null;
  let moreTail: number | null = null;
  let node: number | null = null;
  let nodeSet = false;
  const name = (i: number | null): string => (i === null ? 'none' : i === LESS ? 'lessHead' : i === MORE ? 'moreHead' : String(VALS[i]));
  const push = (line: number, en: string, ru: string, { hot = null as number | null, warn = null as number | null, end = false } = {}): void => {
    f.push({
      line,
      vars: [
        ['node', nodeSet ? name(node) : '–'],
        ['less', lessTail === null ? '–' : name(lessTail)],
        ['more', moreTail === null ? '–' : name(moreTail)],
      ],
      cap: T(en, ru),
      view: { next: [...next], less: [...less], more: [...more], node, nodeSet, lessTail, moreTail, hot, warn, end },
    });
  };

  lessTail = LESS;
  push(
    1,
    `A dummy node for the nodes under ${X}: lessHead. less is the last node of that list, for now the dummy itself`,
    `Фиктивный узел для узлов меньше ${X}: lessHead. less — последний узел этого списка, пока это сам фиктивный узел`,
  );
  moreTail = MORE;
  push(2, `And one for ${X} and more: moreHead, with more on it`, `И ещё один для ${X} и больше: moreHead, на нём more`);
  node = 0;
  nodeSet = true;
  push(3, `node = head, ${name(node)}`, `node = head, ${name(node)}`);
  while (node !== null) {
    push(4, `node is ${name(node)}`, `node — ${name(node)}`);
    const nd: number = node;
    const v = VALS[nd] ?? 0;
    if (v < X) {
      push(5, `${v} < ${X}: it goes to the end of the less list`, `${v} < ${X}: он идёт в конец списка less`);
      const t: number = lessTail ?? LESS;
      next[t] = nd;
      less.push(nd);
      push(6, `less.next = node: ${v} hangs after ${name(t)}`, `less.next = node: ${v} встаёт после ${name(t)}`, { hot: t });
      lessTail = nd;
      push(7, `less = node: the less list now ends at ${v}`, `less = node: теперь список less кончается на ${v}`);
    } else {
      push(5, `${v} < ${X}? No`, `${v} < ${X}? Нет`);
      push(8, `So ${v} goes to the end of the more list`, `Значит, ${v} идёт в конец списка more`);
      const t: number = moreTail ?? MORE;
      next[t] = nd;
      more.push(nd);
      push(9, `more.next = node: ${v} hangs after ${name(t)}`, `more.next = node: ${v} встаёт после ${name(t)}`, { hot: t });
      moreTail = nd;
      push(10, `more = node: the more list now ends at ${v}`, `more = node: теперь список more кончается на ${v}`);
    }
    node = next[nd] ?? null;
    push(
      11,
      node === null
        ? `node = node.next: ${v} was the last node of the old list, node is none`
        : `node = node.next: ${v} still points to ${name(node)} from the old list, so that is where we go`,
      node === null
        ? `node = node.next: ${v} был последним узлом старого списка, node — none`
        : `node = node.next: ${v} всё ещё указывает на ${name(node)} из старого списка, туда и идём`,
    );
  }
  const mt: number = moreTail ?? MORE;
  const stale = next[mt] ?? null;
  push(
    4,
    stale === null
      ? 'node is none: every node is in one of the two lists'
      : `node is none: every node is in one of the lists. But ${name(mt)}, the end of the more list, still points to ${name(stale)} from the old list`,
    stale === null
      ? 'node — none: каждый узел в одном из двух списков'
      : `node — none: каждый узел в одном из списков. Но ${name(mt)}, конец списка more, всё ещё указывает на ${name(stale)} из старого списка`,
    { warn: stale === null ? null : mt },
  );
  // What the answer would be without the cut: it runs into the old link and goes round forever.
  const joined = [...next];
  joined[lessTail ?? LESS] = next[MORE] ?? null;
  const loop = walk(joined, joined[LESS] ?? null, VALS, 8);
  next[mt] = null;
  push(
    12,
    `more.next = none: cut it. Joined without the cut, the answer would run ${loop.join(' → ')} → … forever`,
    `more.next = none: обрезаем. Без этого общий список шёл бы ${loop.join(' → ')} → … по кругу без конца`,
    { hot: mt },
  );
  const lt: number = lessTail ?? LESS;
  next[lt] = next[MORE] ?? null;
  push(
    13,
    `less.next = moreHead.next: ${name(lt)}, the end of the less list, now points to ${name(next[lt] ?? null)}, the first of the more list`,
    `less.next = moreHead.next: ${name(lt)}, конец списка less, теперь указывает на ${name(next[lt] ?? null)}, первый в списке more`,
    { hot: lt },
  );
  const got = walk(next, next[LESS] ?? null, VALS);
  push(14, `Return lessHead.next: ${got.join(' → ')}`, `Возвращаем lessHead.next: ${got.join(' → ')}`, { end: true });
  return f;
}

function render(view: View): string {
  const lessAt = new Map(view.less.map((id, k) => [id, k]));
  const moreAt = new Map(view.more.map((id, k) => [id, k]));
  const spot = (id: number): Spot => {
    if (id === LESS) return boxAt(HEAD_X, Y1, 30);
    if (id === MORE) return boxAt(HEAD_X, Y2, 30);
    const l = lessAt.get(id);
    if (l !== undefined) return circleAt(SLOT(l), Y1, R);
    const m = moreAt.get(id);
    if (m !== undefined) return circleAt(SLOT(m), Y2, R);
    return circleAt(70 + id * 54, Y0, R);
  };
  // A node that points to none: the none on the top row for the old list, the slot after it for the two new ones.
  const noneAfter = (id: number): Spot => {
    const l = lessAt.get(id);
    if (l !== undefined) return boxAt(SLOT(l + 1), Y1, 18, 9);
    const m = moreAt.get(id);
    if (m !== undefined) return boxAt(SLOT(m + 1), Y2, 18, 9);
    return TOP_NONE;
  };
  const chain = (list: number[], head: number): Set<number> => new Set([head, ...list.slice(0, -1)]);
  const lessLinks = chain(view.less, LESS);
  const moreLinks = chain(view.more, MORE);
  let s = '';
  const nones = new Set<string>();
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : view.warn === i ? 'alt' : lessLinks.has(i) || moreLinks.has(i) || view.end ? 'tree' : 'new';
    if (j === null) {
      if (i === LESS || i === MORE) return;
      const at = noneAfter(i);
      s += link(spot(i), at, kind);
      nones.add(`${at.x},${at.y}`);
      return;
    }
    s += link(spot(i), spot(j), kind);
  });
  nones.add(`${TOP_NONE.x},${TOP_NONE.y}`);
  for (const key of nones) {
    const [x, y] = key.split(',').map(Number);
    s += noneBox(x ?? 0, y ?? 0);
  }
  s += labelBox(spot(LESS), view.end ? 'out' : 'new', 'lessHead') + labelBox(spot(MORE), view.end ? 'out' : 'new', 'moreHead');
  VALS.forEach((v, i) => {
    const st: CellState = view.end ? 'done' : i === view.node ? 'cur' : lessAt.has(i) ? 'fr' : moreAt.has(i) ? 'alt' : 'new';
    s += circle(spot(i), st, v);
  });
  const list: Tag[] = [];
  if (!view.end) {
    if (view.nodeSet) list.push({ at: view.node === null ? TOP_NONE : spot(view.node), name: 'node' });
    if (view.lessTail !== null) list.push({ at: spot(view.lessTail), name: 'less' });
    if (view.moreTail !== null) list.push({ at: spot(view.moreTail), name: 'more' });
  }
  s += tags(list);
  return svg(Y2 + 52, s, `${VALS.join(' → ')}, x = ${X}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'partition-list',
  pattern: 'linked-list',
  titleRu: 'Разбиение списка',
  hook: T('Route each node into a less or a more list behind dummies, then join the two: O(n).', 'Раскладываем узлы в списки less и more за фиктивными узлами и сцепляем их — O(n).'),
  retold: T(
    `You get a linked list and a number x. Reorder the nodes so that all nodes with values under x come before the nodes with values x or more, and inside each group the nodes keep their order. Return the head. Our example: ${VALS.join(' → ')}, x = ${X} — the answer is ${want().join(' → ')}.`,
    `Дан связный список и число x. Нужно переставить узлы так, чтобы все узлы со значением меньше x шли раньше узлов со значением x и больше, а внутри каждой группы узлы сохранили свой порядок. Вернуть начало. Наш пример: ${VALS.join(' → ')}, x = ${X} — ответ ${want().join(' → ')}.`,
  ),
  example: T(
    `${VALS.join(' → ')}, x = ${X}. The old list is on top; nodes under ${X} move to the middle row, the rest to the bottom row.`,
    `${VALS.join(' → ')}, x = ${X}. Старый список сверху; узлы меньше ${X} переходят в средний ряд, остальные — в нижний.`,
  ),
  why: {
    en: [
      'Each node goes to the end of its list, in the order the old list gives them, so both groups keep their order.',
      'The two dummies mean an empty list needs no check: with no node under x, lessHead.next simply becomes the first node of the other list.',
      'Nodes are moved, not copied, so the last node of the more list keeps its old next. more.next = none cuts it before the lists are joined; without that the answer loops.',
    ],
    ru: [
      'Каждый узел идёт в конец своего списка в том порядке, в каком их даёт старый список, поэтому обе группы сохраняют порядок.',
      'Благодаря двум фиктивным узлам пустой список не требует проверки: если узлов меньше x нет, lessHead.next просто станет первым узлом другого списка.',
      'Узлы переносятся, а не копируются, поэтому последний узел списка more сохраняет свой старый next. more.next = none обрезает его до того, как списки соединят; без этого ответ зацикливается.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, each node is moved once. Memory O(1): the nodes are reused, only the two dummies are new.',
    'Время O(n): один проход, каждый узел переносим один раз. Память O(1): узлы те же, новые только два фиктивных.',
  ),
  code: [
    'function partition(head, x):',
    '    lessHead = new node; less = lessHead',
    '    moreHead = new node; more = moreHead',
    '    node = head',
    '    while node is not none:',
    '        if node.val < x:',
    '            less.next = node',
    '            less = node',
    '        else:',
    '            more.next = node',
    '            more = node',
    '        node = node.next',
    '    more.next = none',
    '    less.next = moreHead.next',
    '    return lessHead.next',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('node', 'node')],
    ['fr', T(`under ${X}`, `меньше ${X}`)],
    ['alt', T(`${X} or more`, `${X} и больше`)],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = walk(last.view.next, last.view.next[LESS] ?? null, VALS);
    return last.line === 14 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list [${got.join(', ')}], brute force [${want().join(', ')}]` };
  },
};

export default walkthrough;
