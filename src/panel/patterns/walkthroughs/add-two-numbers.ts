// 2. Add Two Numbers, on our own example: the digits come ones first, so the lists are added column by column like on
// paper, each column's digit hung after tail on a dummy. The last carry outlives both lists and becomes a digit of its own.
import { T, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { boxAt, circle, circleAt, labelBox, link, noneBox, tags } from './list-drawing.ts';
import type { Spot, Tag } from './list-drawing.ts';

const L1 = [7, 5, 9];
const L2 = [6, 8];
const num = (ds: readonly number[]): number => ds.reduceRight((acc, d) => acc * 10 + d, 0);
const R = 14;
const Y1 = 56;
const Y2 = 106;
const Y3 = 180;
const X = (col: number): number => 96 + col * 60;
const DUMMY = boxAt(36, Y3, 22);
const in1 = (i: number): Spot => circleAt(X(i), Y1, R);
const in2 = (i: number): Spot => circleAt(X(i), Y2, R);
const none1 = boxAt(X(L1.length), Y1, 18, 9);
const none2 = boxAt(X(L2.length), Y2, 18, 9);
const out = (k: number): Spot => (k < 0 ? DUMMY : circleAt(X(k), Y3, R));

type View = {
  // Where l1 and l2 stand: an index into their list, or null for none.
  l1: number | null;
  l2: number | null;
  // The digit being added on this step.
  adding: 'l1' | 'l2' | null;
  digits: number[];
  // tail: -1 is the dummy, null before the line that sets it.
  tail: number | null;
  hot: boolean;
  end: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let l1: number | null = 0;
  let l2: number | null = 0;
  let tail: number | null = null;
  let carry: number | null = null;
  let sum: number | null = null;
  const digits: number[] = [];
  const nodeName = (list: readonly number[], i: number | null): string => (i === null ? 'none' : String(list[i]));
  const tailName = (): string => (tail === null ? '–' : tail < 0 ? 'dummy' : String(digits[tail]));
  const push = (line: number, en: string, ru: string, { adding = null as View['adding'], hot = false, end = false } = {}): void => {
    f.push({
      line,
      vars: [['l1', nodeName(L1, l1)], ['l2', nodeName(L2, l2)], ['sum', show(sum)], ['carry', show(carry)], ['tail', tailName()]],
      cap: T(en, ru),
      view: { l1, l2, adding, digits: [...digits], tail, hot, end },
    });
  };

  push(1, 'A dummy node: the digits of the answer will hang off it', 'Фиктивный узел: на нём будут висеть цифры ответа');
  tail = -1;
  push(2, 'tail = dummy: no digits yet', 'tail = dummy: цифр пока нет');
  carry = 0;
  push(3, 'carry = 0: nothing carried into the ones column', 'carry = 0: в разряд единиц ничего не переносится');
  for (;;) {
    const col = digits.length;
    const carryOnly = l1 === null && l2 === null;
    if (carryOnly && carry === 0) {
      push(4, 'Both lists are used up and carry is 0: the sum is complete', 'Оба списка кончились и carry = 0: сумма готова');
      break;
    }
    if (carryOnly)
      push(
        4,
        `Both lists are used up, but carry is ${carry}, more than 0: it still has to be written down`,
        `Оба списка кончились, но carry = ${carry}, больше 0: его ещё нужно записать`,
      );
    else push(4, `Column ${col + 1}: a list still has a digit here`, `Разряд ${col + 1}: в каком-то списке здесь ещё есть цифра`);
    sum = carry;
    push(5, `sum = carry = ${carry}`, `sum = carry = ${carry}`);
    if (l1 !== null) {
      push(6, `l1 is at ${L1[l1]}`, `l1 на ${L1[l1]}`);
      const d = L1[l1] ?? 0;
      sum += d;
      push(7, `sum = ${sum - d} + ${d} = ${sum}`, `sum = ${sum - d} + ${d} = ${sum}`, { adding: 'l1' });
      l1 = l1 + 1 < L1.length ? l1 + 1 : null;
      push(8, `l1 moves on to ${nodeName(L1, l1)}`, `l1 сдвигается на ${nodeName(L1, l1)}`);
    } else push(6, 'l1 is none: its digit here counts as 0', 'l1 — none: его цифра здесь считается нулём');
    if (l2 !== null) {
      push(9, `l2 is at ${L2[l2]}`, `l2 на ${L2[l2]}`);
      const d = L2[l2] ?? 0;
      sum += d;
      push(10, `sum = ${sum - d} + ${d} = ${sum}`, `sum = ${sum - d} + ${d} = ${sum}`, { adding: 'l2' });
      l2 = l2 + 1 < L2.length ? l2 + 1 : null;
      push(11, `l2 moves on to ${nodeName(L2, l2)}`, `l2 сдвигается на ${nodeName(L2, l2)}`);
    } else push(9, 'l2 is none: its digit here counts as 0', 'l2 — none: его цифра здесь считается нулём');
    const digit = sum % 10;
    digits.push(digit);
    push(
      12,
      carryOnly
        ? `A new node ${digit}: the carry became a digit of its own, one more than the longer number has`
        : `${sum} mod 10 = ${digit}: a new node ${digit} goes after ${tailName()}`,
      carryOnly
        ? `Новый узел ${digit}: перенос стал отдельной цифрой, на одну больше, чем в более длинном числе`
        : `${sum} mod 10 = ${digit}: новый узел ${digit} встаёт после ${tailName()}`,
      { hot: true },
    );
    tail = digits.length - 1;
    push(13, `tail = tail.next, the new ${digit}`, `tail = tail.next, новый узел ${digit}`);
    carry = Math.floor(sum / 10);
    push(
      14,
      carry ? `${sum} is 10 or more: carry ${carry} into the next column` : `${sum} is under 10: nothing to carry`,
      carry ? `${sum} — 10 или больше: переносим ${carry} в следующий разряд` : `${sum} меньше 10: переносить нечего`,
    );
  }
  push(
    15,
    `Return dummy.next: ${digits.join(' → ')}, that is ${num(digits)} = ${num(L1)} + ${num(L2)}`,
    `Возвращаем dummy.next: ${digits.join(' → ')}, то есть ${num(digits)} = ${num(L1)} + ${num(L2)}`,
    { end: true },
  );
  return f;
}

function render(view: View): string {
  let s = text(8, Y1, 'l1', 'ts', 'start') + text(8, Y2, 'l2', 'ts', 'start');
  const inputState = (ptr: number | null, i: number, adding: boolean): CellState => {
    if (view.end || ptr === null || i < ptr) return 'done';
    if (i === ptr) return adding ? 'alt' : 'fr';
    return 'new';
  };
  L1.forEach((_, i) => (s += link(in1(i), i + 1 < L1.length ? in1(i + 1) : none1, 'new')));
  L2.forEach((_, i) => (s += link(in2(i), i + 1 < L2.length ? in2(i + 1) : none2, 'new')));
  s += noneBox(none1.x, Y1) + noneBox(none2.x, Y2);
  L1.forEach((d, i) => (s += circle(in1(i), inputState(view.l1, i, view.adding === 'l1'), d)));
  L2.forEach((d, i) => (s += circle(in2(i), inputState(view.l2, i, view.adding === 'l2'), d)));
  const n = view.digits.length;
  for (let k = 0; k < n; k++) {
    const kind: EdgeKind = view.hot && k === n - 1 ? 'cur' : 'tree';
    s += link(out(k - 1), out(k), kind);
  }
  s += labelBox(DUMMY, view.end ? 'out' : view.tail === -1 ? 'cur' : 'new', 'dummy');
  view.digits.forEach((d, k) => (s += circle(out(k), !view.end && k === view.tail ? 'cur' : 'done', d)));
  const list: Tag[] = [];
  if (!view.end) {
    list.push({ at: view.l1 === null ? none1 : in1(view.l1), name: 'l1', up: true });
    list.push({ at: view.l2 === null ? none2 : in2(view.l2), name: 'l2' });
    if (view.tail !== null) list.push({ at: out(view.tail), name: 'tail' });
  }
  s += tags(list);
  return svg(Y3 + 52, s, `${L1.join(' → ')} + ${L2.join(' → ')}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'add-two-numbers',
  pattern: 'linked-list',
  titleRu: 'Сложение двух чисел',
  hook: T('Walk both lists at once and carry the overflow, as in column addition: O(n) time.', 'Идём по двум спискам разом и переносим единицу, как при сложении в столбик, — O(n).'),
  retold: T(
    `Two whole numbers, 0 or more, are given as linked lists of their digits, the ones digit first: ${num(L1)} is ${L1.join(' → ')}. Return their sum as a list of the same kind. Our example: ${L1.join(' → ')} (${num(L1)}) and ${L2.join(' → ')} (${num(L2)}) — the answer is ${String(num(L1) + num(L2)).split('').reverse().join(' → ')}, that is ${num(L1) + num(L2)}.`,
    `Два целых неотрицательных числа даны связными списками своих цифр, начиная с единиц: ${num(L1)} — это ${L1.join(' → ')}. Нужно вернуть их сумму таким же списком. Наш пример: ${L1.join(' → ')} (${num(L1)}) и ${L2.join(' → ')} (${num(L2)}) — ответ ${String(num(L1) + num(L2)).split('').reverse().join(' → ')}, то есть ${num(L1) + num(L2)}.`,
  ),
  example: T(
    `${L1.join(' → ')} (${num(L1)}) + ${L2.join(' → ')} (${num(L2)}). Digits of one column stand one under the other; the answer grows on the bottom row.`,
    `${L1.join(' → ')} (${num(L1)}) + ${L2.join(' → ')} (${num(L2)}). Цифры одного разряда стоят друг под другом; ответ растёт в нижней строке.`,
  ),
  why: {
    en: [
      'The lists start from the ones digit, so walking them adds column by column, like on paper: each column gives one digit, sum mod 10, and a carry, floor(sum / 10).',
      'A list that has run out adds 0, so numbers of different lengths need no special case.',
      'The loop also runs while carry is more than 0: after the last digits are added, the carry still becomes a new node, here the 1 of 1043.',
    ],
    ru: [
      'Списки начинаются с единиц, поэтому проход складывает разряд за разрядом, как в столбик: каждый разряд даёт цифру, sum mod 10, и перенос, floor(sum / 10).',
      'Кончившийся список добавляет 0, поэтому числа разной длины не требуют отдельного случая.',
      'Цикл идёт и пока carry больше 0: когда последние цифры сложены, перенос всё равно становится новым узлом, здесь это 1 из 1043.',
    ],
  },
  complexity: T(
    'Time O(max(n, m)): one step per column. Memory O(max(n, m)) for the answer list, O(1) besides it.',
    'Время O(max(n, m)): по шагу на разряд. Память O(max(n, m)) на список-ответ, кроме него O(1).',
  ),
  code: [
    'function addTwoNumbers(l1, l2):',
    '    dummy = new node',
    '    tail = dummy',
    '    carry = 0',
    '    while l1 is not none or l2 is not none or carry > 0:',
    '        sum = carry',
    '        if l1 is not none:',
    '            sum = sum + l1.val',
    '            l1 = l1.next',
    '        if l2 is not none:',
    '            sum = sum + l2.val',
    '            l2 = l2.next',
    '        tail.next = new node(sum mod 10)',
    '        tail = tail.next',
    '        carry = floor(sum / 10)',
    '    return dummy.next',
  ],
  legend: [
    ['new', T('digit not reached yet', 'цифра, до которой не дошли')],
    ['fr', T('l1 and l2', 'l1 и l2')],
    ['alt', T('digit added to sum', 'цифра, которую прибавляем')],
    ['cur', T('tail', 'tail')],
    ['done', T('added / in the answer', 'сложена / в ответе')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const want = String(num(L1) + num(L2))
      .split('')
      .reverse()
      .map(Number);
    return last.line === 15 && show(last.view.digits) === show(want)
      ? { ok: true }
      : { ok: false, msg: `digits ${show(last.view.digits)}, brute force ${show(want)}` };
  },
};

export default walkthrough;
