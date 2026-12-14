// 55. Jump Game, on our own example: one running reach, as on the card. The zeros at indices 3 and 4 are traps for a
// walk that jumps from cell to cell, but reach is already 5 from index 1, so they are simply walked over. The run stops
// as soon as reach covers the last index, without looking at the cells after it.
import { T, edge, array, show, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NUMS = [1, 4, 2, 0, 0, 3, 0, 1];
const LAST = NUMS.length - 1;
const CW = 32;
const Y = 56;

type View = { states: CellState[]; ptrs: [number | null, string][]; jump: [number, number] | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let last: number | null = null;
  let reach: number | null = null;
  let i: number | null = null;
  let won = false;
  const vars = (): [string, string][] => [
    ['last', show(last)],
    ['reach', show(reach)],
    ['i', show(i)],
  ];
  const push = (line: number, en: string, ru: string, jump: [number, number] | null = null): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: NUMS.map((_, j): CellState => {
          if (won) return j === LAST ? 'done' : i !== null && j <= i ? 'done' : 'fr';
          if (j === i) return 'cur';
          if (i !== null && j < i) return 'done';
          return reach !== null && j <= reach ? 'fr' : 'new';
        }),
        ptrs: [
          [i, 'i'],
          [reach === null ? null : Math.min(reach, LAST), reach !== null && reach > LAST ? `reach ${reach}` : 'reach'],
        ],
        jump,
      },
    });
  };

  last = LAST;
  push(1, `The goal is index ${LAST}: last = ${LAST}`, `Цель — индекс ${LAST}: last = ${LAST}`);
  reach = 0;
  push(2, 'Only index 0 is reachable so far: reach = 0', 'Пока достижим только индекс 0: reach = 0');
  for (const [k, v] of NUMS.entries()) {
    i = k;
    push(3, `Index ${k}, value ${v}`, `Индекс ${k}, значение ${v}`);
    if (k > reach) {
      push(4, `${k} > ${reach}: index ${k} is out of reach`, `${k} > ${reach}: индекс ${k} недостижим`);
      push(5, 'Stuck: return false', 'Застряли: возвращаем false');
      return f;
    }
    const trap = v === 0;
    push(
      4,
      trap ? `${k} ≤ ${reach}: index ${k} is reachable, though its 0 jumps nowhere` : `${k} ≤ ${reach}: index ${k} is reachable`,
      trap ? `${k} ≤ ${reach}: индекс ${k} достижим, хотя его 0 никуда не прыгает` : `${k} ≤ ${reach}: индекс ${k} достижим`,
    );
    const to = k + v;
    const old = reach;
    reach = Math.max(old, to);
    const jump: [number, number] | null = v ? [k, Math.min(to, LAST)] : null;
    if (trap)
      push(
        6,
        `${k} + 0 = ${k}: a dead end on its own, but reach stays ${old} thanks to an earlier jump`,
        `${k} + 0 = ${k}: сам по себе тупик, но reach остаётся ${old} благодаря прыжку раньше`,
      );
    else
      push(
        6,
        to > old ? `${k} + ${v} = ${to}: reach is now ${to}` : `${k} + ${v} = ${to} is not past ${old}: reach stays ${old}`,
        to > old ? `${k} + ${v} = ${to}: теперь reach = ${to}` : `${k} + ${v} = ${to} не дальше ${old}: reach остаётся ${old}`,
        jump,
      );
    if (reach >= LAST) {
      push(7, `${reach} ≥ ${LAST}: the last index is covered`, `${reach} ≥ ${LAST}: последний индекс накрыт`, jump);
      won = true;
      push(
        8,
        `Return true, without looking at indices ${k + 1}..${LAST}`,
        `Возвращаем true, не глядя на индексы ${k + 1}..${LAST}`,
        jump,
      );
      return f;
    }
    push(7, `${reach} < ${LAST}: not there yet`, `${reach} < ${LAST}: ещё не дотянулись`);
  }
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'jump-game',
  pattern: 'greedy',
  titleRu: 'Игра в прыжки',
  hook: T('Keep the farthest reachable index; if i ever passes it, the end is out of reach: O(n).', 'Храним самый дальний достижимый индекс; если i его обогнал, до конца не дойти, — O(n).'),
  retold: T(
    `You stand on the first cell of an array. Each number is the longest jump you may make from its cell; any shorter jump is fine too. Can you get to the last cell? Our example: [${NUMS.join(', ')}] — yes: 0 → 1 → 5 → 7. The zeros at indices 3 and 4 do not matter, as you can jump over them.`,
    `Вы стоите на первой клетке массива. Каждое число — самый длинный прыжок из его клетки, прыгать короче тоже можно. Получится ли добраться до последней клетки? Наш пример: [${NUMS.join(', ')}] — да: 0 → 1 → 5 → 7. Нули на индексах 3 и 4 не мешают: их можно перепрыгнуть.`,
  ),
  example: T(
    `[${NUMS.join(', ')}]. reach is the farthest index known to be reachable; the arc is the longest jump from i.`,
    `[${NUMS.join(', ')}]. reach — самый дальний индекс, до которого точно можно дойти; дуга — самый длинный прыжок из i.`,
  ),
  why: {
    en: [
      'Every index up to reach can be landed on: a jump to reach can be cut short anywhere. So it is enough to keep one number, not a set of cells.',
      'A cell with 0 is a dead end only if nothing jumps past it. Taking the farthest reach of all the cells seen so far keeps you off it whenever you can be.',
      'If i is ever beyond reach, nothing before i jumps that far and nothing after i is reachable at all, so the answer is false. Once reach covers the last index, the answer is true and the rest of the array does not matter.',
    ],
    ru: [
      'На любой индекс до reach можно встать: прыжок до reach можно оборвать где угодно. Поэтому хватает одного числа, а не множества клеток.',
      'Клетка с 0 — тупик, только если её никто не перепрыгивает. Самый дальний reach по всем пройденным клеткам обходит её всякий раз, когда это вообще возможно.',
      'Если i оказался дальше reach, ни одна клетка до i так далеко не прыгает, а после i ничего не достижимо, и ответ — false. Как только reach накрыл последний индекс, ответ — true, остаток массива уже не важен.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, and it may stop early. Memory O(1): only reach and i.',
    'Время O(n): один проход, и он может закончиться раньше. Память O(1): только reach и i.',
  ),
  code: [
    'function canJump(nums):',
    '    last = len(nums) - 1',
    '    reach = 0',
    '    for i from 0 to last:',
    '        if i > reach:',
    '            return false',
    '        reach = max(reach, i + nums[i])',
    '        if reach >= last:',
    '            return true',
  ],
  legend: [
    ['new', T('not reachable yet', 'пока недостижим')],
    ['fr', T('reachable', 'достижим')],
    ['cur', T('current index i', 'текущий индекс i')],
    ['done', T('passed, or the goal', 'пройден или цель')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, y: Y, w: CW, gap: 6, h: 36, x0: 31, ptrs: view.ptrs });
    let s = a.svg;
    if (view.jump) {
      const [from, to] = view.jump;
      s += edge(a.X(from) + CW / 2, Y - 22, a.X(to) + CW / 2, Y - 22, 'cur', { arrow: true, curve: -36 });
    }
    return svg(130, s, `[${NUMS.join(', ')}]`);
  },
  check(fs) {
    // Every way to jump, cell by cell.
    const can = NUMS.map((_, j) => j === 0);
    NUMS.forEach((v, j) => {
      if (can[j]) for (let t = j + 1; t <= Math.min(j + v, LAST); t++) can[t] = true;
    });
    const last = fs.at(-1);
    const got = last?.line === 8 ? true : last?.line === 5 ? false : null;
    return got === can[LAST] ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${can[LAST]}` };
  },
};

export default walkthrough;
