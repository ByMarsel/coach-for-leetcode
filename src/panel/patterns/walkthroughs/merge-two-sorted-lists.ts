// 21. Merge Two Sorted Lists, on our own example: tail starts on a dummy node and always takes the smaller front node,
// so the answer's first node, here from list2, needs no special case; the rest of list1 goes on in one move.
import { T, show, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, circle, circleAt, labelBox, link, noneBox, tags } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const L1 = [3, 6, 11];
const L2 = [1, 6, 8];
// Node ids: list1's nodes 0..2, list2's nodes 3..5, then the dummy.
const VALS = [...L1, ...L2];
const DUMMY = VALS.length;
const inL1 = (id: number): boolean => id < L1.length;
const R = 14;
const YA = 50;
const YB = 120;
const DY = (YA + YB) / 2;
const DW = 22;
const NONE_X = 340;
// Each node sits in the column of its place in the merged list; on a tie list1's node goes first, as <= takes it.
const RANK = VALS.map((v, i) => VALS.filter((u, j) => u < v || (u === v && j < i)).length);
const spot = (id: number): Spot => (id === DUMMY ? boxAt(30, DY, DW) : circleAt(78 + (RANK[id] ?? 0) * 42, inL1(id) ? YA : YB, R));
const noneSpot = (row: 'a' | 'b'): Spot => boxAt(NONE_X, row === 'a' ? YA : YB, 18, 9);

type View = { next: (number | null)[]; wired: boolean[]; hot: number | null; tail: number | null; take: number | null; l1: number | null; l2: number | null; end: boolean };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i === L1.length - 1 || i === VALS.length - 1 ? null : i + 1));
  next.push(null);
  const wired = next.map(() => false);
  let list1: number | null = 0;
  let list2: number | null = L1.length;
  let tail: number | null = null;
  const name = (id: number | null): string => (id === null ? 'none' : id === DUMMY ? 'dummy' : String(VALS[id]));
  const push = (line: number, en: string, ru: string, { hot = null as number | null, take = null as number | null, end = false } = {}): void => {
    f.push({
      line,
      vars: [['tail', tail === null ? show(tail) : name(tail)], ['list1', name(list1)], ['list2', name(list2)]],
      cap: T(en, ru),
      view: { next: [...next], wired: [...wired], hot, tail, take, l1: list1, l2: list2, end },
    });
  };

  push(1, 'A dummy node: the answer will hang off it, whichever list its first node comes from', 'Фиктивный узел: ответ будет висеть на нём, из какого бы списка ни пришёл первый узел');
  tail = DUMMY;
  push(2, 'tail = dummy: the answer is empty so far', 'tail = dummy: ответ пока пуст');
  let first = true;
  for (;;) {
    if (list1 === null || list2 === null) {
      push(3, `${list2 === null ? 'list2' : 'list1'} is none: nothing left to compare with`, `${list2 === null ? 'list2' : 'list1'} стал none: сравнивать больше не с чем`);
      break;
    }
    push(3, `list1 is at ${name(list1)}, list2 at ${name(list2)}: both have nodes`, `list1 на ${name(list1)}, list2 на ${name(list2)}: в обоих есть узлы`);
    const a = VALS[list1] ?? 0;
    const b = VALS[list2] ?? 0;
    const t: number = tail ?? DUMMY;
    if (a <= b) {
      push(
        4,
        a === b ? `${a} <= ${b}: a tie. Take list1's ${a}; list2's ${b} comes right after, so the order stays sorted` : `${a} <= ${b}: list1's node is smaller`,
        a === b ? `${a} <= ${b}: поровну. Берём ${a} из list1; ${b} из list2 встанет сразу за ним, порядок не нарушится` : `${a} <= ${b}: узел из list1 меньше`,
        { take: list1 },
      );
      next[t] = list1;
      wired[t] = true;
      push(5, `tail.next = list1: ${a} goes after ${name(t)}`, `tail.next = list1: ${a} встаёт после ${name(t)}`, { hot: t, take: list1 });
      list1 = next[list1] ?? null;
      push(6, `list1 moves on to ${name(list1)}`, `list1 сдвигается на ${name(list1)}`, { hot: t, take: next[t] ?? null });
    } else {
      push(4, `${a} <= ${b}? No`, `${a} <= ${b}? Нет`);
      push(7, `So list2's ${b} is smaller`, `Значит, меньше ${b} из list2`, { take: list2 });
      next[t] = list2;
      wired[t] = true;
      push(
        8,
        first
          ? `tail.next = list2: the answer starts with ${b} from list2, and it went after the dummy like any other node`
          : `tail.next = list2: ${b} goes after ${name(t)}`,
        first
          ? `tail.next = list2: ответ начинается с ${b} из list2, и он встал после фиктивного узла, как любой другой`
          : `tail.next = list2: ${b} встаёт после ${name(t)}`,
        { hot: t, take: list2 },
      );
      list2 = next[list2] ?? null;
      push(9, `list2 moves on to ${name(list2)}`, `list2 сдвигается на ${name(list2)}`, { hot: t, take: next[t] ?? null });
    }
    first = false;
    tail = next[t] ?? DUMMY;
    push(10, `tail = tail.next: the answer now ends at ${name(tail)}`, `tail = tail.next: теперь ответ кончается на ${name(tail)}`);
  }
  const rest = list1 ?? list2;
  const t: number = tail ?? DUMMY;
  next[t] = rest;
  wired[t] = true;
  const left: string[] = [];
  for (let i = rest; i !== null; i = next[i] ?? null) left.push(name(i));
  push(
    11,
    `Hang the rest of ${list1 === null ? 'list2' : 'list1'} after ${name(t)} in one move: ${left.join(' → ')} is sorted and larger than everything taken`,
    `Пришиваем остаток ${list1 === null ? 'list2' : 'list1'} после ${name(t)} одним действием: ${left.join(' → ')} отсортирован и больше всего, что уже взяли`,
    { hot: t },
  );
  const merged: string[] = [];
  for (let i = next[DUMMY] ?? null; i !== null; i = next[i] ?? null) merged.push(name(i));
  push(12, `Return dummy.next, the node after the dummy: ${merged.join(' → ')}`, `Возвращаем dummy.next, узел после фиктивного: ${merged.join(' → ')}`, { end: true });
  return f;
}

function render(view: View): string {
  let s = '';
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : view.wired[i] ? 'tree' : 'new';
    if (j === null) {
      if (i !== DUMMY) s += link(spot(i), noneSpot(inL1(i) ? 'a' : 'b'), kind);
      return;
    }
    s += link(spot(i), spot(j), kind);
  });
  s += noneBox(NONE_X, YA) + noneBox(NONE_X, YB);
  const fronts = new Set([view.l1, view.l2]);
  const merged = new Set<number>();
  // Nodes from the dummy up to tail are in the answer; whatever hangs after tail is not yet.
  if (view.tail !== null && view.tail !== DUMMY)
    for (let i = view.next[DUMMY] ?? null; i !== null && i !== view.tail && !merged.has(i); i = view.next[i] ?? null) merged.add(i);
  s += labelBox(spot(DUMMY), view.end ? 'out' : view.tail === DUMMY ? 'cur' : 'new', 'dummy');
  VALS.forEach((v, i) => {
    const st: CellState = view.end
      ? 'done'
      : i === view.tail
        ? 'cur'
        : i === view.take
          ? 'alt'
          : fronts.has(i)
            ? 'fr'
            : merged.has(i)
              ? 'done'
              : 'new';
    s += circle(spot(i), st, v);
  });
  // Pointers on list1's row sit over it, pointers on list2's row and on the dummy sit under it.
  const list: Tag[] = [];
  if (!view.end) {
    list.push({ at: view.l1 === null ? noneSpot('a') : spot(view.l1), name: 'list1', up: true });
    list.push({ at: view.l2 === null ? noneSpot('b') : spot(view.l2), name: 'list2' });
    if (view.tail !== null) list.push({ at: spot(view.tail), name: 'tail', up: view.tail !== DUMMY && inL1(view.tail) });
  }
  s += tags(list);
  return svg(YB + 50, s, `${L1.join(' → ')}; ${L2.join(' → ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'merge-two-sorted-lists',
  pattern: 'linked-list',
  titleRu: 'Слияние двух отсортированных списков',
  hook: T('Behind a dummy node, take the smaller of the two front nodes at each step: O(n + m).', 'За фиктивным узлом на каждом шаге берём меньший из двух первых узлов — O(n + m).'),
  retold: T(
    `You get two linked lists, each sorted from small to large. Join them into one sorted list made of their own nodes and return its head. Our example: ${L1.join(' → ')} and ${L2.join(' → ')} — the answer is ${[...VALS].sort((a, b) => a - b).join(' → ')}.`,
    `Даны два связных списка, каждый отсортирован по возрастанию. Нужно собрать из их узлов один отсортированный список и вернуть его начало. Наш пример: ${L1.join(' → ')} и ${L2.join(' → ')} — ответ ${[...VALS].sort((a, b) => a - b).join(' → ')}.`,
  ),
  example: T(
    `list1 = ${L1.join(' → ')} on top, list2 = ${L2.join(' → ')} below; each node stands in the column of its place in the answer.`,
    `list1 = ${L1.join(' → ')} сверху, list2 = ${L2.join(' → ')} снизу; каждый узел стоит в колонке своего места в ответе.`,
  ),
  why: {
    en: [
      'The smallest node not taken yet is always at the front of list1 or list2, so comparing the two fronts picks the next node of the answer.',
      'The dummy stands before the answer, so the first node is appended like all the others. Here it comes from list2, and no extra check was needed for that.',
      'When one list runs out, the other one is still sorted and larger than everything taken: it goes on whole, in one move.',
    ],
    ru: [
      'Самый маленький из невзятых узлов всегда стоит первым в list1 или list2, поэтому сравнение двух первых выбирает следующий узел ответа.',
      'Фиктивный узел стоит перед ответом, поэтому первый узел добавляется так же, как все остальные. Здесь он пришёл из list2, и отдельная проверка для этого не понадобилась.',
      'Когда один список кончился, другой по-прежнему отсортирован и больше всего взятого: он встаёт целиком, одним действием.',
    ],
  },
  complexity: T(
    'Time O(n + m): every node is taken once. Memory O(1): the answer reuses the nodes, only the dummy is new.',
    'Время O(n + m): каждый узел берём один раз. Память O(1): ответ собран из тех же узлов, новый только фиктивный.',
  ),
  code: [
    'function mergeTwoLists(list1, list2):',
    '    dummy = new node',
    '    tail = dummy',
    '    while list1 and list2 are not none:',
    '        if list1.val <= list2.val:',
    '            tail.next = list1',
    '            list1 = list1.next',
    '        else:',
    '            tail.next = list2',
    '            list2 = list2.next',
    '        tail = tail.next',
    '    tail.next = list1 if list1 is not none else list2',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('waiting in list1 or list2', 'ждёт в list1 или list2')],
    ['fr', T('front of list1 or list2', 'первый в list1 или list2')],
    ['alt', T('smaller, taken', 'меньший, берём')],
    ['cur', T('tail', 'tail')],
    ['done', T('in the answer', 'в ответе')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got: number[] = [];
    for (let i = last.view.next[DUMMY] ?? null; i !== null && got.length <= VALS.length; i = last.view.next[i] ?? null) got.push(VALS[i] ?? NaN);
    const want = [...L1, ...L2].sort((x, y) => x - y);
    return last.line === 12 && show(got) === show(want) ? { ok: true } : { ok: false, msg: `merged ${show(got)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
