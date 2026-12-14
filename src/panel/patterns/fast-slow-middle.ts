import { T, svg, text, node, edge, pointer, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

type Move = [number, number, EdgeKind];
type View = { slow: number | null; fast: number | null; moved: Move[]; found: boolean };

const VALS = [1, 2, 3, 4, 5, 6];
const N = VALS.length;
// Index N stands for none, the empty pointer after the last node.
const NONE = N;
const R = 14;
const Y = 56;
const X = (i: number): number => 30 + i * 44;
const NONE_X = X(NONE) + 4;
const nextOf = (i: number): number => (i < N ? i + 1 : NONE);
const name = (i: number | null): string => (i === null ? show(i) : i === NONE ? 'none' : String(VALS[i]));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  const push = (line: number, en: string, ru: string, moved: Move[] = [], found = false): void => {
    f.push({ line, vars: [['slow', name(slow)], ['fast', name(fast)]], cap: T(en, ru), view: { slow, fast, moved, found } });
  };

  slow = 0;
  push(1, `Slow starts at the head: ${name(slow)}`, `Ставим slow на голову списка: ${name(slow)}`);
  fast = 0;
  push(2, `Fast starts at the head too: ${name(fast)}`, `Ставим fast туда же: ${name(fast)}`);
  let steps = 0;
  for (;;) {
    if (fast === NONE) {
      push(3, 'Fast is none: it has run off the end, stop', 'fast стал none: он вышел за конец списка, выходим');
      break;
    }
    const mid = nextOf(fast);
    if (mid === NONE) {
      push(3, `Fast is on the last node ${name(fast)}, fast.next is none: stop`, `fast на последнем узле ${name(fast)}, fast.next — none: выходим`);
      break;
    }
    push(
      3,
      `Fast (${name(fast)}) and fast.next (${name(mid)}) both exist: go on`,
      `fast (${name(fast)}) и fast.next (${name(mid)}) есть: продолжаем`,
    );
    const s0 = slow;
    slow = nextOf(slow);
    steps += 1;
    push(
      4,
      slow === fast ? `Slow moves one step to ${name(slow)}, where fast is still waiting` : `Slow moves one step to ${name(slow)}`,
      slow === fast ? `Сдвигаем slow на один шаг: на ${name(slow)}, где пока стоит fast` : `Сдвигаем slow на один шаг: на ${name(slow)}`,
      [[s0, slow, 'cur']],
    );
    const f0 = fast;
    fast = nextOf(mid);
    push(
      5,
      fast === NONE
        ? `Fast moves two steps, to ${name(mid)} and then off the end to none`
        : `Fast moves two steps, to ${name(mid)} and ${name(fast)}: it is ${2 * steps} steps from the head, slow is ${steps}`,
      fast === NONE
        ? `Сдвигаем fast на два шага: на ${name(mid)} и дальше за конец списка, на none`
        : `Сдвигаем fast на два шага, на ${name(mid)} и ${name(fast)}: он в ${2 * steps} шагах от головы, slow — в ${steps}`,
      [[f0, mid, 'alt'], [mid, fast, 'alt']],
    );
  }
  const even = N % 2 === 0;
  push(
    6,
    even
      ? `Return slow: node ${name(slow)}, the second of the two middle nodes ${name(slow - 1)} and ${name(slow)}`
      : `Return slow: node ${name(slow)}, the middle of the list`,
    even
      ? `Возвращаем slow: узел ${name(slow)}, второй из двух средних, ${name(slow - 1)} и ${name(slow)}`
      : `Возвращаем slow: узел ${name(slow)}, середина списка`,
    [],
    true,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'middle',
  label: T('Middle', 'Середина'),
  example: T(
    `find the middle node of the linked list ${VALS.join(' → ')} in one pass, without knowing its length. If there are two middle nodes, return the second. Answer: 4.`,
    `найти средний узел связного списка ${VALS.join(' → ')} за один проход, не зная его длины. Если средних два, вернуть второй. Ответ: 4.`,
  ),
  idea: T(
    'The same, but to find the middle: the fast pointer moves twice as fast, so when it reaches the end, the slow one is exactly halfway. The length need not be known.',
    'То же, но ищем середину: быстрый указатель идёт вдвое быстрее, поэтому, когда он дошёл до конца, медленный стоит ровно посередине. Длину списка заранее знать не нужно.',
  ),
  how: {
    en: [
      'Start both pointers at the head.',
      'Loop while fast and fast.next both exist: move slow by one and fast by two.',
      'When the loop stops, slow is the middle. With an odd length fast stops on the last node; with an even length it steps off to none, and slow is on the second of the two middle nodes.',
      'The same trick splits a list in half: to check a palindrome list, reverse the half after the middle and compare; to sort a list, sort both halves and merge them.',
    ],
    ru: [
      'Поставь оба указателя на голову списка.',
      'Повторяй, пока есть fast и fast.next: двигай slow на один узел, а fast на два.',
      'Когда цикл закончился, slow стоит на середине. При нечётной длине fast останавливается на последнем узле, при чётной уходит на none, а slow оказывается на втором из двух средних узлов.',
      'Тем же приёмом список делят пополам: чтобы проверить, палиндром ли он, разверни половину после середины и сравни; чтобы отсортировать, отсортируй обе половины и слей их.',
    ],
  },
  code: [
    'function middle(head):',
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
    return svg(106, s);
  },
  check(fs) {
    const vals: number[] = [];
    for (let i = 0; i !== NONE; i = nextOf(i)) vals.push(VALS[i] ?? 0);
    const brute = String(vals[Math.floor(vals.length / 2)]);
    const got = fs.at(-1)?.vars.find(([k]) => k === 'slow')?.[1];
    return got === brute ? { ok: true } : { ok: false, msg: `middle ${got}, brute force ${brute}` };
  },
};

export default variant;
