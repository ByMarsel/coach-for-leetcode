// 202. Happy Number, on our own example: the numbers are the nodes and «the sum of the squares of the digits» is
// the next link, so the card's slow and fast run on them. 1 leads to 1 itself, a loop of its own: fast waits there
// until slow arrives, and the meeting point tells happy from not.
import { T, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { loopList, pointerNames, stepper } from './loop-drawing.ts';
import type { Move } from './loop-drawing.ts';

const START = 7;
const next = (x: number): number => [...String(x)].reduce((sum, d) => sum + Number(d) ** 2, 0);
// next(97) = 9² + 7² = 130, written out.
const sum = (x: number): string => {
  const ds = [...String(x)];
  return ds.length === 1 ? `${x}² = ${next(x)}` : `${ds.map((d) => `${d}²`).join(' + ')} = ${next(x)}`;
};

// The numbers from START until one repeats: they are the list, and the last one leads back to BACK.
const CHAIN: number[] = [];
for (let x = START; !CHAIN.includes(x); x = next(x)) CHAIN.push(x);
const BACK = CHAIN.indexOf(next(CHAIN.at(-1) ?? START));
const N = CHAIN.length;
const nextOf = stepper(N, BACK);
const name = (i: number | null): string => (i === null ? '–' : String(CHAIN[i]));
const R = 16;
const Y = 66;
const X = (i: number): number => 30 + i * 58;
const LOOP_8 = '4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4';

type View = { slow: number | null; fast: number | null; moved: Move[]; met: boolean; answer: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  let answer: boolean | null = null;
  const push = (line: number, en: string, ru: string, moved: Move[] = [], met = false): void => {
    f.push({ line, vars: [['slow', name(slow)], ['fast', name(fast)]], cap: T(en, ru), view: { slow, fast, moved, met, answer } });
  };
  const value = (i: number): number => CHAIN[i] ?? 0;

  slow = 0;
  push(1, `slow = n = ${name(slow)}`, `slow = n = ${name(slow)}`);
  fast = nextOf(0);
  let waited = false;
  push(2, `fast = next(${START}) = ${sum(START)}: fast starts one step ahead`, `fast = next(${START}) = ${sum(START)}: fast начинает на шаг впереди`, [[0, fast, 'alt']]);
  for (;;) {
    if (slow === fast) {
      push(3, `slow and fast are both ${name(slow)}: they have met, stop`, `slow и fast оба равны ${name(slow)}: встретились, выходим`, [], true);
      break;
    }
    push(3, `slow = ${name(slow)}, fast = ${name(fast)}: not equal, go on`, `slow = ${name(slow)}, fast = ${name(fast)}: не равны, продолжаем`);
    const s0: number = slow;
    slow = nextOf(s0);
    const onFast = slow === fast;
    push(
      4,
      `slow = next(${name(s0)}) = ${sum(value(s0))}${onFast ? ': the number fast is on, but they are compared only after fast moves too' : ''}`,
      `slow = next(${name(s0)}) = ${sum(value(s0))}${onFast ? ': там же, где fast, но сравнивают их только после хода fast' : ''}`,
      [[s0, slow, 'cur']],
    );
    const f0: number = fast;
    const mid = nextOf(f0);
    fast = nextOf(mid);
    const stays = f0 === mid && mid === fast;
    const first = stays && !waited;
    if (stays) waited = true;
    push(
      5,
      first
        ? `fast = next(next(${name(f0)})), and next(1) = 1² = 1: fast stays on 1. 1 leads to itself, a loop of length one, and fast waits on it for slow`
        : stays
          ? `fast = next(next(1)) = 1: fast still waits on 1`
          : `fast = next(next(${name(f0)})): ${sum(value(f0))}, then ${sum(value(mid))}`,
      first
        ? `fast = next(next(${name(f0)})), а next(1) = 1² = 1: fast остаётся на 1. 1 ведёт сама в себя, это петля длины один, и fast ждёт на ней slow`
        : stays
          ? `fast = next(next(1)) = 1: fast всё ещё ждёт на 1`
          : `fast = next(next(${name(f0)})): ${sum(value(f0))}, потом ${sum(value(mid))}`,
      [[f0, mid, 'alt'], [mid, fast, 'alt']],
    );
  }
  answer = value(slow ?? 0) === 1;
  push(
    6,
    answer
      ? `Return slow == 1: true. They met on the loop 1 → 1, so ${START} is happy. A number that is not happy meets inside ${LOOP_8}, where there is no 1`
      : `Return slow == 1: false. They met on ${name(slow)}, inside a loop without 1`,
    answer
      ? `Возвращаем slow == 1: true. Встретились на петле 1 → 1, значит, ${START} — счастливое. Несчастливое число встретилось бы внутри ${LOOP_8}, где 1 нет`
      : `Возвращаем slow == 1: false. Встретились на ${name(slow)}, внутри петли без 1`,
    [],
    true,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'happy-number',
  pattern: 'fast-slow',
  titleRu: 'Счастливое число',
  hook: T('The digit-square chain always loops; slow and fast meet, and n is happy if on 1: O(log n).', 'Цепочка сумм квадратов цифр зацикливается; число счастливое, если указатели встретились на 1, O(log n).'),
  retold: T(
    `Take a positive number and replace it with the sum of the squares of its digits, again and again. The number is happy if this gets to 1, and not happy if it goes round and round without ever reaching 1. Return whether n is happy. Our example: n = ${START}, which goes ${CHAIN.join(' → ')} — the answer is true.`,
    `Берём положительное число и снова и снова заменяем его суммой квадратов его цифр. Число счастливое, если так получится 1, и несчастливое, если числа ходят по кругу и до 1 не доходят. Верни, счастливое ли n. Наш пример: n = ${START}, путь ${CHAIN.join(' → ')} — ответ true.`,
  ),
  example: T(
    `n = ${START}: each number leads to the sum of the squares of its digits, ${CHAIN.join(' → ')} → 1.`,
    `n = ${START}: каждое число ведёт к сумме квадратов своих цифр, ${CHAIN.join(' → ')} → 1.`,
  ),
  why: {
    en: [
      'Each number has exactly one next number, so the numbers form a linked list, and it cannot grow forever: a number with d digits leads to at most 81·d, less than the number itself once it has four digits. So the list soon drops below a thousand, stays there and sooner or later comes back to a number it has met.',
      'So every list ends in a loop, and 1 is a loop too: next(1) = 1. Slow and fast meet on whatever loop it is, and the answer is just whether they meet on 1.',
      `No set of seen numbers is needed: the two pointers find the loop. Every number that is not happy ends in the same loop, ${LOOP_8}.`,
    ],
    ru: [
      'У каждого числа ровно одно следующее, поэтому числа образуют связный список, и расти бесконечно он не может: число из d цифр ведёт не дальше 81·d, а это меньше самого числа, если в нём от четырёх цифр. Значит, список скоро опускается ниже тысячи, там и остаётся и рано или поздно возвращается к уже встреченному числу.',
      'Значит, любой такой список заканчивается петлёй, и 1 — тоже петля: next(1) = 1. Slow и fast встречаются на этой петле, какой бы она ни была, и ответ — встретились ли они на 1.',
      `Множество увиденных чисел не нужно: петлю находят два указателя. Все несчастливые числа приходят в одну и ту же петлю: ${LOOP_8}.`,
    ],
  },
  complexity: T(
    'Time O(log n): the first step reads the digits of n, about log n of them, and gives at most 81 per digit, under a thousand for any 32-bit n; from there the path and its loop are short. Memory O(1): two numbers.',
    'Время O(log n): первый шаг читает цифры n, их около log n, и даёт не больше 81 на цифру, меньше тысячи для любого 32-битного n; дальше и путь, и петля короткие. Память O(1): два числа.',
  ),
  code: [
    'function isHappy(n):',
    '    slow = n',
    '    fast = next(n)  // the sum of squared digits',
    '    while slow != fast:',
    '        slow = next(slow)',
    '        fast = next(next(fast))',
    '    return slow == 1',
  ],
  legend: [['cur', T('slow', 'slow')], ['alt', T('fast', 'fast')], ['done', T('where they meet', 'место встречи')]],
  frames,
  render(view) {
    const states: CellState[] = CHAIN.map((_, i) => (i === view.slow ? (view.met ? 'done' : 'cur') : i === view.fast ? 'alt' : 'new'));
    const body = loopList({ labels: CHAIN, back: BACK, x: X, y: Y, r: R, states, moved: view.moved, names: pointerNames(view.slow, view.fast), head: 'n' });
    return svg(Y + R + 40, body, `${CHAIN.join(' → ')} → ${CHAIN[BACK]}`);
  },
  check(fs) {
    const seen = new Set<number>();
    let x = START;
    while (x !== 1 && !seen.has(x)) {
      seen.add(x);
      x = [...String(x)].reduce((s, d) => s + Number(d) * Number(d), 0);
    }
    const brute = x === 1;
    const got = fs.at(-1)?.view.answer;
    return got === brute ? { ok: true } : { ok: false, msg: `happy ${got}, brute force ${brute}` };
  },
};

export default walkthrough;
