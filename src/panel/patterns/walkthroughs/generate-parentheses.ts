// 22. Generate Parentheses, on our own n = 2. Two counts decide each branch before it is entered: a "(" while fewer than
// n are open, a ")" only while fewer are closed than open. The branches they rule out are drawn as cut.
import { T, callStack, cell, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { drawTree, layoutTree } from './choice-tree.ts';
import type { TreeNode } from './choice-tree.ts';

export const N = 2;
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  s: string | null;
  open: number | null;
  close: number | null;
  // The count this step checks, and whether the check let the bracket in.
  checked: ['open' | 'close', boolean] | null;
  results: Item[];
};

export const quote = (s: string): string => `"${s}"`;
export const showResults = (r: readonly string[] | null): string => (r ? `[${r.map(quote).join(', ')}]` : show(null));

// A node id is the string built on the way to it. A bracket a count rules out is a cut leaf of its parent.
const NODES: TreeNode[] = [];
const grow = (s: string, open: number, close: number, parent: string | null): void => {
  NODES.push({ id: s, parent, label: s || '""' });
  if (s.length === 2 * N) return;
  if (open < N) grow(`${s}(`, open + 1, close, s);
  else NODES.push({ id: `${s}(`, parent: s, label: `${s}(`, cut: true });
  if (close < open) grow(`${s})`, open, close + 1, s);
  else NODES.push({ id: `${s})`, parent: s, label: `${s})`, cut: true });
};
grow('', 0, 0, null);
// The solution without recursion (MAR-289) draws the same tree, filled in one layer at a time.
export const TREE = layoutTree(NODES, { levelH: 36 });

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const calls: { s: string; open: number; close: number }[] = [];
  const finished = new Set<string>();
  const cut = new Set<string>();
  const saved: string[] = [];
  let results: string[] | null = null;
  let going: string | null = null;
  let checked: View['checked'] = null;
  let grew = false;
  const top = (): (typeof calls)[number] | undefined => calls.at(-1);
  const vars = (): [string, string][] => {
    const t = top();
    return [
      ['n', show(N)],
      ['s', t ? quote(t.s) : show(null)],
      ['open', show(t?.open)],
      ['close', show(t?.close)],
      ['results', showResults(results)],
    ];
  };
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of finished) {
      st[id] = id.length === 2 * N ? 'done' : 'out';
      ed[id] = 'out';
    }
    for (const id of cut) {
      st[id] = 'alt';
      ed[id] = 'alt';
    }
    calls.forEach(({ s }, k) => {
      st[s] = k === calls.length - 1 ? 'cur' : 'fr';
      ed[s] = 'cur';
    });
    if (going !== null) ed[going] = 'cur';
    const t = top();
    return {
      st,
      ed,
      s: t?.s ?? null,
      open: t?.open ?? null,
      close: t?.close ?? null,
      checked,
      results: (results ?? []).map((w, k, all): Item => [w, grew && k === all.length - 1 ? 'cur' : 'done']),
    };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
    grew = false;
    checked = null;
  };

  const build = (s: string, open: number, close: number): void => {
    calls.push({ s, open, close });
    const record = stack.enter('build', `${N}, ${quote(s)}, ${open}, ${close}, results`);
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    if (s.length === 2 * N) {
      push(6, `In build with s = ${quote(s)}: it has all ${2 * N} brackets`, `В build с s = ${quote(s)}: в строке все ${2 * N} скобки`);
      saved.push(s);
      record.saved = true;
      grew = true;
      push(
        7,
        `Save ${quote(s)}: it is balanced, the counts let in only brackets that keep it so`,
        `Сохраняем ${quote(s)}: строка правильная — счётчики пускали только скобки, которые это сохраняют`,
      );
      push(8, `Go back up from ${quote(s)}`, `Поднимаемся из ${quote(s)}`);
      calls.pop();
      stack.leave();
      finished.add(s);
      return;
    }
    push(
      6,
      `In build with s = ${quote(s)}: ${s.length} of ${2 * N} brackets, not done yet`,
      `В build с s = ${quote(s)}: ${s.length} из ${2 * N} скобок, строка не готова`,
    );
    checked = ['open', open < N];
    if (open < N) {
      push(9, `open = ${open} < ${N}: there is room for one more "("`, `open = ${open} < ${N}: есть место ещё для одной "("`);
      going = `${s}(`;
      push(10, `Add "(": build with s = ${quote(`${s}(`)}, open = ${open + 1}, close = ${close}`, `Добавляем "(": build с s = ${quote(`${s}(`)}, open = ${open + 1}, close = ${close}`);
      going = null;
      build(`${s}(`, open + 1, close);
      // The step back on the call line (MAR-267).
      push(10, `build with s = ${quote(`${s}(`)} is done: back in ${quote(s)} on the call line`, `build с s = ${quote(`${s}(`)} закончил: вернулись в ${quote(s)} на строку вызова`);
    } else {
      cut.add(`${s}(`);
      push(
        9,
        `open = ${open} = n: both "(" are used, so ${quote(`${s}(`)} is cut off`,
        `open = ${open} = n: обе "(" уже стоят, поэтому ${quote(`${s}(`)} отрезаем`,
      );
    }
    checked = ['close', close < open];
    if (close < open) {
      push(
        11,
        `close = ${close} < open = ${open}: a "(" is still waiting for its ")"`,
        `close = ${close} < open = ${open}: одна "(" ещё ждёт свою ")"`,
      );
      going = `${s})`;
      push(12, `Add ")": build with s = ${quote(`${s})`)}, open = ${open}, close = ${close + 1}`, `Добавляем ")": build с s = ${quote(`${s})`)}, open = ${open}, close = ${close + 1}`);
      going = null;
      build(`${s})`, open, close + 1);
      push(12, `build with s = ${quote(`${s})`)} is done: back in ${quote(s)} on the call line`, `build с s = ${quote(`${s})`)} закончил: вернулись в ${quote(s)} на строку вызова`);
    } else {
      cut.add(`${s})`);
      push(
        11,
        open === 0
          ? `close = 0 is not less than open = 0: a ")" here would close nothing, so no string starts with ")"`
          : `close = ${close} = open = ${open}: every "(" is closed, a ")" would close nothing. ${quote(`${s})`)} is cut off`,
        open === 0
          ? `close = 0 не меньше open = 0: ")" здесь ничего бы не закрыла, поэтому ни одна строка не начинается с ")"`
          : `close = ${close} = open = ${open}: все "(" закрыты, ")" ничего бы не закрыла. ${quote(`${s})`)} отрезаем`,
      );
    }
    calls.pop();
    stack.leave();
    finished.add(s);
  };

  const root = stack.enter('generateParenthesis', String(N));
  push(0, `Build every balanced string of ${N} pairs of brackets`, `Строим все правильные строки из ${N} пар скобок`);
  results = saved;
  push(1, 'No strings saved yet', 'Сохранённых строк пока нет');
  push(2, 'Start with the empty string: build with s = "", open = 0, close = 0', 'Начинаем с пустой строки: build с s = "", open = 0, close = 0');
  build('', 0, 0);
  push(2, 'build with s = "" is done: every string is saved', 'build с s = "" закончил: все строки сохранены');
  root.ret = showResults(results);
  push(3, `Return both strings: ${showResults(results)}`, `Возвращаем обе строки: ${showResults(results)}`);
  return f;
}

function render(view: View, lang: 'en' | 'ru'): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 16;
  s += text(8, y0 + 13, 's', 'th', 'start');
  const chars = view.s === null ? [] : [...view.s];
  if (!chars.length) s += text(32, y0 + 13, view.s === null ? '—' : '""', 'ts', 'start');
  chars.forEach((ch, k) => (s += cell(32 + k * 30, y0, 26, 26, 'fr', ch)));
  const counter = (x: number, name: 'open' | 'close', v: number | null): string => {
    const st: CellState = view.checked?.[0] === name ? (view.checked[1] ? 'cur' : 'alt') : 'new';
    return text(x, y0 + 13, name, 'th', 'start') + cell(x + 46, y0, 30, 26, st, show(v));
  };
  s += counter(170, 'open', view.open);
  s += counter(262, 'close', view.close);
  const y1 = y0 + 44;
  s += text(8, y1, `n = ${N}`, 'ts', 'start');
  const y2 = y1 + 22;
  s += text(8, y2, lang === 'ru' ? 'результаты' : 'results', 'th', 'start');
  if (!view.results.length) s += text(8, y2 + 27, '—', 'ts', 'start');
  view.results.forEach(([v, st], k) => (s += cell(8 + k * 66, y2 + 14, 60, 26, st, v)));
  return svg(y2 + 50, s, `balanced strings of ${N} pairs`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'generate-parentheses',
  pattern: 'backtracking',
  titleRu: 'Генерация скобок',
  hook: T('Add ( while open < n and ) while close < open, so only balanced strings grow: O(√n × 4ⁿ).', 'Ставим ( пока open < n, а ) пока close < open, и растут только верные строки, O(√n × 4ⁿ).'),
  label: T('Open and close counts', 'Счёт скобок'),
  retold: T(
    `You get a number n. Return every string of n "(" and n ")" that is balanced: read from the left, a ")" never comes when every "(" before it is already closed. Our example: n = ${N} gives 2 strings, "(())" and "()()".`,
    `Дано число n. Нужно вернуть все строки из n "(" и n ")", в которых скобки расставлены правильно: если читать слева, ")" никогда не идёт, когда все "(" перед ней уже закрыты. Наш пример: n = ${N} даёт 2 строки, "(())" и "()()".`,
  ),
  example: T(
    `every balanced string of ${N} pairs. Watch the cut branches: at the root a ")" is ruled out because nothing is open yet, and at "((" a third "(" because both are used.`,
    `все правильные строки из ${N} пар. Смотрите на отрезанные ветки: в корне ")" не пускается, потому что ещё ничего не открыто, а в "((" — третья "(", потому что обе уже стоят.`,
  ),
  why: {
    en: [
      'A ")" is added only while close < open, so at every point of the string no more ")" than "(" stand before it: no string can go wrong on the way.',
      'A "(" is added only while open < n, so a string never has more than n of them; when it reaches 2n brackets, open = close = n and it is balanced.',
      'Every balanced string is reached: at each place it puts either a "(" or a ")" that the counts allow, and the run tries both. Branches the counts forbid are never entered, so nothing has to be checked at the end.',
    ],
    ru: [
      '")" добавляется, только пока close < open, поэтому в любой точке строки перед ней ")" не больше, чем "(": по пути строка не может испортиться.',
      '"(" добавляется, только пока open < n, поэтому больше n таких скобок в строке не бывает; когда в ней 2n скобок, open = close = n, и она правильная.',
      'Каждая правильная строка находится: на каждом месте в ней стоит "(" или ")", которую счётчики разрешают, а прогон пробует обе. В запрещённые ветки прогон не заходит, поэтому в конце ничего проверять не нужно.',
    ],
  },
  complexity: T(
    'Time O(√n × 4ⁿ): the counts let through O(4ⁿ / √n) beginnings of strings in all (they grow like the Catalan numbers), and each call builds its own string in up to 2n steps. Memory O(n²) besides the answer: the call stack is 2n deep, and each call keeps its own string of up to 2n brackets.',
    'Время O(√n × 4ⁿ): всего счётчики пропускают O(4ⁿ / √n) начал строк (они растут как числа Каталана), и каждый вызов собирает свою строку за 2n шагов. Память O(n²) помимо ответа: стек вызовов глубиной 2n, и у каждого вызова своя строка до 2n скобок.',
  ),
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/generate-parentheses.ts') },
  code: [
    'function generateParenthesis(n):',
    '    results = []',
    "    build(n, '', 0, 0, results)",
    '    return results',
    '',
    'function build(n, s, open, close, results):  // counts in s',
    '    if len(s) == 2 * n:',
    '        results.add(s)',
    '        return',
    '    if open < n:  // room for one more (',
    "        build(n, s + '(', open + 1, close, results)",
    '    if close < open:  // a ( is still not closed',
    "        build(n, s + ')', open, close + 1, results)",
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('on the way here', 'по пути сюда')],
    ['cur', T('this step; the count lets the bracket in', 'этот шаг; счётчик пускает скобку')],
    ['alt', T('cut off: the count rules the bracket out', 'отрезано: счётчик не пускает скобку')],
    ['done', T('saved string', 'сохранённая строка')],
    ['out', T('finished', 'завершено')],
  ],
  frames,
  render,
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: string[] = JSON.parse(shown);
    // Brute force: every string of 2n brackets, kept when no prefix closes more than it opened and it ends even.
    const want: string[] = [];
    for (let mask = 0; mask < 2 ** (2 * N); mask++) {
      const str = Array.from({ length: 2 * N }, (_, k) => ((mask >> (2 * N - 1 - k)) & 1 ? ')' : '(')).join('');
      let depth = 0;
      let ok = true;
      for (const ch of str) if ((depth += ch === '(' ? 1 : -1) < 0) ok = false;
      if (ok && depth === 0) want.push(str);
    }
    return got.length === want.length && [...got].sort().join() === [...want].sort().join() ? { ok: true } : { ok: false, msg: `results ${shown}` };
  },
};

export default walkthrough;
