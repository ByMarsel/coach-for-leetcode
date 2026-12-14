// 141. Linked List Cycle, on our own example: slow and fast from the head. Once both are on the loop, fast is a few
// steps behind slow and gains exactly one step a round, so it lands on slow and never jumps over it.
import { T, svg } from '../core.ts';
import type { CellState, ContentLang, Frame, Walkthrough } from '../core.ts';
import { loopList, pointerNames, stepper, stepsEn, stepsRu } from './loop-drawing.ts';
import type { Move } from './loop-drawing.ts';

const VALS = [4, 9, 1, 7, 3, 8, 6];
// The last node, 6, points back to 1.
const BACK = 2;
const N = VALS.length;
const LOOP = N - BACK;
const R = 14;
const Y = 62;
const X = (i: number): number => 30 + i * 48;
const nextOf = stepper(N, BACK);
const name = (i: number | null): string => (i === null ? '–' : String(VALS[i]));
const onLoop = (i: number): boolean => i >= BACK;
// Steps fast still has to walk along the loop to reach slow.
const behind = (slow: number, fast: number): number => (((slow - fast) % LOOP) + LOOP) % LOOP;

type View = { slow: number | null; fast: number | null; moved: Move[]; met: boolean; answer: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  let answer: boolean | null = null;
  const push = (line: number, en: string, ru: string, moved: Move[] = [], met = false): void => {
    f.push({ line, vars: [['slow', name(slow)], ['fast', name(fast)]], cap: T(en, ru), view: { slow, fast, moved, met, answer } });
  };
  const step = (from: number, to: number, lang: ContentLang): string =>
    to <= from ? (lang === 'en' ? `back to ${name(to)}` : `обратно на ${name(to)}`) : lang === 'en' ? `to ${name(to)}` : `на ${name(to)}`;
  // slow can land on fast's node before fast has moved: that is not a meeting yet.
  const slowMoved = (to: number, onFast: boolean): [string, string] =>
    onFast
      ? [`slow moves one step, to ${name(to)}, where fast still stands: they are compared only after fast moves too`, `slow делает один шаг: на ${name(to)}, где пока стоит fast. Сравнивают их только после хода fast`]
      : [`slow moves one step, to ${name(to)}`, `slow делает один шаг: на ${name(to)}`];

  slow = 0;
  push(1, `slow = head, node ${name(slow)}`, `slow = head, узел ${name(slow)}`);
  fast = 0;
  push(2, `fast = head too: both start on ${name(fast)}`, `fast = head: оба стартуют с ${name(fast)}`);
  let gap: number | null = null;
  for (;;) {
    // The list loops, so fast never meets none here.
    const f0: number = fast ?? 0;
    const mid = nextOf(f0);
    push(3, `fast (${name(f0)}) and fast.next (${name(mid)}) both exist: go on`, `fast (${name(f0)}) и fast.next (${name(mid)}) есть: продолжаем`);
    const s0: number = slow ?? 0;
    slow = nextOf(s0);
    push(4, ...slowMoved(slow, slow === f0), [[s0, slow, 'cur']]);
    fast = nextOf(mid);
    push(
      5,
      `fast moves two steps: ${step(f0, mid, 'en')}, then ${step(mid, fast, 'en')}`,
      `fast делает два шага: ${step(f0, mid, 'ru')}, потом ${step(mid, fast, 'ru')}`,
      [[f0, mid, 'alt'], [mid, fast, 'alt']],
    );
    if (slow === fast) {
      push(
        6,
        `slow and fast are the same node, ${name(slow)}: fast has caught up with slow from behind`,
        `slow и fast — один и тот же узел, ${name(slow)}: fast догнал slow сзади`,
        [],
        true,
      );
      answer = true;
      push(7, 'Return true: only a list that loops brings fast back to slow', 'Возвращаем true: вернуть fast к slow может только список с петлёй', [], true);
      return f;
    }
    if (!onLoop(slow)) {
      push(6, `Not the same node: slow is on ${name(slow)}, fast on ${name(fast)}`, `Не один узел: slow на ${name(slow)}, fast на ${name(fast)}`);
      continue;
    }
    const now = behind(slow, fast);
    if (gap === null)
      push(
        6,
        `Not the same node, but both are on the loop now: going round the loop, fast is ${stepsEn(now)} behind slow. Each round fast walks 2 and slow 1, so the gap shrinks by one`,
        `Не один узел, но теперь оба на петле: если идти по кругу, fast отстаёт от slow на ${stepsRu(now)}. За раунд fast проходит 2, а slow 1, поэтому разрыв сокращается на один`,
      );
    else
      push(
        6,
        now === 1
          ? 'Not yet: fast is 1 step behind slow. Next round it gains one more and lands right on slow'
          : `Not yet: fast is ${stepsEn(now)} behind slow, one closer than before`,
        now === 1
          ? 'Пока нет: fast отстаёт на 1 шаг. В следующем раунде он отыграет ещё один и встанет ровно на slow'
          : `Пока нет: fast отстаёт на ${stepsRu(now)}, на один меньше, чем было`,
      );
    gap = now;
  }
}

const walkthrough: Walkthrough<View> = {
  slug: 'linked-list-cycle',
  pattern: 'fast-slow',
  titleRu: 'Цикл в связном списке',
  hook: T('Fast moves two steps and slow one, so on a loop the gap shrinks by one and fast lands on slow: O(n).', 'fast шагает на два, slow на один: в цикле разрыв сокращается на шаг, и fast попадает на slow, — O(n).'),
  retold: T(
    `You get the head of a linked list. The last node may point back to some earlier node instead of to none, and then walking the list never ends. Return true if the list loops like that and false if it ends. Our example: ${VALS.join(' → ')}, and ${VALS[N - 1]} points back to ${VALS[BACK]} — the answer is true.`,
    `Дана голова связного списка. Последний узел может указывать не на none, а назад, на один из прежних узлов, и тогда идти по списку можно бесконечно. Верни true, если в списке есть такая петля, и false, если он кончается. Наш пример: ${VALS.join(' → ')}, и ${VALS[N - 1]} указывает обратно на ${VALS[BACK]} — ответ true.`,
  ),
  example: T(
    `the list ${VALS.join(' → ')}, where ${VALS[N - 1]} points back to ${VALS[BACK]}.`,
    `список ${VALS.join(' → ')}, в котором ${VALS[N - 1]} указывает обратно на ${VALS[BACK]}.`,
  ),
  why: {
    en: [
      'If the list ends, fast gets to none first and the loop stops: false. The check of fast and fast.next comes first, so fast.next.next is never taken from none.',
      'If the list loops, both pointers end up going round the loop. Each round fast walks two steps and slow one, so the gap between them shrinks by exactly one: fast cannot jump over slow, it lands on it.',
      '«slow is fast» compares nodes, not values: two different nodes may hold the same number.',
    ],
    ru: [
      'Если список кончается, fast первым доходит до none, и цикл останавливается: false. Сначала проверяются fast и fast.next, поэтому fast.next.next от none никогда не берётся.',
      'Если в списке петля, оба указателя в итоге ходят по ней по кругу. За раунд fast делает два шага, а slow один, поэтому разрыв между ними сокращается ровно на один: перепрыгнуть slow fast не может, он встаёт на него.',
      '«slow is fast» сравнивает узлы, а не значения: в двух разных узлах может лежать одно и то же число.',
    ],
  },
  complexity: T(
    'Time O(n): fast catches slow before slow has gone once round the loop, so slow takes fewer than n steps and fast fewer than 2n. Memory O(1): two pointers and no set of visited nodes.',
    'Время O(n): fast догоняет slow раньше, чем slow обойдёт петлю один раз, поэтому slow делает меньше n шагов, а fast меньше 2n. Память O(1): два указателя и никакого множества посещённых узлов.',
  ),
  code: [
    'function hasCycle(head):',
    '    slow = head',
    '    fast = head',
    '    while fast and fast.next are not none:',
    '        slow = slow.next',
    '        fast = fast.next.next',
    '        if slow is fast:',
    '            return true',
    '    return false',
  ],
  legend: [['cur', T('slow', 'slow')], ['alt', T('fast', 'fast')], ['done', T('where they meet', 'место встречи')]],
  frames,
  render(view) {
    const states: CellState[] = VALS.map((_, i) => (i === view.slow ? (view.met ? 'done' : 'cur') : i === view.fast ? 'alt' : 'new'));
    const body = loopList({ labels: VALS, back: BACK, x: X, y: Y, r: R, states, moved: view.moved, names: pointerNames(view.slow, view.fast), head: 'head' });
    return svg(Y + R + 40, body, `${VALS.join(' → ')} → ${VALS[BACK]}`);
  },
  check(fs) {
    const seen = new Set<number>();
    let i: number | null = 0;
    while (i !== null && !seen.has(i)) {
      seen.add(i);
      i = i === N - 1 ? BACK : i + 1;
    }
    const brute = i !== null;
    const got = fs.at(-1)?.view.answer;
    return got === brute ? { ok: true } : { ok: false, msg: `cycle ${got}, brute force ${brute}` };
  },
};

export default walkthrough;
