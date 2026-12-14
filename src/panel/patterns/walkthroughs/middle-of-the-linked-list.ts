// 876. Middle of the Linked List, on our own example of even length: fast steps off the end onto none, and slow
// stands on the second of the two middle nodes, which is the one the problem asks for.
import { T, svg, text, node, edge, pointer } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { stepsEn, stepsRu } from './loop-drawing.ts';

type Move = [number, number, EdgeKind];
type View = { slow: number | null; fast: number | null; moved: Move[]; found: boolean };

const VALS = [5, 2, 7, 4, 9, 1, 6, 3];
const N = VALS.length;
// Index N stands for none, the empty pointer after the last node.
const NONE = N;
const R = 13;
const Y = 50;
const X = (i: number): number => 22 + i * 39;
const NONE_X = X(NONE) + 2;
const nextOf = (i: number): number => (i < N ? i + 1 : NONE);
const name = (i: number | null): string => (i === null ? '–' : i === NONE ? 'none' : String(VALS[i]));
const ordEn = (n: number): string => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  const push = (line: number, en: string, ru: string, moved: Move[] = [], found = false): void => {
    f.push({ line, vars: [['slow', name(slow)], ['fast', name(fast)]], cap: T(en, ru), view: { slow, fast, moved, found } });
  };

  slow = 0;
  push(1, `slow = head, node ${name(slow)}`, `slow = head, узел ${name(slow)}`);
  fast = 0;
  push(2, `fast = head too, node ${name(fast)}`, `fast = head, тоже узел ${name(fast)}`);
  let steps = 0;
  for (;;) {
    const f0: number = fast ?? NONE;
    if (f0 === NONE) {
      push(
        3,
        `fast is none: it has stepped off the end of the ${N} nodes, stop`,
        `fast — none: он сошёл с конца списка из ${N} узлов, выходим`,
      );
      break;
    }
    const mid = nextOf(f0);
    push(3, `fast (${name(f0)}) and fast.next (${name(mid)}) both exist: go on`, `fast (${name(f0)}) и fast.next (${name(mid)}) есть: продолжаем`);
    const s0: number = slow ?? 0;
    slow = nextOf(s0);
    steps += 1;
    push(
      4,
      slow === f0
        ? `slow moves one step, to ${name(slow)}, where fast still stands: ${stepsEn(steps)} from the head`
        : `slow moves one step, to ${name(slow)}: ${stepsEn(steps)} from the head`,
      slow === f0
        ? `slow делает шаг, на ${name(slow)}, где пока стоит fast: от головы ${stepsRu(steps)}`
        : `slow делает шаг, на ${name(slow)}: от головы ${stepsRu(steps)}`,
      [[s0, slow, 'cur']],
    );
    fast = nextOf(mid);
    push(
      5,
      fast === NONE
        ? `fast moves two steps: to ${name(mid)}, the last node, and on to none. It has walked ${stepsEn(2 * steps)}, slow exactly half of that`
        : `fast moves two steps, to ${name(mid)} and ${name(fast)}: ${stepsEn(2 * steps)} from the head, twice as far as slow`,
      fast === NONE
        ? `fast делает два шага: на ${name(mid)}, последний узел, и дальше на none. Он прошёл ${stepsRu(2 * steps)}, slow — ровно половину`
        : `fast делает два шага, на ${name(mid)} и ${name(fast)}: от головы ${stepsRu(2 * steps)}, вдвое больше, чем у slow`,
      [[f0, mid, 'alt'], [mid, fast, 'alt']],
    );
  }
  const s: number = slow ?? 0;
  push(
    6,
    `Return slow, node ${name(s)}: of the two middle nodes ${name(s - 1)} and ${name(s)}, the second, the ${ordEn(s + 1)} of ${N}. Stopping a round earlier would have left slow on ${name(s - 1)}, the first`,
    `Возвращаем slow, узел ${name(s)}: из двух средних узлов, ${name(s - 1)} и ${name(s)}, второй, ${s + 1}-й из ${N}. Остановись цикл на раунд раньше, slow остался бы на ${name(s - 1)}, первом`,
    [],
    true,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'middle-of-the-linked-list',
  pattern: 'fast-slow',
  titleRu: 'Середина связного списка',
  hook: T('Fast moves two nodes per round and slow one, so slow is in the middle when fast ends: O(n).', 'Быстрый идёт по два узла, медленный по одному: когда быстрый дошёл, медленный в середине, O(n).'),
  retold: T(
    `You get the head of a linked list. Return its middle node. When the length is even there are two middle nodes, and the answer is the second of them. Our example: ${VALS.join(' → ')}, eight nodes — the middle nodes are ${VALS[N / 2 - 1]} and ${VALS[N / 2]}, so the answer is the node ${VALS[N / 2]}.`,
    `Дана голова связного списка. Нужно вернуть его средний узел. Если длина чётная, средних узлов два, и ответ — второй из них. Наш пример: ${VALS.join(' → ')}, восемь узлов — средние узлы ${VALS[N / 2 - 1]} и ${VALS[N / 2]}, поэтому ответ — узел ${VALS[N / 2]}.`,
  ),
  example: T(`the list ${VALS.join(' → ')}, eight nodes.`, `список ${VALS.join(' → ')}, восемь узлов.`),
  why: {
    en: [
      'Every round fast walks two steps and slow one, so fast is always twice as far from the head as slow. When fast runs out of list, slow has covered half of it.',
      'With an even length fast stops on none, after n / 2 rounds: slow is then on node n / 2 + 1, the second middle. With an odd length fast stops on the last node and slow is on the only middle.',
      'The length is never counted: one pass, and the loop condition alone decides when to stop.',
    ],
    ru: [
      'За раунд fast делает два шага, а slow один, поэтому fast всегда вдвое дальше от головы, чем slow. Когда у fast кончается список, slow прошёл ровно половину.',
      'При чётной длине fast останавливается на none после n / 2 раундов: slow тогда на узле n / 2 + 1, втором из средних. При нечётной fast останавливается на последнем узле, а slow — на единственном среднем.',
      'Длину списка никто не считает: один проход, и когда остановиться, решает только условие цикла.',
    ],
  },
  complexity: T(
    'Time O(n): fast walks the list once, two nodes a round, and slow walks half of it. Memory O(1): two pointers.',
    'Время O(n): fast проходит список один раз, по два узла за раунд, а slow — половину. Память O(1): два указателя.',
  ),
  code: [
    'function middleNode(head):',
    '    slow = head',
    '    fast = head',
    '    while fast and fast.next are not none:',
    '        slow = slow.next',
    '        fast = fast.next.next',
    '    return slow',
  ],
  legend: [['cur', T('slow', 'slow')], ['alt', T('fast', 'fast')], ['done', T('the middle', 'середина')]],
  frames,
  render(view) {
    let s = text(X(0), Y - R - 12, 'head', 'ts');
    for (let i = 0; i < N; i++) {
      const j = nextOf(i);
      const kind = view.moved.find(([a, b]) => a === i && b === j)?.[2] ?? 'new';
      s += j === NONE ? edge(X(i), Y, NONE_X - 18, Y, kind, { r1: R, arrow: true }) : edge(X(i), Y, X(j), Y, kind, { r1: R, r2: R, arrow: true });
    }
    VALS.forEach((v, i) => {
      const state: CellState = i === view.slow ? (view.found ? 'done' : 'cur') : i === view.fast ? 'alt' : 'new';
      s += node(X(i), Y, R, state, v);
    });
    const nil: CellState = view.fast === NONE ? 'alt' : 'new';
    s += `<g class="st-${nil} nil"><rect x="${NONE_X - 18}" y="${Y - 9}" width="36" height="18" rx="5"/><text x="${NONE_X}" y="${Y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
    const at = (i: number): number => (i === NONE ? NONE_X : X(i));
    const names = new Map<number, string[]>();
    if (view.slow !== null) names.set(view.slow, ['slow']);
    if (view.fast !== null) names.set(view.fast, [...(names.get(view.fast) ?? []), 'fast']);
    for (const [i, list] of names) s += pointer(at(i), Y + R + 5, list.join(', '));
    return svg(Y + R + 40, s, VALS.join(' → '));
  },
  check(fs) {
    const brute = String(VALS[Math.floor(VALS.length / 2)]);
    const last = fs.at(-1);
    const got = last?.vars.find(([k]) => k === 'slow')?.[1];
    return last?.line === 6 && got === brute ? { ok: true } : { ok: false, msg: `middle ${got}, brute force ${brute}` };
  },
};

export default walkthrough;
