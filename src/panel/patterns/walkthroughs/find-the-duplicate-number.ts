// 287. Find the Duplicate Number, on our own example: index i leads to nums[i], so the array is a linked list that
// starts at index 0. Two cells hold the duplicate, so two links lead into it: that is where the loop starts, and
// the card's slow and fast find it as in Linked List Cycle II. The last step shows the two cells side by side.
import { T, array, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { loopList, pointerNames } from './loop-drawing.ts';
import type { Move } from './loop-drawing.ts';

const NUMS = [3, 5, 4, 6, 1, 2, 1];
const at = (i: number): number => NUMS[i] ?? 0;
// The indices in the order the links visit them from index 0, and each index's place in that row.
const CHAIN: number[] = [];
for (let i = 0; !CHAIN.includes(i); i = at(i)) CHAIN.push(i);
const PLACE = new Map(CHAIN.map((idx, p) => [idx, p]));
const place = (i: number): number => PLACE.get(i) ?? 0;
const BACK = place(at(CHAIN.at(-1) ?? 0));
const R = 14;
const ROW_Y = 22;
const Y = 122;
const X = (p: number): number => 36 + p * 48;

type View = { slow: number | null; fast: number | null; moved: Move[]; met: boolean; dup: number[]; answer: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let slow: number | null = null;
  let fast: number | null = null;
  let answer: number | null = null;
  let dup: number[] = [];
  const show = (v: number | null): string => (v === null ? '–' : String(v));
  // A link from index a to index b, drawn on the row of indices.
  const mv = (a: number, b: number, kind: 'cur' | 'alt'): Move => [place(a), place(b), kind];
  const push = (line: number, en: string, ru: string, moved: Move[] = [], met = false): void => {
    f.push({ line, vars: [['slow', show(slow)], ['fast', show(fast)]], cap: T(en, ru), view: { slow, fast, moved, met, dup: [...dup], answer } });
  };

  slow = at(0);
  push(
    1,
    `No cell holds 0, so no link leads into index 0: it is the head of the list. slow = nums[0] = ${slow}`,
    `Ни в одной ячейке нет 0, поэтому в индекс 0 не ведёт ни одна ссылка: это голова списка. slow = nums[0] = ${slow}`,
    [mv(0, slow, 'cur')],
  );
  fast = at(at(0));
  push(2, `fast = nums[nums[0]] = nums[${at(0)}] = ${fast}: two links from 0`, `fast = nums[nums[0]] = nums[${at(0)}] = ${fast}: две ссылки от 0`, [mv(0, at(0), 'alt'), mv(at(0), fast, 'alt')]);
  for (;;) {
    const s0: number = slow;
    const f0: number = fast;
    if (s0 === f0) {
      push(3, `slow = fast = ${s0}: they have met inside the loop`, `slow = fast = ${s0}: встретились внутри петли`, [], true);
      break;
    }
    push(3, `slow = ${s0}, fast = ${f0}: not equal, go on`, `slow = ${s0}, fast = ${f0}: не равны, продолжаем`);
    slow = at(s0);
    const onFast = slow === f0;
    push(
      4,
      `slow = nums[${s0}] = ${slow}${onFast ? ': where fast is, but they are compared only after fast moves too' : ''}`,
      `slow = nums[${s0}] = ${slow}${onFast ? ': там же, где fast, но сравнивают их только после хода fast' : ''}`,
      [mv(s0, slow, 'cur')],
    );
    const mid = at(f0);
    fast = at(mid);
    push(5, `fast = nums[nums[${f0}]] = nums[${mid}] = ${fast}`, `fast = nums[nums[${f0}]] = nums[${mid}] = ${fast}`, [mv(f0, mid, 'alt'), mv(mid, fast, 'alt')]);
  }
  const meet: number = fast;
  slow = 0;
  push(
    6,
    `slow goes back to index 0, fast stays on ${meet}. From here both take one link at a time`,
    `slow возвращается на индекс 0, fast остаётся на ${meet}. Дальше оба идут по одной ссылке`,
  );
  for (;;) {
    const s0: number = slow;
    const f0: number = fast;
    if (s0 === f0) {
      push(7, `slow = fast = ${s0}: stop`, `slow = fast = ${s0}: выходим`, [], true);
      break;
    }
    push(7, `slow = ${s0}, fast = ${f0}: not equal, go on`, `slow = ${s0}, fast = ${f0}: не равны, продолжаем`);
    slow = at(s0);
    push(8, `slow = nums[${s0}] = ${slow}`, `slow = nums[${s0}] = ${slow}`, [mv(s0, slow, 'cur')]);
    fast = at(f0);
    if (slow === fast) {
      dup = [s0, f0];
      push(
        9,
        `fast = nums[${f0}] = ${fast}. Two different cells, nums[${s0}] and nums[${f0}], both hold ${fast}: slow came from the tail, fast from the loop, and both land on ${fast}, the duplicate`,
        `fast = nums[${f0}] = ${fast}. Две разные ячейки, nums[${s0}] и nums[${f0}], обе хранят ${fast}: slow пришёл с хвоста, fast — с петли, и оба попали в ${fast}, это и есть повтор`,
        [mv(f0, fast, 'alt')],
      );
    } else push(9, `fast = nums[${f0}] = ${fast}`, `fast = nums[${f0}] = ${fast}`, [mv(f0, fast, 'alt')]);
  }
  answer = slow;
  push(10, `Return ${slow}: the number that appears twice`, `Возвращаем ${slow}: число, которое встречается дважды`, [], true);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-the-duplicate-number',
  pattern: 'fast-slow',
  titleRu: 'Поиск повторяющегося числа',
  hook: T('Values are links between indices; the loop start found by fast and slow is the duplicate: O(n).', 'Значения — ссылки на индексы; начало цикла, найденное быстрым и медленным, и есть повтор, O(n).'),
  retold: T(
    `You get an array of n + 1 numbers, each from 1 to n, so at least one number repeats; exactly one value repeats, maybe more than twice. Find it without changing the array and with O(1) extra memory. Our example: [${NUMS.join(', ')}], n = ${NUMS.length - 1} — the answer is 1.`,
    `Дан массив из n + 1 чисел, каждое от 1 до n, поэтому какое-то число обязательно повторяется; повторяется ровно одно значение, возможно, больше двух раз. Найди его, не меняя массив и с O(1) дополнительной памяти. Наш пример: [${NUMS.join(', ')}], n = ${NUMS.length - 1} — ответ 1.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]: index i links to index nums[i]. Below, the indices in the order the links visit them from 0.`,
    `[${NUMS.join(', ')}]: индекс i ведёт к индексу nums[i]. Внизу — индексы в том порядке, в каком по ссылкам приходишь к ним от 0.`,
  ),
  why: {
    en: [
      'Every value is from 1 to n, so every link leads to a real index and none leads to 0: from 0 the links go on forever, through at most n + 1 indices, so they end in a loop.',
      'The loop starts at the index two links lead into: one from the tail and one from the end of the loop. Two cells hold that index, so it is the duplicate.',
      'Finding where a loop starts is Linked List Cycle II: meet inside, send slow back to the start, step both by one. The array is only read, and two indices are all the memory.',
    ],
    ru: [
      'Все значения от 1 до n, поэтому каждая ссылка ведёт на настоящий индекс и ни одна — на 0: от 0 по ссылкам можно идти бесконечно, а индексов всего n + 1, значит, путь уходит в петлю.',
      'Петля начинается в индексе, в который ведут две ссылки: одна с хвоста, другая с конца петли. Этот индекс записан в двух ячейках, значит, он и есть повтор.',
      'Найти начало петли — это Linked List Cycle II: встретиться внутри, вернуть slow в начало и вести обоих по одному шагу. Массив только читаем, а вся память — два индекса.',
    ],
  },
  complexity: T(
    'Time O(n): each loop takes at most about n steps, as in Linked List Cycle II. Memory O(1): two indices, and the array is not changed.',
    'Время O(n): каждый цикл делает не больше примерно n шагов, как в Linked List Cycle II. Память O(1): два индекса, массив не меняется.',
  ),
  code: [
    'function findDuplicate(nums):',
    '    slow = nums[0]',
    '    fast = nums[nums[0]]',
    '    while slow != fast:',
    '        slow = nums[slow]',
    '        fast = nums[nums[fast]]',
    '    slow = 0',
    '    while slow != fast:',
    '        slow = nums[slow]',
    '        fast = nums[fast]',
    '    return slow',
  ],
  legend: [
    ['cur', T('slow', 'slow')],
    ['alt', T('fast', 'fast')],
    ['done', T('the duplicate and its two cells', 'повтор и две его ячейки')],
  ],
  frames,
  render(view) {
    const cellState = (i: number): CellState => {
      // Only the two cells that hold the duplicate turn green; the cell at the index slow is on keeps slow's colour.
      if (view.dup.includes(i)) return 'done';
      if (i === view.slow) return 'cur';
      if (i === view.fast) return 'alt';
      return 'new';
    };
    const row = array({ values: NUMS, states: NUMS.map((_, i) => cellState(i)), y: ROW_Y, h: 34 });
    const states: CellState[] = CHAIN.map((idx) => (idx === view.slow ? (view.met ? 'done' : 'cur') : idx === view.fast ? 'alt' : 'new'));
    const names = pointerNames(view.slow === null ? null : place(view.slow), view.fast === null ? null : place(view.fast));
    const body = loopList({ labels: CHAIN, back: BACK, x: X, y: Y, r: R, states, moved: view.moved, names });
    return svg(Y + R + 40, row.svg + body, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    const counts = new Map<number, number>();
    for (const v of NUMS) counts.set(v, (counts.get(v) ?? 0) + 1);
    const brute = [...counts].find(([, c]) => c > 1)?.[0];
    const got = fs.at(-1)?.view.answer;
    return got === brute ? { ok: true } : { ok: false, msg: `duplicate ${got}, brute force ${brute}` };
  },
};

export default walkthrough;
