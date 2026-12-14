// 201. Bitwise AND of Numbers Range, on our own example: shift left and right until they agree, then shift back.
// The numbers between them are never read, yet every dropped column has a 0 in some number of the range.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const LEFT = 26;
const RIGHT = 30;
const RANGE = Array.from({ length: RIGHT - LEFT + 1 }, (_, k) => LEFT + k);
const BITS = RIGHT.toString(2).length;
const bin = (n: number): string => n.toString(2).padStart(BITS, '0');
const both = (n: number): string => `${n} = ${n.toString(2)}`;

const X0 = 104;
const CW = 30;
const GAP = 6;
const bitX = (k: number): number => X0 + k * (CW + GAP);
const rowY = (r: number): number => 8 + r * 34;
const RESULT_Y = rowY(RANGE.length) + 14;

type View = {
  // Low columns dropped from the left row, the right row, and the rows in between.
  dropL: number;
  dropR: number;
  dropMid: number;
  left: number;
  right: number;
  // At a comparison: the highest column where left and right differ, or 'same' once they agree.
  diff: number | 'same' | null;
  result: number | null;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left = LEFT;
  let right = RIGHT;
  let shift: number | null = null;
  let dropL = 0;
  let dropR = 0;
  let dropMid = 0;
  const vars = (): [string, string][] => [
    ['left', both(left)],
    ['right', both(right)],
    ['shift', show(shift)],
  ];
  const push = (line: number, en: string, ru: string, diff: View['diff'] = null, result: number | null = null): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { dropL, dropR, dropMid, left, right, diff, result } });
  };
  // The highest differing bit of left and right, as a drawn column.
  const highestDiff = (): number => BITS - 1 - dropL - Math.floor(Math.log2(left ^ right));

  shift = 0;
  push(
    1,
    `left = ${both(LEFT)}, right = ${both(RIGHT)}. Nothing is shifted yet`,
    `left = ${both(LEFT)}, right = ${both(RIGHT)}. Пока ничего не сдвинуто`,
  );
  for (;;) {
    if (left === right) {
      push(
        2,
        `left = right = ${left.toString(2)}: this is the start that every number from ${LEFT} to ${RIGHT} shares`,
        `left = right = ${left.toString(2)}: это начало, общее у всех чисел от ${LEFT} до ${RIGHT}`,
        'same',
      );
      break;
    }
    push(
      2,
      `left ≠ right: ${left.toString(2)} and ${right.toString(2)} differ, so the range has numbers with a 0 and with a 1 in that column`,
      `left ≠ right: ${left.toString(2)} и ${right.toString(2)} различаются, значит, в диапазоне есть числа и с 0, и с 1 в этом столбце`,
      highestDiff(),
    );
    const lowCol = BITS - 1 - dropMid;
    const zeroIn = RANGE.find((v) => bin(v)[lowCol] === '0');
    const was = left;
    left >>= 1;
    dropL++;
    push(
      3,
      `Drop the lowest bit of left: ${was.toString(2)} → ${left.toString(2)}. In the AND that bit is 0 anyway: ${zeroIn} has a 0 there`,
      `Отбрасываем младший бит left: ${was.toString(2)} → ${left.toString(2)}. В AND этот бит всё равно 0: у ${zeroIn} там 0`,
    );
    const wasR = right;
    right >>= 1;
    dropR++;
    push(4, `The same for right: ${wasR.toString(2)} → ${right.toString(2)}`, `То же для right: ${wasR.toString(2)} → ${right.toString(2)}`);
    shift++;
    dropMid++;
    push(5, `shift = ${shift}: that many zeros go back at the end`, `shift = ${shift}: столько нулей вернём в конце`);
  }
  const result = left << shift;
  push(
    6,
    `Put the ${shift} zeros back: ${left.toString(2)} << ${shift} = ${result.toString(2)} = ${result}. The numbers ${RANGE.slice(1, -1).join(', ')} were never read`,
    `Возвращаем ${shift} нуля: ${left.toString(2)} << ${shift} = ${result.toString(2)} = ${result}. Числа ${RANGE.slice(1, -1).join(', ')} мы так и не читали`,
    'same',
    result,
  );
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'bitwise-and-of-numbers-range',
  pattern: 'bits',
  titleRu: 'Побитовое И диапазона чисел',
  hook: T('Shift left and right down until they match, then shift the shared prefix back: O(log right).', 'Сдвигаем left и right вправо, пока не совпадут, и возвращаем общий префикс на место — O(log right).'),
  retold: T(
    `You get two numbers left ≤ right. Return the bitwise AND of every integer from left to right, both ends included. The range can hold billions of numbers, so going through them is too slow. Our example: left = ${LEFT}, right = ${RIGHT} — the answer is ${RANGE.reduce((p, q) => p & q)}.`,
    `Даны два числа left ≤ right. Нужно вернуть побитовое AND всех целых от left до right, оба конца включительно. В диапазоне могут быть миллиарды чисел, поэтому перебирать их слишком долго. Наш пример: left = ${LEFT}, right = ${RIGHT} — ответ ${RANGE.reduce((p, q) => p & q)}.`,
  ),
  example: T(
    `left = ${LEFT}, right = ${RIGHT}. Every number of the range is drawn in binary, but the run reads only left and right.`,
    `left = ${LEFT}, right = ${RIGHT}. Все числа диапазона нарисованы в двоичной записи, но прогон читает только left и right.`,
  ),
  why: {
    en: [
      'Counting from left up to right, a number changes its low bits before its high ones. Below the highest bit where left and right differ, some number in between ends in all zeros (28 = 11100 here), so every such bit is 0 in the AND.',
      'Above that bit, left and right agree, and every number between them has the same bits there, so the AND keeps them. Shifting both right until they are equal finds exactly that shared start.',
      'Shifting back by shift puts the start in its place and fills the dropped columns with zeros. The numbers between left and right are never read, so the range may be as long as you like.',
    ],
    ru: [
      'Когда считаешь от left до right, у числа сначала меняются младшие биты, потом старшие. Ниже старшего бита, где left и right различаются, какое-то число между ними кончается одними нулями (здесь 28 = 11100), поэтому все такие биты в AND равны 0.',
      'Выше этого бита left и right совпадают, и у всех чисел между ними там те же биты, поэтому AND их сохраняет. Сдвиг обоих вправо, пока они не сравняются, находит ровно это общее начало.',
      'Сдвиг обратно на shift ставит начало на место и заполняет отброшенные столбцы нулями. Числа между left и right не читаются, поэтому диапазон может быть сколь угодно длинным.',
    ],
  },
  complexity: T(
    'Time O(log right): one shift per bit, at most 31 on LeetCode. Memory O(1): three numbers.',
    'Время O(log right): по сдвигу на бит, на LeetCode не больше 31. Память O(1): три числа.',
  ),
  code: [
    'function rangeBitwiseAnd(left, right):',
    '    shift = 0',
    '    while left != right:',
    '        left = left >> 1',
    '        right = right >> 1',
    '        shift = shift + 1',
    '    return left << shift',
  ],
  legend: [
    ['fr', T('a 1 bit', 'бит 1')],
    ['new', T('a 0 bit', 'бит 0')],
    ['cur', T('the highest bit where left and right differ', 'старший бит, где left и right различаются')],
    ['out', T('a dropped bit', 'отброшенный бит')],
    ['alt', T('a 0 in a dropped column: it makes that bit 0 in the AND', '0 в отброшенном столбце: из-за него этот бит в AND равен 0')],
    ['done', T('the shared start; the answer', 'общее начало; ответ')],
  ],
  frames,
  render(view, lang) {
    const last = RANGE.length - 1;
    let s = '';
    RANGE.forEach((v, r) => {
      const y = rowY(r);
      const drop = r === 0 ? view.dropL : r === last ? view.dropR : view.dropMid;
      const ends = r === 0 || r === last;
      if (r === 0) s += text(8, y + 8, 'left', 'th', 'start') + text(8, y + 24, v, 'ts', 'start');
      else if (r === last) s += text(8, y + 8, 'right', 'th', 'start') + text(8, y + 24, v, 'ts', 'start');
      else s += text(8, y + 15, v, 'ts', 'start');
      [...bin(v)].forEach((b, k) => {
        const dropped = k >= BITS - drop;
        const st: CellState = dropped
          ? b === '0'
            ? 'alt'
            : 'out'
          : ends && view.diff === 'same'
            ? 'done'
            : ends && view.diff === k
              ? 'cur'
              : b === '1'
                ? 'fr'
                : 'new';
        s += cell(bitX(k), y, CW, 30, st, b);
      });
      if (ends) s += text(bitX(BITS) + 2, y + 15, `= ${r === 0 ? view.left : view.right}`, 't', 'start');
    });
    s += text(8, RESULT_Y + 15, 'AND', 'th', 'start');
    if (view.result === null) s += text(X0, RESULT_Y + 15, '—', 'ts', 'start');
    else {
      const shared = BITS - view.dropL;
      [...bin(view.result)].forEach((b, k) => (s += cell(bitX(k), RESULT_Y, CW, 30, k < shared ? 'done' : 'new', b)));
      s += text(bitX(BITS) + 2, RESULT_Y + 15, `= ${view.result}`, 't', 'start');
    }
    return svg(RESULT_Y + 38, s, lang === 'ru' ? `от ${LEFT} до ${RIGHT}` : `${LEFT} to ${RIGHT}`);
  },
  check(fs) {
    const last = fs.at(-1);
    const want = RANGE.reduce((p, q) => p & q);
    const got = last?.view.result;
    return last?.line === 6 && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
