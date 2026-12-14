// 142. Linked List Cycle II, on our own example: slow and fast meet inside the loop, then slow goes back to the head
// and both walk one step at a time. The head and the meeting point are the same number of steps from the loop's
// start, so the second meeting is exactly there.
import { T, svg } from '../core.ts';
import type { CellState, ContentLang, Frame, Walkthrough } from '../core.ts';
import { loopList, pointerNames, stepper, stepsEn, stepsRu } from './loop-drawing.ts';
import type { Move } from './loop-drawing.ts';

const VALS = [2, 6, 9, 5, 1, 8, 3];
// The last node, 3, points back to 5: the loop starts there.
const BACK = 3;
const N = VALS.length;
const R = 14;
const Y = 62;
const X = (i: number): number => 30 + i * 48;
const nextOf = stepper(N, BACK);
const name = (i: number | null): string => (i === null ? '–' : String(VALS[i]));
// Steps from node i to the loop's start, going forward.
const toStart = (i: number): number => {
  let k = 0;
  for (let j = i; j !== BACK; j = nextOf(j)) k++;
  return k;
};

type View = { slow: number | null; fast: number | null; moved: Move[]; met: boolean; answer: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  let answer: number | null = null;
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
  push(2, `fast = head too, node ${name(fast)}`, `fast = head, тоже узел ${name(fast)}`);
  for (;;) {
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
    if (slow === fast) break;
    push(6, `Not the same node: slow is on ${name(slow)}, fast on ${name(fast)}`, `Не один узел: slow на ${name(slow)}, fast на ${name(fast)}`);
  }
  const meet: number = slow;
  push(
    6,
    `Both are on ${name(meet)}: the list loops. But ${name(meet)} is only where they met, not where the loop starts`,
    `Оба на ${name(meet)}: петля есть. Но ${name(meet)} — лишь место встречи, а не начало петли`,
    [],
    true,
  );
  slow = 0;
  const a = toStart(0);
  const d = toStart(meet);
  push(
    7,
    `slow goes back to the head, ${name(slow)}. The head is ${stepsEn(a)} from the loop's start, and ${name(meet)}, going round, is ${stepsEn(d)} from it too`,
    `slow возвращается на голову, ${name(slow)}. От головы до начала петли ${stepsRu(a)}, и от ${name(meet)}, если идти по кругу, тоже ${stepsRu(d)}`,
  );
  let walked = 0;
  for (;;) {
    if (slow === fast) {
      push(8, `slow and fast are both on ${name(slow)}: the first node they share is where the loop starts`, `slow и fast оба на ${name(slow)}: первый общий узел и есть начало петли`, [], true);
      break;
    }
    push(8, `slow is on ${name(slow)}, fast on ${name(fast)}: not yet`, `slow на ${name(slow)}, fast на ${name(fast)}: ещё нет`);
    const s0: number = slow;
    slow = nextOf(s0);
    walked += 1;
    push(9, `slow moves one step, to ${name(slow)}`, `slow делает один шаг: на ${name(slow)}`, [[s0, slow, 'cur']]);
    const f0: number = fast ?? 0;
    fast = nextOf(f0);
    push(
      10,
      `fast moves one step now too, ${step(f0, fast, 'en')}: both have walked ${stepsEn(walked)}`,
      `fast теперь тоже делает один шаг, ${step(f0, fast, 'ru')}: оба прошли ${stepsRu(walked)}`,
      [[f0, fast, 'alt']],
    );
  }
  answer = slow;
  push(
    11,
    `Return slow: the loop starts at node ${name(slow)}, index ${slow}`,
    `Возвращаем slow: петля начинается в узле ${name(slow)}, индекс ${slow}`,
    [],
    true,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'linked-list-cycle-ii',
  pattern: 'fast-slow',
  titleRu: 'Цикл в связном списке II',
  hook: T('After slow and fast meet, send slow to the head; one step each, they meet at the loop start: O(n).', 'После встречи slow и fast ставим slow в голову; шагая по одному, они сойдутся в начале цикла — O(n).'),
  retold: T(
    `You get the head of a linked list. If its last node points back to an earlier node, the list loops: return the node where the loop starts, the first one you come to twice. If the list ends in none, return none. Our example: ${VALS.join(' → ')}, and ${VALS[N - 1]} points back to ${VALS[BACK]} — the answer is the node ${VALS[BACK]}, index ${BACK}.`,
    `Дана голова связного списка. Если его последний узел указывает назад, на один из прежних узлов, в списке петля: верни узел, с которого она начинается, — первый, к которому придёшь дважды. Если список кончается на none, верни none. Наш пример: ${VALS.join(' → ')}, и ${VALS[N - 1]} указывает обратно на ${VALS[BACK]} — ответ узел ${VALS[BACK]}, индекс ${BACK}.`,
  ),
  example: T(
    `the list ${VALS.join(' → ')}, where ${VALS[N - 1]} points back to ${VALS[BACK]}.`,
    `список ${VALS.join(' → ')}, в котором ${VALS[N - 1]} указывает обратно на ${VALS[BACK]}.`,
  ),
  why: {
    en: [
      'Let a be the steps from the head to the loop\'s start and L the loop\'s length. When they meet, fast has walked twice as far as slow, and the extra distance is whole laps: slow has walked a multiple of L.',
      'So from the meeting point, a more steps bring slow to a + (a multiple of L), which is the loop\'s start. A pointer from the head reaches the start in the same a steps.',
      'Both move one step at a time in the second loop, so they first share a node exactly at the start, never earlier: before it one is still on the tail and the other on the loop.',
    ],
    ru: [
      'Пусть a — шагов от головы до начала петли, а L — длина петли. При встрече fast прошёл вдвое больше slow, и лишнее — это целые круги: slow прошёл кратное L.',
      'Значит, от места встречи ещё a шагов приведут slow в точку a + (кратное L), то есть в начало петли. Указатель с головы придёт туда за те же a шагов.',
      'Во втором цикле оба идут по одному шагу, поэтому впервые сходятся ровно в начале петли, не раньше: до него один ещё на хвосте, а другой на петле.',
    ],
  },
  complexity: T(
    'Time O(n): the first loop takes fewer than n rounds, as in Linked List Cycle, and the second exactly a, the length of the tail. Memory O(1): two pointers, no set of visited nodes.',
    'Время O(n): первый цикл делает меньше n раундов, как в Linked List Cycle, а второй ровно a, длину хвоста. Память O(1): два указателя и никакого множества посещённых узлов.',
  ),
  code: [
    'function detectCycle(head):',
    '    slow = head',
    '    fast = head',
    '    while fast and fast.next are not none:',
    '        slow = slow.next',
    '        fast = fast.next.next',
    '        if slow is fast:',
    '            slow = head',
    '            while slow is not fast:',
    '                slow = slow.next',
    '                fast = fast.next',
    '            return slow',
    '    return none',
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
    let i = 0;
    while (!seen.has(i)) {
      seen.add(i);
      i = i === N - 1 ? BACK : i + 1;
    }
    const got = fs.at(-1)?.view.answer;
    return got === i ? { ok: true } : { ok: false, msg: `start ${got}, brute force ${i}` };
  },
};

export default walkthrough;
