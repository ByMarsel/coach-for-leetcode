// 19. Remove Nth Node From End of List, on our own example where n is the whole length: fast takes all n steps
// alone and lands on the last node, slow never moves off the dummy, and the node to remove is the head itself.
// That is the case the dummy is for: without it there is no node in front of the head to relink.
import { T, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, circle, circleAt, hop, labelBox, link, noneBox, tags } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';
import { stepsEn, stepsRu } from './loop-drawing.ts';

const VALS = [7, 3, 8, 2];
const N_BACK = 4;
const L = VALS.length;
// Index 0 is the dummy, 1..L the list, L + 1 stands for none.
const DUMMY = 0;
const NONE = L + 1;
const R = 14;
const Y = 70;
const X = (i: number): number => 34 + i * 60;
const name = (i: number | null): string => (i === null ? '–' : i === DUMMY ? 'dummy' : i === NONE ? 'none' : String(VALS[i - 1]));
const ordEn = (n: number): string => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const want = (): number[] => VALS.filter((_, i) => i !== L - N_BACK);

type Move = [number, number, EdgeKind];
type View = { next: number[]; slow: number | null; fast: number | null; moved: Move[]; removed: number | null; hot: boolean; done: boolean };

const listFrom = (next: readonly number[]): number[] => {
  const out: number[] = [];
  for (let i = next[DUMMY] ?? NONE; i !== NONE && out.length <= L; i = next[i] ?? NONE) out.push(VALS[i - 1] ?? NaN);
  return out;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next = Array.from({ length: L + 1 }, (_, i) => i + 1);
  let slow: number | null = null;
  let fast: number | null = null;
  let removed: number | null = null;
  const push = (line: number, en: string, ru: string, moved: Move[] = [], hot = false, done = false): void => {
    f.push({ line, vars: [['slow', name(slow)], ['fast', name(fast)]], cap: T(en, ru), view: { next: [...next], slow, fast, moved, removed, hot, done } });
  };

  push(1, `A dummy node in front of the head ${name(1)}: now every node, the head too, has a node before it`, `Фиктивный узел перед головой ${name(1)}: теперь у каждого узла, и у головы тоже, есть узел перед ним`);
  fast = DUMMY;
  push(2, 'fast starts on dummy', 'fast начинает с dummy');
  slow = DUMMY;
  push(3, 'slow starts on dummy too', 'slow тоже начинает с dummy');
  for (let k = 1; k <= N_BACK; k++) {
    push(4, `Step ${k} of n = ${N_BACK}: fast moves alone`, `Шаг ${k} из n = ${N_BACK}: fast идёт один`);
    const f0: number = fast;
    fast = next[f0] ?? NONE;
    push(5, `fast moves to ${name(fast)}: ${stepsEn(k)} ahead of slow`, `fast переходит на ${name(fast)}: на ${stepsRu(k)} впереди slow`, [[f0, fast, 'alt']]);
  }
  // In this example fast is already on the last node, so the loop below ends at once and slow stays on dummy.
  for (;;) {
    const fn: number = next[fast] ?? NONE;
    if (fn === NONE) {
      push(
        6,
        slow === DUMMY
          ? `fast.next is none right away: fast is on the last node, and slow has not moved at all. It is still on dummy, so the node to remove, the ${ordEn(N_BACK)} from the end, is the head itself`
          : `fast.next is none: fast is on the last node, and slow is right before the node to remove`,
        slow === DUMMY
          ? `fast.next — none сразу же: fast на последнем узле, а slow не сдвинулся ни разу. Он всё ещё на dummy, значит, удалять нужно ${N_BACK}-й с конца узел — саму голову`
          : `fast.next — none: fast на последнем узле, а slow прямо перед удаляемым`,
      );
      break;
    }
    push(6, `fast.next is ${name(fn)}, not none: go on`, `fast.next — ${name(fn)}, не none: продолжаем`);
    const s0: number = slow;
    slow = next[s0] ?? NONE;
    push(7, `slow moves to ${name(slow)}`, `slow переходит на ${name(slow)}`, [[s0, slow, 'cur']]);
    const f0: number = fast;
    fast = fn;
    push(8, `fast moves to ${name(fast)}: the gap stays ${N_BACK}`, `fast переходит на ${name(fast)}: разрыв по-прежнему ${N_BACK}`, [[f0, fast, 'alt']]);
  }
  const s: number = slow;
  const target = next[s] ?? NONE;
  removed = target;
  next[s] = next[target] ?? NONE;
  push(
    9,
    s === DUMMY
      ? `dummy.next = ${name(next[s] ?? NONE)}: the head ${name(target)} drops out. Without the dummy there would be no node before the head to do this`
      : `${name(s)}.next = ${name(next[s] ?? NONE)}: node ${name(target)} drops out`,
    s === DUMMY
      ? `dummy.next = ${name(next[s] ?? NONE)}: голова ${name(target)} выпадает из списка. Без dummy перед головой не нашлось бы узла, чтобы так сделать`
      : `${name(s)}.next = ${name(next[s] ?? NONE)}: узел ${name(target)} выпадает из списка`,
    [],
    true,
  );
  push(
    10,
    `Return dummy.next, not head: head is still the removed ${name(target)}. The list is ${listFrom(next).join(' → ')}`,
    `Возвращаем dummy.next, а не head: head всё ещё указывает на удалённый ${name(target)}. Список: ${listFrom(next).join(' → ')}`,
    [],
    false,
    true,
  );
  return f;
}

function render(view: View): string {
  let s = '';
  const spot = (i: number): Spot => (i === DUMMY ? boxAt(X(DUMMY), Y, 22) : i === NONE ? boxAt(X(NONE), Y, 18, 9) : circleAt(X(i), Y, R));
  for (let i = 0; i <= L; i++) {
    const j = view.next[i] ?? NONE;
    if (i === view.removed) {
      s += link(spot(i), spot(i + 1), 'out');
      continue;
    }
    if (j !== i + 1) {
      // The relinked node hops over the removed one.
      s += hop(spot(i), spot(j), view.hot ? 'cur' : 'new', 34);
      continue;
    }
    const kind: EdgeKind = view.moved.find(([a, b]) => a === i && b === j)?.[2] ?? 'new';
    s += link(spot(i), spot(j), kind);
  }
  s += noneBox(X(NONE), Y);
  s += labelBox(boxAt(X(DUMMY), Y, 22), view.done ? 'new' : view.slow === DUMMY ? 'cur' : view.fast === DUMMY ? 'alt' : 'new', 'dummy');
  VALS.forEach((v, k) => {
    const i = k + 1;
    const st: CellState = i === view.removed ? 'out' : view.done ? 'done' : i === view.slow ? 'cur' : i === view.fast ? 'alt' : 'new';
    s += circle(spot(i), st, v);
  });
  // head goes under its node: the arc over the removed head would cross a label above it.
  const list: Tag[] = [{ at: spot(1), name: 'head' }];
  if (!view.done) {
    if (view.slow !== null) list.push({ at: spot(view.slow), name: 'slow' });
    if (view.fast !== null) list.push({ at: spot(view.fast), name: 'fast' });
  }
  s += tags(list);
  return svg(Y + R + 40, s, VALS.join(' → '));
}

const walkthrough: Walkthrough<View> = {
  slug: 'remove-nth-node-from-end-of-list',
  pattern: 'fast-slow',
  titleRu: 'Удаление N-го узла с конца списка',
  hook: T('fast starts n nodes ahead of slow on a dummy; when fast is last, slow is before the target: O(L).', 'fast уходит на n узлов вперёд, и когда он на последнем, slow стоит перед удаляемым, O(L).'),
  retold: T(
    `You get the head of a linked list and a number n. Remove the n-th node counting from the end, where the last node is the 1st, and return the head of what is left. Our example: ${VALS.join(' → ')}, n = ${N_BACK} — the ${ordEn(N_BACK)} from the end is the head ${VALS[0]}, and the answer is ${want().join(' → ')}.`,
    `Дана голова связного списка и число n. Нужно удалить n-й узел с конца, где последний — 1-й, и вернуть голову того, что осталось. Наш пример: ${VALS.join(' → ')}, n = ${N_BACK} — ${N_BACK}-й с конца узел — это голова ${VALS[0]}, и ответ ${want().join(' → ')}.`,
  ),
  example: T(
    `remove the ${ordEn(N_BACK)} node from the end of ${VALS.join(' → ')}: n is the whole length, so it is the head.`,
    `удалить ${N_BACK}-й с конца узел в ${VALS.join(' → ')}: n равно длине списка, поэтому это голова.`,
  ),
  why: {
    en: [
      'fast starts n nodes ahead and both then move one step at a time, so the gap stays n. When fast is on the last node, slow is n + 1 from the end: right before the node to remove.',
      'To remove a node you relink the node in front of it. The dummy gives even the head a node in front, so n equal to the length needs no special case: slow simply never leaves the dummy.',
      'For the same reason the answer is dummy.next, not head: when the head is removed, head still points at it.',
    ],
    ru: [
      'fast стартует на n узлов впереди, дальше оба идут по одному шагу, и разрыв остаётся n. Когда fast на последнем узле, slow — (n + 1)-й с конца, прямо перед удаляемым.',
      'Чтобы удалить узел, перецепляют узел перед ним. Фиктивный узел даёт такой узел даже голове, поэтому n, равное длине, не требует отдельного случая: slow просто не уходит с dummy.',
      'По той же причине ответ — dummy.next, а не head: когда удалена голова, head всё ещё указывает на неё.',
    ],
  },
  complexity: T(
    'Time O(L), L the length of the list: fast walks it once, and slow walks behind it. Memory O(1): two pointers and one dummy node.',
    'Время O(L), где L — длина списка: fast проходит его один раз, а slow идёт следом. Память O(1): два указателя и один фиктивный узел.',
  ),
  code: [
    'function removeNthFromEnd(head, n):',
    '    dummy = new node whose next is head',
    '    fast = dummy',
    '    slow = dummy',
    '    repeat n times:',
    '        fast = fast.next',
    '    while fast.next is not none:',
    '        slow = slow.next',
    '        fast = fast.next',
    '    slow.next = slow.next.next',
    '    return dummy.next',
  ],
  legend: [
    ['cur', T('slow', 'slow')],
    ['alt', T('fast', 'fast')],
    ['out', T('removed node', 'удалённый узел')],
    ['done', T('the list returned', 'итоговый список')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last ? listFrom(last.view.next) : [];
    return last?.line === 10 && got.join() === want().join() ? { ok: true } : { ok: false, msg: `list ${got.join(' → ')}, brute force ${want().join(' → ')}` };
  },
};

export default walkthrough;
