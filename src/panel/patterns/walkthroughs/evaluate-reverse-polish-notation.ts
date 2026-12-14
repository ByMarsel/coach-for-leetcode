// 150. Evaluate Reverse Polish Notation, on our own example: numbers wait on a stack, an operator pops two.
// The run shows the two places to slip: the first pop is the right operand (3 − 10, not 10 − 3), and division
// drops the fraction towards zero (−28 ÷ 5 is −5, not −6).
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const TOKENS = ['3', '10', '-', '4', '*', '5', '/'];
const OPS = '+-*/';
const X0 = 70;
const CW = 32;
const GAP = 4;
const STACK_Y = 108;
const CALC_Y = 158;

type Calc = { left: number | null; op: string; right: number; r: number | null };
type View = { states: CellState[]; t: number | null; nums: [number, CellState][]; calc: Calc | null };

const calc = (op: string, a: number, b: number): number => (op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : Math.trunc(a / b));
const sign = (tok: string): string => (tok === '*' ? '×' : tok === '/' ? '÷' : tok === '-' ? '−' : tok);
// A negative number written with a real minus sign, as in the captions.
const num = (n: number): string => (n < 0 ? `−${-n}` : String(n));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let nums: number[] | null = null;
  let t: number | null = null;
  let left: number | null = null;
  let right: number | null = null;
  const vars = (): [string, string][] => [
    ['tokens', show(TOKENS.map((x) => `"${x}"`))],
    ['nums', show(nums)],
    ['t', t === null ? show(t) : `"${TOKENS[t]}"`],
    ['left', show(left)],
    ['right', show(right)],
  ];
  const push = (line: number, en: string, ru: string, { pushed = false, c = null as Calc | null, end = false } = {}): void => {
    const all = nums ?? [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: TOKENS.map((_, k): CellState => (end ? 'out' : k === t ? 'cur' : t !== null && k < t ? 'out' : 'new')),
        t: end ? null : t,
        nums: all.map((v, k): [number, CellState] => [v, end ? 'done' : pushed && k === all.length - 1 ? 'cur' : 'fr']),
        calc: c,
      },
    });
  };

  nums = [];
  push(1, 'Start with an empty stack of numbers', 'Начинаем с пустого стека чисел');
  for (let k = 0; k < TOKENS.length; k++) {
    t = k;
    left = null;
    right = null;
    const tok = TOKENS[k] ?? '';
    push(2, `Next token: "${tok}"`, `Следующий токен: "${tok}"`);
    if (!OPS.includes(tok)) {
      nums.push(Number(tok));
      push(8, `"${tok}" is a number: push ${tok}, it waits for an operator`, `"${tok}" — число: кладём ${tok}, оно ждёт операцию`, { pushed: true });
      continue;
    }
    push(3, `"${tok}" is an operator: it works on the two newest numbers`, `"${tok}" — операция: она берёт два самых новых числа`);
    right = nums.pop() ?? 0;
    push(4, `Pop right = ${num(right)}: the top is the operand written last`, `Снимаем right = ${num(right)}: верх — операнд, записанный последним`, {
      c: { left: null, op: tok, right, r: null },
    });
    left = nums.pop() ?? 0;
    push(5, `Pop left = ${num(left)}: the number below it was written first`, `Снимаем left = ${num(left)}: число под ним записано первым`, {
      c: { left, op: tok, right, r: null },
    });
    const r = calc(tok, left, right);
    nums.push(r);
    const how = `${num(left)} ${sign(tok)} ${num(right)} = ${num(r)}`;
    const en =
      tok === '-'
        ? `${how}, not ${num(right)} − ${num(left)}: the order of the pops decides it. Push ${num(r)}`
        : tok === '/'
          ? `${num(left)} ÷ ${num(right)} = ${num(left / right)}; the fraction is dropped towards zero: ${num(r)}, not ${num(Math.floor(left / right))}. Push ${num(r)}`
          : `${how}: push the result, a number for the next operator`;
    const ru =
      tok === '-'
        ? `${how}, а не ${num(right)} − ${num(left)}: порядок снятия решает. Кладём ${num(r)}`
        : tok === '/'
          ? `${num(left)} ÷ ${num(right)} = ${num(left / right).replace('.', ',')}; дробную часть отбрасываем к нулю: ${num(r)}, а не ${num(Math.floor(left / right))}. Кладём ${num(r)}`
          : `${how}: кладём результат, это число для следующей операции`;
    push(6, en, ru, { pushed: true, c: { left, op: tok, right, r } });
  }
  left = null;
  right = null;
  push(9, `The tokens are over: one number is left, return ${num(nums.at(-1) ?? 0)}`, `Токены кончились: осталось одно число, возвращаем ${num(nums.at(-1) ?? 0)}`, {
    end: true,
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'evaluate-reverse-polish-notation',
  pattern: 'stack',
  titleRu: 'Вычисление выражения в обратной польской записи',
  hook: T('Push numbers on a stack; an operator pops the top two and pushes the result: O(n).', 'Числа кладём в стек; оператор снимает два верхних и кладёт результат обратно, O(n).'),
  retold: T(
    `You get an arithmetic expression in reverse Polish notation, as a list of tokens: integers and the operators + − × ÷, each operator after its two operands. Work out its value. Division keeps only the integer part, rounding towards zero, and the expression is always correct. Our example: ${TOKENS.map(sign).join(' ')}, which is (3 − 10) × 4 ÷ 5 — the answer is −5.`,
    `Дано арифметическое выражение в обратной польской записи — список токенов: целые числа и операции + − × ÷, каждая операция стоит после двух своих операндов. Нужно вычислить его значение. Деление оставляет только целую часть, округляя к нулю, а выражение всегда правильное. Наш пример: ${TOKENS.map(sign).join(' ')}, то есть (3 − 10) × 4 ÷ 5 — ответ −5.`,
  ),
  example: T(
    `${TOKENS.map(sign).join(' ')}. Under the tokens is the stack of numbers, newest on the right, and under it the operation being worked out.`,
    `${TOKENS.map(sign).join(' ')}. Под токенами — стек чисел, самое новое справа, под ним — операция, которую считаем.`,
  ),
  why: {
    en: [
      'In this notation an operator always comes right after its two operands are complete, so they are the two newest numbers: the top two of the stack.',
      'The result goes back as one number, which is exactly what the next operator may need as an operand, so the expression folds up from the inside out.',
      'The top was written last, so it is the right operand: for − and ÷ the first pop goes on the right. Truncating towards zero keeps −5.6 as −5.',
    ],
    ru: [
      'В этой записи операция стоит сразу после того, как оба её операнда готовы, поэтому это два самых новых числа — два верхних в стеке.',
      'Результат кладём обратно одним числом — ровно таким, какое может понадобиться следующей операции как операнд, поэтому выражение сворачивается изнутри наружу.',
      'Верх записан последним, значит, это правый операнд: для − и ÷ первое снятое число идёт справа. Отбрасывание к нулю превращает −5,6 в −5.',
    ],
  },
  complexity: T(
    'Time O(n): each token is read once, and a push or a pop is O(1). Memory O(n): when the numbers come first, most of them wait on the stack.',
    'Время O(n): каждый токен читаем один раз, а push и pop — O(1). Память O(n): если числа идут подряд в начале, почти все ждут в стеке.',
  ),
  code: [
    'function evalRPN(tokens):',
    '    nums = empty stack',
    '    for each t in tokens:',
    '        if t is an operator:',
    '            right = pop from nums',
    '            left = pop from nums',
    '            push calc(left, t, right) onto nums',
    '        else:',
    '            push int(t) onto nums',
    '    return the only number in nums',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитан')],
    ['cur', T('t, read now; the number just pushed', 't, читаем сейчас; только что положенное число')],
    ['fr', T('on the stack', 'в стеке')],
    ['alt', T('popped operands', 'снятые операнды')],
    ['out', T('read', 'уже прочитан')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: TOKENS.map(sign), states: view.states, y: 26, w: CW, gap: GAP, h: 34, x0: X0, ptrs: [[view.t, 't']] });
    let s = text(8, 43, ru ? 'токены' : 'tokens', 'th', 'start') + a.svg;
    s += text(8, STACK_Y + 15, 'nums', 'th', 'start');
    if (!view.nums.length) s += text(X0, STACK_Y + 15, '—', 'ts', 'start');
    view.nums.forEach(([v, st], k) => (s += cell(X0 + k * (CW + GAP), STACK_Y, CW, 30, st, num(v))));
    if (view.nums.length) s += text(X0 + view.nums.length * (CW + GAP) + 2, STACK_Y + 15, ru ? '← верх' : '← top', 'ts', 'start');
    const c = view.calc;
    if (c) {
      const xr = X0 + CW + 24;
      s += text(8, CALC_Y + 15, 'calc', 'th', 'start');
      s += c.left === null ? cell(X0, CALC_Y, CW, 30, 'new', '?') : cell(X0, CALC_Y, CW, 30, 'alt', num(c.left));
      s += text(X0 + CW + 12, CALC_Y + 15, sign(c.op), 'th');
      s += cell(xr, CALC_Y, CW, 30, 'alt', num(c.right));
      if (c.r !== null) s += text(xr + CW + 12, CALC_Y + 15, '=', 'th') + cell(xr + CW + 24, CALC_Y, CW, 30, 'cur', num(c.r));
    }
    return svg(CALC_Y + 36, s, TOKENS.map(sign).join(' '));
  },
  check(fs) {
    // Brute force: read the tokens from the end as an expression tree and compute it recursively.
    const build = (i: number): [number, number] => {
      const tok = TOKENS[i] ?? '';
      if (!OPS.includes(tok)) return [Number(tok), i - 1];
      const [r, j] = build(i - 1);
      const [l, k] = build(j);
      return [calc(tok, l, r), k];
    };
    const [want, rest] = build(TOKENS.length - 1);
    const got = fs.at(-1)?.view.nums.map(([v]: [number, CellState]) => v);
    if (want !== -5) return { ok: false, msg: `the captions expect −5, brute force ${want}` };
    return rest === -1 && got?.length === 1 && got[0] === want ? { ok: true } : { ok: false, msg: `stack ${show(got)}, brute force ${want}` };
  },
};

export default walkthrough;
