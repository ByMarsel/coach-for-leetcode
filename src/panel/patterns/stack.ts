import { T, svg, text, cell, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import evaluate from './stack-eval.ts';

// Two calls: one string that is balanced and one that breaks, so both endings are shown.
const STRINGS = ['([]{})', '[{(})]'];
const PAIR: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const OPENERS = '([{';
const X0 = 84;
const CW = 32;
const GAP = 5;
const ROW_Y = [14, 86];
const STACK_Y = 168;

type Row = { states: CellState[]; result: boolean | null };
type View = { rows: Row[]; active: number; ch: number | null; stack: [string, CellState][] };

const q = (c: string | null | undefined): string => (c === null || c === undefined ? show(c) : `'${c}'`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const results: (boolean | null)[] = STRINGS.map(() => null);
  let active = 0;
  let s: string | null = null;
  let stack: number[] | null = null;
  let ch: number | null = null;
  let top: number | null | undefined = undefined;
  let matched = new Set<number>();
  const vars = (): [string, string][] => [
    ['s', s === null ? show(s) : `"${s}"`],
    ['stack', stack === null ? show(stack) : show(stack.map((k) => q(s?.[k])))],
    ['ch', ch === null ? show(ch) : q(s?.[ch])],
    ['top', top === undefined ? show(top) : top === null ? 'none' : q(s?.[top])],
  ];
  const push = (line: number, en: string, ru: string, mark: '' | 'push' | 'pop' | 'fail' = ''): void => {
    const onStack = new Set(stack ?? []);
    const topIdx = stack?.at(-1);
    const rows = STRINGS.map((str, r): Row => {
      if (r !== active)
        return { states: [...str].map((): CellState => (results[r] === null ? 'new' : 'out')), result: results[r] ?? null };
      const states = [...str].map((_, k): CellState => {
        if (k === ch) return 'cur';
        if ((mark === 'pop' || mark === 'fail') && k === top) return 'alt';
        if (matched.has(k)) return 'done';
        if (onStack.has(k)) return 'fr';
        return 'new';
      });
      return { states, result: results[r] ?? null };
    });
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        rows,
        active,
        ch: results[active] === null ? ch : null,
        stack: (stack ?? []).map((k): [string, CellState] => [s?.[k] ?? '', mark === 'push' && k === topIdx ? 'cur' : 'fr']),
      },
    });
  };

  for (const [r, str] of STRINGS.entries()) {
    active = r;
    s = str;
    ch = null;
    top = undefined;
    matched = new Set<number>();
    stack = [];
    push(
      1,
      r === 0 ? `First call, s = "${str}": start with an empty stack` : `Second call, s = "${str}": a fresh empty stack`,
      r === 0 ? `Первый вызов, s = "${str}": начинаем с пустого стека` : `Второй вызов, s = "${str}": снова пустой стек`,
    );
    let failed = false;
    for (let k = 0; k < str.length; k++) {
      ch = k;
      top = undefined;
      const c = str[k] ?? '';
      push(2, `Take ch = '${c}'`, `Берём ch = '${c}'`);
      if (OPENERS.includes(c)) {
        push(3, `'${c}' opens a pair: it waits for its closer`, `'${c}' открывает пару: ждёт свою закрывающую`);
        stack.push(k);
        push(4, `Push '${c}': the newest opener goes on top`, `Кладём '${c}' в стек: самая новая открывающая — сверху`, 'push');
        continue;
      }
      push(5, `'${c}' closes a pair: it must match the newest opener`, `'${c}' закрывает пару: она должна подойти к самой новой открывающей`);
      top = stack.pop() ?? null;
      const t = top === null ? null : (str[top] ?? null);
      push(
        6,
        t === null ? 'The stack is empty: top = none' : `Pop the top: top = '${t}'`,
        t === null ? 'Стек пуст: top = none' : `Снимаем верх стека: top = '${t}'`,
        'pop',
      );
      const want = PAIR[c] ?? '';
      if (t === want && top !== null) {
        matched.add(top);
        matched.add(k);
        push(7, `'${t}' is the pair of '${c}': both are closed`, `'${t}' — пара для '${c}': обе закрыты`);
        continue;
      }
      push(
        7,
        `'${c}' needs '${want}', but the top is ${t === null ? 'none' : `'${t}'`}: they do not match`,
        `'${c}' нужна '${want}', а сверху ${t === null ? 'ничего нет' : `'${t}'`}: не подходят`,
        'fail',
      );
      results[r] = false;
      push(
        8,
        `Return false: '${t}' was opened last, so it must close first`,
        `Возвращаем false: '${t}' открыли последней, значит, закрыть её нужно первой`,
        'fail',
      );
      failed = true;
      break;
    }
    if (failed) continue;
    ch = null;
    top = undefined;
    results[r] = stack.length === 0;
    push(
      9,
      stack.length === 0
        ? 'The string is over and the stack is empty: return true'
        : `The string is over, but ${stack.length} opener(s) never closed: return false`,
      stack.length === 0
        ? 'Строка кончилась, стек пуст: возвращаем true'
        : `Строка кончилась, но ${stack.length} открывающих так и не закрыли: возвращаем false`,
    );
  }
  return f;
}

const pattern: Pattern<View> = {
  id: 'stack',
  group: 'arrays',
  order: 7,
  name: T('Stack', 'Стек'),
  short: T('Brackets, nesting, undo', 'Скобки, вложенность, отмена действий'),
  label: T('Brackets', 'Скобки'),
  variants: [evaluate],
  example: T(
    `a bracket string is valid when every opening bracket is closed by one of its own kind, in reverse order. Are "${STRINGS[0]}" and "${STRINGS[1]}" valid? Answer: the first is, the second is not: "(" is closed by "}".`,
    `строка скобок правильная, если каждая открытая скобка закрыта скобкой того же вида и в обратном порядке. Правильны ли "${STRINGS[0]}" и "${STRINGS[1]}"? Ответ: первая — да, вторая — нет: «(» закрыта «}».`,
  ),
  recognise: T(
    'nested pairs (brackets, tags), undo or "go back one step" (a path with ".."), evaluating an expression, or a stack that must also answer "what is the minimum?" at once, by keeping extra info such as the running minimum next to each entry.',
    'вложенные пары (скобки, теги), отмена или «шаг назад» (путь с ".."), вычисление выражения или стек, который должен сразу отвечать «какой минимум?», если хранить рядом с каждым элементом что-то ещё, например текущий минимум.',
  ),
  idea: T(
    'Put items on a pile and always take the top one, the last one put there. That is how nested things like brackets are handled: the match for a closing bracket is never searched for, it is always on top.',
    'Кладём элементы в стопку и всегда берём верхний, то есть последний положенный. Так обрабатывают вложенное, например скобки: пару для закрывающей скобки не ищут по всей строке, она всегда наверху.',
  ),
  how: {
    en: [
      'Ask whether the latest unfinished thing must be finished first: an open bracket, a folder you went into, a number waiting for its operator.',
      'Push what is still open. When something closes it, pop the top and check or combine.',
      'Handle the edges: popping an empty stack, and items still on the stack at the end.',
      'If you also need the minimum (or maximum) at any moment, push it with each entry: the pair (value, minimum so far). Then the top always knows the answer in O(1).',
    ],
    ru: [
      'Спроси себя, нужно ли закончить сначала то, что начато последним: открытую скобку, папку, в которую зашли, число, которое ждёт операцию.',
      'Клади в стек то, что ещё открыто. Когда что-то это закрывает, сними верх и проверь или объедини.',
      'Не забудь крайние случаи: снятие из пустого стека и то, что осталось в стеке в конце.',
      'Если в любой момент нужен ещё и минимум (или максимум), клади его вместе с каждым элементом: пару (значение, минимум до сих пор). Тогда верх всегда знает ответ за O(1).',
    ],
  },
  code: [
    'function isValid(s):',
    '    stack = empty stack',
    '    for each ch in s:',
    '        if ch is an opener:',
    '            push ch onto stack',
    '        else:',
    '            top = pop from stack or none',
    '            if top is not pair[ch]:',
    '                return false',
    '    return stack is empty',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитана')],
    ['cur', T('ch, read now', 'ch, читаем сейчас')],
    ['fr', T('open, on the stack', 'открыта, в стеке')],
    ['alt', T('top, popped to compare', 'top, сняли для сравнения')],
    ['done', T('closed in a pair', 'закрыта в паре')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    let s = '';
    view.rows.forEach((r, i) => {
      const y = ROW_Y[i] ?? 0;
      const a = array({
        values: [...(STRINGS[i] ?? '')],
        states: r.states,
        y,
        w: CW,
        gap: GAP,
        h: 34,
        index: false,
        x0: X0,
        ptrs: i === view.active ? [[view.ch, 'ch']] : [],
      });
      s += text(8, y + 17, ru ? `вызов ${i + 1}` : `call ${i + 1}`, 'th', 'start');
      s += a.svg;
      if (r.result !== null) s += text(a.X((STRINGS[i] ?? '').length - 1) + CW + 10, y + 17, r.result ? 'true' : 'false', 'th', 'start');
    });
    s += text(8, STACK_Y + 15, ru ? 'стек' : 'stack', 'th', 'start');
    if (!view.stack.length) s += text(X0, STACK_Y + 15, '—', 'ts', 'start');
    view.stack.forEach(([c, st], k) => (s += cell(X0 + k * (CW + GAP), STACK_Y, CW, 30, st, c)));
    if (view.stack.length) s += text(X0 + view.stack.length * (CW + GAP) + 2, STACK_Y + 15, ru ? '← верх' : '← top', 'ts', 'start');
    return svg(STACK_Y + 36, s);
  },
  uses: [
    {
      name: T('Function calls', 'Вызовы функций'),
      text: T(
        'When a function calls another, the program pushes where to come back to. The latest call has to return first, so this is a stack, and a "stack overflow" error is that stack running out of room.',
        'Когда функция вызывает другую, программа кладёт в стек, куда вернуться. Вернуться нужно сначала из последнего вызова, поэтому это стек, а ошибка «stack overflow» — его переполнение.',
      ),
    },
    {
      name: T('Reading HTML', 'Разбор HTML'),
      text: T(
        'While reading a page, the browser keeps a stack of open tags. A closing tag closes the one on top of the stack; that is how the HTML standard describes the parser.',
        'Читая страницу, браузер держит стек открытых тегов. Закрывающий тег закрывает тот, что на верху стека; так парсер описан в стандарте HTML.',
      ),
    },
    {
      name: T('Undo', 'Отмена действий'),
      text: T(
        'Ctrl+Z in an editor undoes the last action first, then the one before it: the actions lie on a stack.',
        'Ctrl+Z в редакторе отменяет сначала последнее действие, потом предыдущее: действия лежат в стеке.',
      ),
    },
  ],
  thumb() {
    return `<svg viewBox="0 0 48 32">${cell(10, 22, 28, 8, 'fr')}${cell(10, 13, 28, 8, 'fr')}${cell(10, 4, 28, 8, 'cur')}</svg>`;
  },
  check(fs) {
    // Brute force: keep deleting adjacent "()", "[]" and "{}"; a balanced string vanishes.
    const brute = (str: string): boolean => {
      let t = str;
      for (;;) {
        const u = t.replace(/\(\)|\[\]|\{\}/g, '');
        if (u === t) return t === '';
        t = u;
      }
    };
    const want = STRINGS.map(brute);
    const got = fs.at(-1)?.view.rows.map((r) => r.result);
    if (want.every((w) => w) || want.every((w) => !w)) return { ok: false, msg: 'the example should show one balanced and one broken string' };
    return show(got) === show(want) ? { ok: true } : { ok: false, msg: `results ${show(got)}, brute force ${show(want)}` };
  },
};

export default pattern;
