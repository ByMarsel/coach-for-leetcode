import { T, svg, cell, text, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

const A = [5, 8, 7];
const B = [6, 4, 5];
const COLS = Math.max(A.length, B.length) + 1;

// col: the column being added, counted from the right (0 is the last digit); carries: what each column got from the one on its right.
type View = { col: number | null; out: number[]; carries: (number | null)[]; s: number | null; at: 'sum' | 'put' | 'carry' | 'move' | 'end' };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let i: number | null = null;
  let j: number | null = null;
  let carry: number | null = null;
  let out: number[] | null = null;
  let s: number | null = null;
  let col: number | null = null;
  const carries: (number | null)[] = Array.from({ length: COLS }, () => null);
  const vars = (): [string, string][] => [
    ['i', show(i)],
    ['j', show(j)],
    ['carry', show(carry)],
    ['s', show(s)],
    ['out', show(out)],
  ];
  const push = (line: number, at: View['at'], en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: { col, out: [...(out ?? [])], carries: [...carries], s, at } });
  };

  i = A.length - 1;
  j = B.length - 1;
  push(1, 'move', 'Start from the last digits, as in column addition on paper', 'Начинаем с последних цифр, как при сложении в столбик');
  carry = 0;
  out = [];
  push(2, 'move', 'Nothing is carried yet, and the answer is empty', 'Переноса пока нет, ответ пуст');
  col = 0;
  for (;;) {
    if (i < 0 && j < 0 && carry === 0) {
      col = null;
      push(3, 'end', 'No digits and no carry left: the loop ends', 'Не осталось ни цифр, ни переноса: цикл закончен');
      break;
    }
    push(
      3,
      'move',
      i >= 0 || j >= 0 ? 'Digits are left in this column' : `No digits left, but carry = ${carry} still has to be written`,
      i >= 0 || j >= 0 ? 'В этом столбце ещё есть цифры' : `Цифр больше нет, но перенос carry = ${carry} ещё надо записать`,
    );
    const da = i >= 0 ? (A[i] ?? 0) : 0;
    const db = j >= 0 ? (B[j] ?? 0) : 0;
    s = da + db + carry;
    push(4, 'sum', `${da} + ${db} + carry ${carry} = ${s}`, `${da} + ${db} + перенос ${carry} = ${s}`);
    out.push(s % 10);
    push(5, 'put', `The column keeps its last digit: ${s} % 10 = ${s % 10}`, `В столбце остаётся последняя цифра: ${s} % 10 = ${s % 10}`);
    carry = Math.floor(s / 10);
    carries[col + 1] = carry;
    push(
      6,
      'carry',
      carry ? `The tens go to the next column: carry = ${carry}` : 'Nothing to carry: carry = 0',
      carry ? `Десяток уходит в следующий столбец: carry = ${carry}` : 'Переносить нечего: carry = 0',
    );
    i--;
    j--;
    col++;
    s = null;
    push(7, 'move', 'Move one column to the left', 'Переходим на столбец левее');
  }
  push(8, 'end', `Digits were added from the end, so turn them around: ${[...out].reverse().join('')}`, `Цифры шли с конца, поэтому разворачиваем: ${[...out].reverse().join('')}`);
  return f;
}

const CW = 34;
const GAP = 8;
// Columns are right-aligned, like column addition on paper.
const X = (fromRight: number): number => 120 + (COLS - 1 - fromRight) * (CW + GAP);

const variant: Variant<View> = {
  id: 'carry',
  label: T('With a carry', 'С переносом'),
  example: T(
    `add ${A.join('')} and ${B.join('')}, given as arrays of digits [${A.join(', ')}] and [${B.join(', ')}]. Answer: [${String(Number(A.join('')) + Number(B.join(''))).split('').join(', ')}].`,
    `сложи ${A.join('')} и ${B.join('')}, записанные массивами цифр [${A.join(', ')}] и [${B.join(', ')}]. Ответ: [${String(Number(A.join('')) + Number(B.join(''))).split('').join(', ')}].`,
  ),
  idea: T(
    'When a number is too long for an integer, or comes as an array or a string, add it the way one does on paper: column by column from the end, and carry the tens to the next column.',
    'Когда число не помещается в целый тип или пришло массивом или строкой, складывай его как на бумаге: столбик за столбиком с конца, а десятки переноси в следующий столбец.',
  ),
  how: {
    en: [
      'Walk both numbers from their last digits; a number that has run out gives 0.',
      'In each column add the two digits and the carry; write the sum % 10 and carry the sum / 10.',
      'Keep going while a carry is left: 999 + 1 needs a new first digit.',
      'For Plus One add 1 to the last column; for multiplying, add each digit product into its column the same way.',
    ],
    ru: [
      'Иди по обоим числам с последних цифр; число, которое кончилось, даёт 0.',
      'В каждом столбце сложи две цифры и перенос; запиши сумму % 10, а сумму / 10 перенеси.',
      'Продолжай, пока остаётся перенос: у 999 + 1 появляется новая первая цифра.',
      'В Plus One прибавь 1 к последнему столбцу; при умножении так же складывай произведения цифр в их столбцы.',
    ],
  },
  code: [
    'function add(a, b):',
    '    i = len(a) - 1, j = len(b) - 1',
    '    carry = 0, out = []',
    '    while i >= 0 or j >= 0 or carry > 0:',
    '        s = a[i] + b[j] + carry  // 0 past the start',
    '        add s % 10 to out',
    '        carry = floor(s / 10)',
    '        i = i - 1, j = j - 1',
    '    return out reversed',
  ],
  legend: [
    ['fr', T('a digit to add', 'цифра, которую складываем')],
    ['cur', T('the column being added', 'столбец, который складываем')],
    ['alt', T('a carry', 'перенос')],
    ['done', T('a digit of the sum', 'цифра суммы')],
    ['out', T('a column already added', 'столбец, который уже сложили')],
  ],
  frames,
  render(view, lang) {
    const st = (k: number): CellState => (view.col === k ? 'cur' : view.col !== null && k < view.col ? 'out' : view.col === null ? 'out' : 'fr');
    const digits = (ds: number[], y: number, label: string): string => {
      let s = text(8, y + 15, label, 'th', 'start');
      ds.forEach((v, k) => {
        const fromRight = ds.length - 1 - k;
        s += cell(X(fromRight), y, CW, 30, st(fromRight), v);
      });
      return s;
    };
    let s = text(8, 18, lang === 'ru' ? 'перенос' : 'carry', 'ts', 'start');
    view.carries.forEach((c, k) => {
      if (c) s += cell(X(k) + 8, 8, CW - 16, 20, 'alt', c);
    });
    s += digits(A, 36, 'a');
    s += digits(B, 72, '+ b');
    s += `<line class="ed-new" x1="${X(COLS - 1)}" y1="110" x2="${X(0) + CW}" y2="110"/>`;
    s += text(8, 133, '= out', 'th', 'start');
    view.out.forEach((v, k) => {
      const now = k === view.out.length - 1 && view.at === 'put';
      s += cell(X(k), 118, CW, 30, now ? 'cur' : 'done', v);
    });
    if (view.s !== null && view.col !== null) s += text(X(view.col) + CW / 2, 164, `s = ${view.s}`, 'th sm');
    return svg(178, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.vars.find(([k]) => k === 'out')?.[1];
    const want = String(Number(A.join('')) + Number(B.join('')));
    const reversed = got ? got.slice(1, -1).split(', ').reverse().join('') : '';
    return last.line === 8 && reversed === want ? { ok: true } : { ok: false, msg: `returned ${reversed}, brute force ${want}` };
  },
};

export default variant;
