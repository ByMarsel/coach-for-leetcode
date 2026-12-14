import { T, svg, text, node, edge, pointer, show } from './core.ts';
import type { ContentLang, EdgeKind, Frame, Pattern } from './core.ts';
import middle from './fast-slow-middle.ts';
import gap from './fast-slow-gap.ts';

type Move = [number | null, number | null, EdgeKind];
type View = { slow: number | null; fast: number | null; moved: Move[]; met: boolean };

const NEXT: readonly (number | null)[] = [1, 2, 3, 4, 5, 6, 7, 2];
const R = 14;
const Y = 56;
const X = (i: number): number => 30 + i * 44;
const val = (i: number | null): number | null => (i === null ? null : i + 1);
const nextOf = (i: number | null): number | null => (i === null ? null : (NEXT[i] ?? null));

const arcAbove = (x1: number, x2: number, y: number, lift: number, kind: EdgeKind, arrow: boolean): string =>
  `<path class="ed-${kind}" fill="none" d="M${x1} ${y} C${x1} ${y - lift} ${x2} ${y - lift} ${x2} ${arrow ? y - 1 : y}"${arrow ? ` marker-end="url(#arr-${kind})"` : ''}/>`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  let cycle: boolean | null = null;
  const vars = (): [string, string][] => [['slow', show(val(slow))], ['fast', show(val(fast))], ['cycle', show(cycle)]];
  const push = (line: number, en: string, ru: string, moved: Move[] = [], met = false): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { slow, fast, moved, met } });
  };
  // A null target compares like 0 in the prototype, so it counts as going back.
  const step = (from: number, to: number | null, lang: ContentLang): string => {
    const back = to === null || to <= from;
    if (lang === 'en') return back ? `back to ${val(to)}` : `${val(to)}`;
    return back ? `обратно на ${val(to)}` : `на ${val(to)}`;
  };

  slow = 0;
  push(1, 'Slow starts at the head: 1', 'Ставим slow на голову списка: 1');
  fast = 0;
  push(2, 'Fast starts at the head too', 'Ставим fast туда же: 1');
  cycle = false;
  push(3, 'No meeting yet: cycle = false', 'Встречи пока не было: cycle = false');
  for (;;) {
    const mid = nextOf(fast);
    if (fast === null || mid === null) {
      push(4, 'Fast reached the end of the list', 'Дальше fast идти некуда: конец списка');
      break;
    }
    push(
      4,
      `Fast (${val(fast)}) and its next (${val(mid)}) exist`,
      `Есть fast (${val(fast)}) и следующий за ним (${val(mid)})`,
    );
    const s0 = slow;
    slow = nextOf(slow);
    push(
      5,
      slow === fast ? `Slow moves to ${val(slow)}, fast has not moved yet` : `Slow moves one step to ${val(slow)}`,
      slow === fast ? `Сдвигаем slow на ${val(slow)}, fast ещё не ходил` : `Сдвигаем slow на один шаг: теперь он на ${val(slow)}`,
      [[s0, slow, 'cur']],
    );
    const f0 = fast;
    fast = nextOf(mid);
    push(
      6,
      `Fast moves two steps: ${step(f0, mid, 'en')}, then ${step(mid, fast, 'en')}`,
      `Сдвигаем fast на два шага: ${step(f0, mid, 'ru')}, потом ${step(mid, fast, 'ru')}`,
      [[f0, mid, 'alt'], [mid, fast, 'alt']],
    );
    if (slow === fast) {
      push(7, `Both are at ${val(slow)}: they meet`, `Оба на ${val(slow)}: встретились`, [], true);
      cycle = true;
      push(8, 'Meeting means a cycle: cycle = true', 'Встретились, значит, цикл есть: cycle = true', [], true);
      push(9, 'No need to go further: stop', 'Дальше идти не нужно: выходим', [], true);
      break;
    }
    push(7, `Slow is at ${val(slow)}, fast at ${val(fast)}: not the same`, `Не совпали: slow на ${val(slow)}, fast на ${val(fast)}`);
  }
  push(
    10,
    cycle ? 'Return true: the list has a cycle' : 'Return false: the list has no cycle',
    cycle ? 'Возвращаем true: в списке есть цикл' : 'Возвращаем false: цикла нет',
    [],
    cycle,
  );
  return f;
}

const pattern: Pattern<View> = {
  id: 'fast-slow',
  group: 'lists',
  order: 2,
  name: T('Fast and slow pointers', 'Быстрый и медленный указатели'),
  short: T('Cycles and midpoints in linked lists', 'Цикл и середина связного списка'),
  example: T(
    'does the linked list have a cycle, so that following the arrows you go round forever and never reach the end? Check it without remembering the nodes you have passed. In the picture node 8 points back to 3. Answer: yes.',
    'есть ли в связном списке цикл — можно ли, идя по стрелкам, ходить по кругу и никогда не дойти до конца? Проверить, не запоминая пройденные узлы. На рисунке узел 8 указывает обратно на 3. Ответ: да.',
  ),
  label: T('Cycle', 'Цикл'),
  variants: [middle, gap],
  recognise: T(
    'a linked list, or any "go to the next" rule, and a question about a cycle, where it starts, or the middle, often with O(1) extra memory.',
    'связный список или любое правило «перейти к следующему» и вопрос про цикл, его начало или середину, часто с O(1) дополнительной памяти.',
  ),
  idea: T(
    'Send two pointers along the list at different speeds. If the list loops, the fast one catches up with the slow one; if not, it reaches the end. Nothing has to be remembered: two pointers are enough.',
    'Пускаем по списку два указателя с разной скоростью. Если в списке есть петля, быстрый догонит медленного, а если нет, дойдёт до конца. Ничего не нужно запоминать: хватает двух указателей.',
  ),
  how: {
    en: [
      'Start both pointers at the head.',
      'Each step, move slow by one and fast by two. Check first that fast and fast.next exist.',
      'If fast reaches the end, there is no cycle. At that moment slow is at the middle.',
      'If they meet, there is a cycle. To find where it starts, move one pointer back to the head and step both by one until they meet again.',
    ],
    ru: [
      'Поставь оба указателя на голову списка.',
      'На каждом шаге двигай slow на один узел, а fast на два. Сначала проверь, что fast и fast.next существуют.',
      'Если fast дошёл до конца, цикла нет. В этот момент slow стоит на середине.',
      'Если они встретились, цикл есть. Чтобы найти его начало, верни один указатель на голову и двигай оба по одному узлу до новой встречи.',
    ],
  },
  code: [
    'function hasCycle(head):',
    '    slow = head',
    '    fast = head',
    '    cycle = false',
    '    while fast and fast.next are not none:',
    '        slow = slow.next',
    '        fast = fast.next.next',
    '        if slow is fast:',
    '            cycle = true',
    '            break',
    '    return cycle',
  ],
  legend: [['cur', T('slow', 'slow')], ['alt', T('fast', 'fast')], ['done', T('where they meet', 'место встречи')]],
  frames,
  render(view) {
    let s = text(X(0), Y - R - 12, 'head', 'ts');
    NEXT.forEach((j, i) => {
      if (j === null) return;
      const hit = view.moved.find(([a, b]) => a === i && b === j);
      const kind = hit ? hit[2] : 'new';
      s += j === i + 1 ? edge(X(i), Y, X(j), Y, kind, { r1: R, r2: R, arrow: true }) : arcAbove(X(i), X(j), Y - R, 40, kind, true);
    });
    NEXT.forEach((_, i) => {
      const state = i === view.slow ? (view.met ? 'done' : 'cur') : i === view.fast ? 'alt' : 'new';
      s += node(X(i), Y, R, state, val(i));
    });
    const names: Record<number, string[]> = {};
    if (view.slow !== null) names[view.slow] = ['slow'];
    if (view.fast !== null) (names[view.fast] ??= []).push('fast');
    for (const [i, list] of Object.entries(names)) s += pointer(X(+i), Y + R + 5, list.join(', '));
    return svg(106, s);
  },
  uses: [
    {
      name: T('Factoring numbers', 'Разложение чисел на множители'),
      text: T(
        "Pollard's rho method builds a sequence of numbers that sooner or later loops, and finds the loop with a slow and a fast pointer, without storing the numbers. SymPy has it, for example.",
        'Ро-метод Полларда строит последовательность чисел, которая рано или поздно зацикливается, и находит цикл медленным и быстрым указателями, не храня сами числа. Он есть, например, в SymPy.',
      ),
    },
    {
      name: T('Cryptography', 'Криптография'),
      text: T(
        'Pollard also adapted the rho method to discrete logarithms, and it is the best known general attack on elliptic-curve cryptography. 256-bit keys are chosen so that this attack runs out of time.',
        'Поллард приспособил ро-метод и к дискретному логарифму, и это лучшая известная общая атака на криптографию на эллиптических кривых. Ключи длиной 256 бит выбирают как раз так, чтобы ей не хватило времени.',
      ),
    },
  ],
  thumb() {
    const xs = [6, 18, 30, 42];
    let s = arcAbove(42, 18, 17.5, 13, 'alt', false);
    xs.forEach((x, i) => {
      const prev = xs[i - 1];
      if (prev !== undefined) s += edge(prev, 22, x, 22, 'new', { r1: 4.5, r2: 4.5 });
    });
    xs.forEach((x, i) => (s += node(x, 22, 4.5, i === 1 ? 'cur' : i === 3 ? 'alt' : 'new', '')));
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const seen = new Set<number>();
    let i: number | null = 0;
    while (i !== null && !seen.has(i)) {
      seen.add(i);
      i = nextOf(i);
    }
    const brute = i !== null;
    const got = fs.at(-1)?.vars.find(([k]) => k === 'cycle')?.[1] === 'true';
    return got === brute ? { ok: true } : { ok: false, msg: `cycle ${got}, brute force ${brute}` };
  },
};

export default pattern;
