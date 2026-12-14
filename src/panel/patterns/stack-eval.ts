import { T, svg, text, cell, array, show } from './core.ts';
import type { CellState, Frame, Variant } from './core.ts';

// 6 * (2 + 3) - 8 / 4, written in reverse Polish notation.
const TOKENS = ['6', '2', '3', '+', '*', '8', '4', '/', '-'];
const OPS = '+-*/';
const X0 = 70;
const CW = 28;
const GAP = 3;
const STACK_Y = 108;
const CALC_Y = 158;

type Calc = { a: number | null; op: string; b: number; r: number | null };
type View = { states: CellState[]; t: number | null; stack: [number, CellState][]; calc: Calc | null };

const apply = (op: string, a: number, b: number): number =>
  op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : Math.trunc(a / b);
const sign = (op: string): string => (op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : op);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let stack: number[] | null = null;
  let t: number | null = null;
  let a: number | null = null;
  let b: number | null = null;
  const vars = (): [string, string][] => [
    ['stack', show(stack)],
    ['t', t === null ? show(t) : `'${sign(TOKENS[t] ?? '')}'`],
    ['a', show(a)],
    ['b', show(b)],
  ];
  const push = (line: number, en: string, ru: string, { pushed = false, calc = null as Calc | null, end = false } = {}): void => {
    const all = stack ?? [];
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: TOKENS.map((_, k): CellState => (end ? 'out' : k === t ? 'cur' : t !== null && k < t ? 'out' : 'new')),
        t: end ? null : t,
        stack: all.map((v, k): [number, CellState] => [v, end ? 'done' : pushed && k === all.length - 1 ? 'cur' : 'fr']),
        calc,
      },
    });
  };

  stack = [];
  push(1, 'Start with an empty stack', 'Начинаем с пустого стека');
  for (let k = 0; k < TOKENS.length; k++) {
    t = k;
    a = null;
    b = null;
    const tok = TOKENS[k] ?? '';
    const shown = sign(tok);
    push(2, `Next token: '${shown}'`, `Следующий токен: '${shown}'`);
    if (!OPS.includes(tok)) {
      push(3, `'${tok}' is a number: it waits for an operator`, `'${tok}' — число: оно ждёт операцию`);
      stack.push(Number(tok));
      push(4, `Push ${tok}`, `Кладём ${tok} в стек`, { pushed: true });
      continue;
    }
    push(5, `'${shown}' is an operator: it works on the two newest numbers`, `'${shown}' — операция: она берёт два самых новых числа`);
    b = stack.pop() ?? 0;
    push(6, `Pop b = ${b}: the top is the right operand`, `Снимаем b = ${b}: верх стека — правый операнд`, { calc: { a: null, op: tok, b, r: null } });
    a = stack.pop() ?? 0;
    push(7, `Pop a = ${a}: the one below is the left operand`, `Снимаем a = ${a}: число под ним — левый операнд`, {
      calc: { a, op: tok, b, r: null },
    });
    const r = apply(tok, a, b);
    stack.push(r);
    push(
      8,
      `${a} ${sign(tok)} ${b} = ${r}: push the result, it is a number for the next operator`,
      `${a} ${sign(tok)} ${b} = ${r}: кладём результат, теперь это число для следующей операции`,
      { pushed: true, calc: { a, op: tok, b, r } },
    );
  }
  push(9, `The tokens are over: return the only number left, ${stack.at(-1)}`, `Токены кончились: возвращаем единственное оставшееся число, ${stack.at(-1)}`, {
    end: true,
  });
  return f;
}

const variant: Variant<View> = {
  id: 'eval',
  label: T('Evaluate', 'Вычисление'),
  example: T(
    `evaluate ${TOKENS.map(sign).join(' ')}. It is 6 × (2 + 3) − 8 ÷ 4 in reverse Polish notation: each operator comes after its two numbers, so no brackets are needed. Answer: 28.`,
    `посчитать ${TOKENS.map(sign).join(' ')}. Это 6 × (2 + 3) − 8 ÷ 4 в обратной польской записи: знак стоит после двух своих чисел, и скобки не нужны. Ответ: 28.`,
  ),
  idea: T(
    'The same, but the pile holds numbers: an operation takes the top two, works out the result and puts it back. That evaluates an expression with no brackets or precedence rules.',
    'То же, но в стопке лежат числа: операция снимает два верхних, считает и кладёт результат обратно. Так вычисляют выражение без скобок и приоритетов.',
  ),
  how: {
    en: [
      'Push every number as soon as you read it.',
      'On an operator, pop b first and a second: the top is the right operand, which matters for − and ÷.',
      'Push a op b back; at the end the stack holds exactly one number, the answer.',
      'For an ordinary expression with brackets, keep the result and sign so far; at "(" push them and start fresh, at ")" pop them and combine.',
    ],
    ru: [
      'Каждое число сразу клади в стек.',
      'На операции сначала сними b, потом a: верх — правый операнд, это важно для − и ÷.',
      'Положи a op b обратно; в конце в стеке ровно одно число — ответ.',
      'Для обычного выражения со скобками держи текущий результат и знак; на «(» положи их в стек и начни заново, на «)» сними и объедини.',
    ],
  },
  code: [
    'function evalRPN(tokens):',
    '    stack = empty stack',
    '    for each t in tokens:',
    '        if t is a number:',
    '            push t onto stack',
    '        else:',
    '            b = pop from stack',
    '            a = pop from stack',
    '            push apply(t, a, b) onto stack',
    '    return top of stack',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитан')],
    ['cur', T('t, read now', 't, читаем сейчас')],
    ['fr', T('on the stack', 'в стеке')],
    ['alt', T('popped operands', 'снятые операнды')],
    ['out', T('used up', 'уже учтён')],
    ['done', T('the answer', 'ответ')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: TOKENS.map(sign), states: view.states, y: 26, w: CW, gap: GAP, h: 34, x0: X0, ptrs: [[view.t, 't']] });
    let s = text(8, 43, ru ? 'токены' : 'tokens', 'th', 'start') + a.svg;
    s += text(8, STACK_Y + 15, ru ? 'стек' : 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, STACK_Y + 15, '—', 'ts', 'start');
    view.stack.forEach(([v, st], k) => (s += cell(X0 + k * (CW + GAP), STACK_Y, CW, 30, st, v)));
    if (view.stack.length) s += text(X0 + view.stack.length * (CW + GAP) + 2, STACK_Y + 15, ru ? '← верх' : '← top', 'ts', 'start');
    const c = view.calc;
    if (c) {
      const xb = X0 + CW + 24;
      const xr = xb + CW + 24;
      s += text(8, CALC_Y + 15, 'apply', 'th', 'start');
      s += c.a === null ? cell(X0, CALC_Y, CW, 30, 'new', '?') : cell(X0, CALC_Y, CW, 30, 'alt', c.a);
      s += text(X0 + CW + 12, CALC_Y + 15, sign(c.op), 'th');
      s += cell(xb, CALC_Y, CW, 30, 'alt', c.b);
      if (c.r !== null) s += text(xb + CW + 12, CALC_Y + 15, '=', 'th') + cell(xr, CALC_Y, CW, 30, 'cur', c.r);
    }
    return svg(CALC_Y + 36, s);
  },
  check(fs) {
    // Brute force: read the tokens from the end as an expression tree and compute it recursively.
    const build = (i: number): [number, number] => {
      const tok = TOKENS[i] ?? '';
      if (!OPS.includes(tok)) return [Number(tok), i - 1];
      const [right, j] = build(i - 1);
      const [left, k] = build(j);
      return [apply(tok, left, right), k];
    };
    const [want, rest] = build(TOKENS.length - 1);
    const last = fs.at(-1);
    const got = last?.view.stack.map(([v]) => v);
    return rest === -1 && got?.length === 1 && got[0] === want
      ? { ok: true }
      : { ok: false, msg: `stack ${show(got)}, brute force ${want}` };
  },
};

export default variant;
