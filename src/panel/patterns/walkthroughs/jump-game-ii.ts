// 45. Jump Game II, on our own example: the card's running reach, now counted in jumps. end is how far the jumps so
// far can get, far is how far one more jump can get. When i walks up to end, one more jump is needed, and it goes to
// far, from whichever cell gave far: at i = 2 the second jump takes off from index 1, not from i.
import { T, edge, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [2, 4, 1, 2, 3, 1, 1, 0];
const N = NUMS.length;
const LAST = N - 1;
const CW = 32;
const Y = 56;

type Jump = { from: number; to: number; kind: 'cur' | 'alt' };
type View = { states: CellState[]; ptrs: [number | null, string][]; jump: Jump | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let jumps: number | null = null;
  let end: number | null = null;
  let far: number | null = null;
  let i: number | null = null;
  // The cell far comes from: the jump that end takes when it moves.
  let farFrom = 0;
  // Where the range of the current number of jumps starts.
  let start = 0;
  let over = false;
  const vars = (): [string, string][] => [
    ['jumps', show(jumps)],
    ['end', show(end)],
    ['far', show(far)],
    ['i', show(i)],
  ];
  const push = (line: number, en: string, ru: string, jump: Jump | null = null): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: NUMS.map((_, j): CellState => {
          if (over) return j === LAST ? 'done' : 'out';
          if (j === i) return 'cur';
          if (i !== null && j < i) return 'done';
          if (end !== null && j >= start && j <= end) return 'fr';
          if (end !== null && far !== null && j > end && j <= far) return 'alt';
          return 'new';
        }),
        ptrs: over ? [] : [[i, 'i'], [end, 'end'], [far, 'far']],
        jump,
      },
    });
  };

  jumps = 0;
  push(1, 'No jumps yet', 'Прыжков пока нет');
  end = 0;
  push(2, 'With 0 jumps only index 0 is reachable: end = 0', 'За 0 прыжков достижим только индекс 0: end = 0');
  far = 0;
  push(3, 'One more jump has not been looked at yet: far = 0', 'Куда достанет ещё один прыжок, пока не смотрели: far = 0');
  for (let k = 0; k <= N - 2; k++) {
    i = k;
    const v = NUMS[k] ?? 0;
    push(4, `Index ${k}, value ${v}`, `Индекс ${k}, значение ${v}`);
    const to = k + v;
    const arc: Jump | null = v ? { from: k, to: Math.min(to, LAST), kind: 'cur' } : null;
    if (to > far) {
      const old = far;
      far = to;
      farFrom = k;
      push(
        5,
        `${k} + ${v} = ${to} > ${old}: one more jump can now reach ${to}`,
        `${k} + ${v} = ${to} > ${old}: ещё один прыжок теперь достаёт до ${to}`,
        arc,
      );
    } else
      push(5, `${k} + ${v} = ${to} is not past ${far}: far stays ${far}`, `${k} + ${v} = ${to} не дальше ${far}: far остаётся ${far}`, arc);
    if (k !== end) {
      push(
        6,
        `${k} < end = ${end}: still within reach of jumps = ${jumps}`,
        `${k} < end = ${end}: всё ещё в пределах jumps = ${jumps}`,
      );
      continue;
    }
    push(
      6,
      `i = end = ${k}: here ends what jumps = ${jumps} can reach`,
      `i = end = ${k}: здесь кончается то, куда хватает jumps = ${jumps}`,
    );
    jumps += 1;
    push(7, `To go on, one more jump is needed: jumps = ${jumps}`, `Чтобы идти дальше, нужен ещё прыжок: jumps = ${jumps}`);
    start = end + 1;
    end = far;
    const takeoff: Jump = { from: farFrom, to: Math.min(far, LAST), kind: 'alt' };
    if (farFrom === k)
      push(8, `The jump goes from index ${k} to ${far}: end = ${far}`, `Прыжок идёт из индекса ${k} до ${far}: end = ${far}`, takeoff);
    else
      push(
        8,
        `The jump takes off from index ${farFrom}, not from i = ${k}: ${farFrom} + ${NUMS[farFrom]} = ${far}, so end = ${far}`,
        `Прыжок идёт из индекса ${farFrom}, а не из i = ${k}: ${farFrom} + ${NUMS[farFrom]} = ${far}, значит, end = ${far}`,
        takeoff,
      );
  }
  i = null;
  push(
    4,
    `The loop stops before index ${LAST}: standing on the last cell needs no jump from it`,
    `Цикл кончается до индекса ${LAST}: с последней клетки прыгать уже не нужно`,
  );
  over = true;
  push(9, `end = ${end} covers index ${LAST}: return ${jumps}`, `end = ${end} накрывает индекс ${LAST}: возвращаем ${jumps}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'jump-game-ii',
  pattern: 'greedy',
  titleRu: 'Игра в прыжки II',
  hook: T('Walk range by range like BFS: when i reaches end, add a jump and set end to far: O(n).', 'Идём по диапазонам, как в BFS: дойдя до end, добавляем прыжок и ставим end = far — O(n).'),
  retold: T(
    `You stand on the first cell of an array. Each number is the longest jump you may make from its cell; any shorter jump is fine too. The last cell can surely be reached. In how few jumps? Our example: [${NUMS.join(', ')}] — 3 jumps: 0 → 1 → 4 → 7. Two are not enough: after two jumps you get no farther than index 5.`,
    `Вы стоите на первой клетке массива. Каждое число — самый длинный прыжок из его клетки, прыгать короче тоже можно. До последней клетки точно можно добраться. За какое наименьшее число прыжков? Наш пример: [${NUMS.join(', ')}] — 3 прыжка: 0 → 1 → 4 → 7. Двух не хватит: за два прыжка дальше индекса 5 не уйти.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. end is the farthest index the jumps so far reach, far — the farthest one more jump reaches. The arc in the colour of i is its longest jump; the arc in the other colour is the jump counted when i reaches end.`,
    `[${NUMS.join(', ')}]. end — самый дальний индекс, куда доходят сделанные прыжки, far — куда достанет ещё один. Дуга цвета i — самый длинный прыжок из i, дуга другого цвета — прыжок, который засчитываем, когда i доходит до end.`,
  ),
  why: {
    en: [
      'The cells up to end are exactly those reachable in jumps jumps, and the cells after end up to far need one more. The run walks over the array range by range, like a breadth-first search, but without a queue.',
      'Which cell the next jump starts from is decided only when i reaches end: by then every cell of the range has been seen, and far is the farthest of their jumps. Nothing is chosen before all the options are known.',
      'The loop stops before the last index: landing on it ends the trip, and counting a jump from there would add one too many.',
    ],
    ru: [
      'Клетки до end — ровно те, до которых можно дойти за jumps прыжков, а клетки после end до far требуют ещё одного. Проход идёт по массиву отрезок за отрезком, как поиск в ширину, только без очереди.',
      'Из какой клетки будет следующий прыжок, решается только когда i дошёл до end: к этому моменту все клетки отрезка уже просмотрены, и far — самый дальний из их прыжков. Ничего не выбирается раньше, чем известны все варианты.',
      'Цикл кончается до последнего индекса: встать на него — значит дойти, а прыжок оттуда добавил бы лишний.',
    ],
  },
  complexity: T(
    'Time O(n): one pass over the array. Memory O(1): only jumps, end and far.',
    'Время O(n): один проход по массиву. Память O(1): только jumps, end и far.',
  ),
  code: [
    'function jump(nums):',
    '    jumps = 0',
    '    end = 0  // how far the jumps so far reach',
    '    far = 0  // how far one more jump reaches',
    '    for i from 0 to len(nums) - 2:',
    '        far = max(far, i + nums[i])',
    '        if i == end:',
    '            jumps = jumps + 1',
    '            end = far',
    '    return jumps',
  ],
  legend: [
    ['new', T('not reachable yet', 'пока недостижим')],
    ['fr', T('reached in jumps jumps', 'достижим за jumps прыжков')],
    ['alt', T('one more jump away', 'нужен ещё прыжок')],
    ['cur', T('current index i', 'текущий индекс i')],
    ['done', T('passed, or the goal', 'пройден или цель')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, y: Y, w: CW, gap: 6, h: 36, x0: 31, ptrs: view.ptrs });
    let s = a.svg;
    if (view.jump) {
      const { from, to, kind } = view.jump;
      s += edge(a.X(from) + CW / 2, Y - 22, a.X(to) + CW / 2, Y - 22, kind, { arrow: true, curve: -36 });
    }
    return svg(130, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    // Breadth-first search over the cells: the fewest jumps to each.
    const dist: number[] = NUMS.map((_, j) => (j === 0 ? 0 : Infinity));
    const queue = [0];
    for (let q = 0; q < queue.length; q++) {
      const j = queue[q] ?? 0;
      for (let t = j + 1; t <= Math.min(j + (NUMS[j] ?? 0), LAST); t++)
        if (dist[t] === Infinity) {
          dist[t] = (dist[j] ?? 0) + 1;
          queue.push(t);
        }
    }
    const last = fs.at(-1);
    const got = Number(last?.vars.find(([k]) => k === 'jumps')?.[1]);
    return last?.line === 9 && got === dist[LAST] ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${dist[LAST]}` };
  },
};

export default walkthrough;
