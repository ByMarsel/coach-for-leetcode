// 82. Remove Duplicates from Sorted List II, on our own example: prev stays on the last node kept, and a run of equal
// values is cut out in one link, prev.next = the node after the run. The head is such a run, so prev starts on a dummy.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, circle, circleAt, hop, labelBox, link, noneBox, tags, walk } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const VALS = [2, 2, 5, 7, 7, 9];
const N = VALS.length;
const DUMMY = N;
const R = 14;
const Y = 72;
const DUMMY_SPOT = boxAt(28, Y, 22);
const NONE_SPOT = boxAt(338, Y, 18, 9);
const spot = (id: number): Spot => (id === DUMMY ? DUMMY_SPOT : circleAt(76 + id * 42, Y, R));

type View = {
  next: (number | null)[];
  prev: number | null;
  // cur is null as none once set; curSet is false before the line that sets it.
  cur: number | null;
  curSet: boolean;
  // The node cur is compared with on this step.
  cmp: number | null;
  removed: number[];
  // Copies of dup cur has already walked past, cut out at the next prev.next = cur.
  passed: number[];
  hot: number | null;
  end: boolean;
};

// Values that appear once, in order: what the answer must be.
const want = (): number[] => VALS.filter((v) => VALS.filter((u) => u === v).length === 1);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next: (number | null)[] = VALS.map((_, i) => (i + 1 < N ? i + 1 : null));
  next.push(0);
  let prev: number | null = null;
  let cur: number | null = null;
  let curSet = false;
  let dup: number | null = null;
  const removed: number[] = [];
  const passed: number[] = [];
  const name = (i: number | null): string => (i === null ? 'none' : i === DUMMY ? 'dummy' : String(VALS[i]));
  const push = (line: number, en: string, ru: string, { cmp = null as number | null, hot = null as number | null, end = false } = {}): void => {
    f.push({
      line,
      vars: [
        ['prev', prev === null ? '–' : name(prev)],
        ['cur', curSet ? name(cur) : '–'],
        ['dup', dup === null ? '–' : String(dup)],
      ],
      cap: T(en, ru),
      view: { next: [...next], prev, cur, curSet, cmp, removed: [...removed], passed: [...passed], hot, end },
    });
  };

  push(1, 'A dummy node in front of the head: if the head itself repeats, there is still a node before it to relink', 'Фиктивный узел перед головой: если повторяется сама голова, перед ней всё равно есть узел, который можно перецепить');
  prev = DUMMY;
  push(2, 'prev = dummy: the last node kept so far', 'prev = dummy: последний оставленный узел');
  cur = 0;
  curSet = true;
  push(3, `cur = head, ${name(cur)}`, `cur = head, ${name(cur)}`);
  while (cur !== null) {
    push(4, `cur is ${name(cur)}`, `cur — ${name(cur)}`);
    const c: number = cur;
    const nx: number | null = next[c] ?? null;
    if (nx === null || VALS[nx] !== VALS[c]) {
      push(
        5,
        nx === null ? `cur.next is none: ${name(c)} has no copy` : `cur.next is ${name(nx)}, not ${name(c)}: ${name(c)} has no copy`,
        nx === null ? `cur.next — none: у ${name(c)} нет копии` : `cur.next — ${name(nx)}, а не ${name(c)}: у ${name(c)} нет копии`,
        { cmp: nx },
      );
      prev = c;
      push(6, `prev = cur: ${name(c)} is kept`, `prev = cur: ${name(c)} оставляем`);
      cur = nx;
      push(7, `cur = cur.next, ${name(cur)}`, `cur = cur.next, ${name(cur)}`);
      continue;
    }
    push(5, `cur.next is ${name(nx)} too: ${name(c)} repeats`, `cur.next — тоже ${name(nx)}: ${name(c)} повторяется`, { cmp: nx });
    push(8, `So every ${name(c)} has to go`, `Значит, уходят все ${name(c)}`);
    dup = VALS[c] ?? null;
    push(9, `dup = ${dup}: walk cur past all of them`, `dup = ${dup}: проводим cur мимо всех`);
    const runStart = next[prev ?? DUMMY] ?? c;
    for (;;) {
      if (cur !== null && VALS[cur] === dup) {
        push(10, `cur is ${name(cur)}, a copy of ${dup}`, `cur — ${name(cur)}, копия ${dup}`);
        passed.push(cur);
        cur = next[cur] ?? null;
        push(11, `cur = cur.next, ${name(cur)}`, `cur = cur.next, ${name(cur)}`);
      } else {
        push(
          10,
          cur === null ? `cur is none: the copies of ${dup} reach the end` : `cur is ${name(cur)}, not ${dup}: the copies of ${dup} are behind`,
          cur === null ? `cur — none: копии ${dup} идут до конца` : `cur — ${name(cur)}, не ${dup}: копии ${dup} позади`,
        );
        break;
      }
    }
    for (let i: number | null = runStart; i !== null && i !== cur; i = next[i] ?? null) removed.push(i);
    passed.length = 0;
    const p: number = prev ?? DUMMY;
    next[p] = cur;
    push(
      12,
      p === DUMMY
        ? `prev.next = cur: dummy now points to ${name(cur)}. The head was a copy, and it went like any other node`
        : `prev.next = cur: ${name(p)} now points to ${name(cur)}, past every ${dup}; prev stays on ${name(p)}`,
      p === DUMMY
        ? `prev.next = cur: dummy теперь указывает на ${name(cur)}. Голова оказалась копией и ушла, как любой другой узел`
        : `prev.next = cur: ${name(p)} теперь указывает на ${name(cur)}, мимо всех ${dup}; prev остаётся на ${name(p)}`,
      { hot: p },
    );
  }
  push(4, 'cur is none: the list is checked', 'cur — none: список проверен');
  const got = walk(next, next[DUMMY] ?? null, VALS);
  push(13, `Return dummy.next: ${got.join(' → ')}`, `Возвращаем dummy.next: ${got.join(' → ')}`, { end: true });
  return f;
}

function render(view: View): string {
  let s = '';
  const gone = new Set(view.removed);
  view.next.forEach((j, i) => {
    const kind: EdgeKind = view.hot === i ? 'cur' : gone.has(i) ? 'out' : 'new';
    if (j === null) {
      s += link(spot(i), NONE_SPOT, kind);
      return;
    }
    const adjacent = i === DUMMY ? j === 0 : j === i + 1;
    s += adjacent ? link(spot(i), spot(j), kind) : hop(spot(i), spot(j), view.hot === i ? 'cur' : 'tree', 30);
  });
  s += noneBox(NONE_SPOT.x, Y);
  const kept = new Set<number>();
  if (view.prev !== null && view.prev !== DUMMY)
    for (let i = view.next[DUMMY] ?? null; i !== null && !kept.has(i); i = view.next[i] ?? null) {
      kept.add(i);
      if (i === view.prev) break;
    }
  s += labelBox(DUMMY_SPOT, view.end ? 'out' : 'new', 'dummy');
  VALS.forEach((v, i) => {
    const st: CellState = gone.has(i)
      ? 'out'
      : view.end
        ? 'done'
        : i === view.cur
          ? 'cur'
          : i === view.cmp || view.passed.includes(i)
            ? 'alt'
            : kept.has(i)
              ? 'done'
              : 'new';
    s += circle(spot(i), st, v);
  });
  const list: Tag[] = [];
  if (!view.end) {
    if (view.prev !== null) list.push({ at: spot(view.prev), name: 'prev' });
    if (view.cur !== null) list.push({ at: spot(view.cur), name: 'cur' });
    else if (view.curSet) list.push({ at: NONE_SPOT, name: 'cur' });
  }
  s += tags(list);
  return svg(Y + 60, s, VALS.join(' → '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'remove-duplicates-from-sorted-list-ii',
  pattern: 'linked-list',
  titleRu: 'Удаление дубликатов из отсортированного списка II',
  hook: T('prev stays on the last kept node, and a run of equal values is cut out in one link: O(n).', 'prev стоит на последнем оставленном узле, а серию равных вырезаем одной связью, O(n).'),
  retold: T(
    `You get a sorted linked list. Delete every value that appears more than once, all of its copies, and keep only the values that appear exactly once. Return the head. Our example: ${VALS.join(' → ')} — the answer is ${want().join(' → ')}.`,
    `Дан отсортированный связный список. Нужно удалить каждое значение, которое встречается больше одного раза, вместе со всеми копиями, и оставить только значения, которые встречаются ровно один раз. Вернуть начало. Наш пример: ${VALS.join(' → ')} — ответ ${want().join(' → ')}.`,
  ),
  example: T(`${VALS.join(' → ')}: 2 and 7 repeat, 5 and 9 do not.`, `${VALS.join(' → ')}: 2 и 7 повторяются, 5 и 9 — нет.`),
  why: {
    en: [
      'The list is sorted, so the copies of a value stand side by side: one look at cur.next tells whether cur repeats, and cur then walks past every copy of dup.',
      'prev only moves onto a node known to have no copy, so prev.next = cur cuts out all the copies with one link, the first one included.',
      'The dummy is a node before the head that can never be deleted. Here the head 2 repeats, and dummy.next simply becomes 5.',
    ],
    ru: [
      'Список отсортирован, поэтому копии одного значения стоят подряд: один взгляд на cur.next говорит, повторяется ли cur, а потом cur проходит мимо всех копий dup.',
      'prev переходит только на узел, у которого точно нет копий, поэтому prev.next = cur вырезает все копии одной ссылкой, вместе с первой.',
      'Фиктивный узел — узел перед головой, который никогда не удаляется. Здесь повторяется сама голова 2, и dummy.next просто становится 5.',
    ],
  },
  complexity: T(
    'Time O(n): cur only moves forward, one step per node. Memory O(1): two pointers and the dummy.',
    'Время O(n): cur идёт только вперёд, по шагу на узел. Память O(1): два указателя и фиктивный узел.',
  ),
  code: [
    'function deleteDuplicates(head):',
    '    dummy = new node whose next is head',
    '    prev = dummy',
    '    cur = head',
    '    while cur is not none:',
    '        if cur.next is none or cur.next.val != cur.val:',
    '            prev = cur',
    '            cur = cur.next',
    '        else:',
    '            dup = cur.val',
    '            while cur is not none and cur.val == dup:',
    '                cur = cur.next',
    '            prev.next = cur',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('not checked yet', 'ещё не проверены')],
    ['cur', T('cur', 'cur')],
    ['alt', T('cur.next, compared / a copy of dup', 'cur.next, сравниваем / копия dup')],
    ['done', T('kept, up to prev', 'оставлены, до prev')],
    ['out', T('cut out', 'вырезаны')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = walk(last.view.next, last.view.next[DUMMY] ?? null, VALS);
    return last.line === 13 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list [${got.join(', ')}], brute force [${want().join(', ')}]` };
  },
};

export default walkthrough;
