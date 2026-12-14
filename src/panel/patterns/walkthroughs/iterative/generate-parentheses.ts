// 22. Generate Parentheses without recursion (MAR-289), on the same n = 2 as the recursive walkthrough. The strings are
// built in layers: a layer holds every string of the same length with its open and close counts, and each step makes
// the next layer one bracket longer, with the same two checks the recursion makes before a call. The layers are the
// levels of the recursion's tree, and a bracket the counts rule out is drawn as its cut branch.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree } from '../choice-tree.ts';
import { N, TREE, quote, showResults } from '../generate-parentheses.ts';

type Entry = { s: string; open: number; close: number };
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  s: string | null;
  open: number | null;
  close: number | null;
  // The count this step checks, and whether the check let the bracket in.
  checked: ['open' | 'close', boolean] | null;
  layer: Item[];
  next: Item[] | null;
};

const entry = (e: Entry): string => `(${quote(e.s)}, ${e.open}, ${e.close})`;
const entries = (es: readonly Entry[] | null): string => (es ? `[${es.map(entry).join(', ')}]` : show(null));
const label = (e: Entry): string => `${e.s || '""'} · ${e.open} · ${e.close}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let layer: Entry[] | null = null;
  let next: Entry[] | null = null;
  let step: number | null = null;
  let at: Entry | null = null;
  let checked: View['checked'] = null;
  let added: string | null = null;
  let final = false;
  // Strings of earlier layers, already grown by a bracket, and the brackets the counts ruled out.
  const grown = new Set<string>();
  const cut = new Set<string>();
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    const reach = (id: string, s: CellState): void => {
      st[id] = s;
      if (id) ed[id] = 'tree';
    };
    for (const id of grown) reach(id, 'out');
    for (const id of cut) {
      st[id] = 'alt';
      ed[id] = 'alt';
    }
    for (const e of layer ?? []) reach(e.s, final ? 'done' : e === at ? 'cur' : 'fr');
    for (const e of next ?? []) reach(e.s, e.s === added ? 'cur' : 'done');
    if (added !== null) ed[added] = 'cur';
    return {
      st,
      ed,
      s: at?.s ?? null,
      open: at?.open ?? null,
      close: at?.close ?? null,
      checked,
      layer: (layer ?? []).map((e): Item => [label(e), final ? 'done' : e === at ? 'cur' : 'fr']),
      next: next && next.map((e): Item => [label(e), e.s === added ? 'cur' : 'done']),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['n', show(N)],
        ['step', show(step)],
        ['s', at ? quote(at.s) : show(null)],
        ['open', show(at?.open)],
        ['close', show(at?.close)],
        ['layer', entries(layer)],
        ['next', entries(next)],
      ],
      cap: T(en, ru),
      view: view(),
    });
    added = null;
    checked = null;
  };

  layer = [{ s: '', open: 0, close: 0 }];
  push(
    1,
    `Build every balanced string of ${N} pairs of brackets, one bracket longer at each step. The first layer is the empty string, with nothing open or closed`,
    `Строим все правильные строки из ${N} пар скобок, на каждом шаге на скобку длиннее. Первый слой — пустая строка, ничего не открыто и не закрыто`,
  );
  for (let k = 1; k <= 2 * N; k++) {
    step = k;
    push(
      2,
      k === 1 ? `step = 1: grow the empty string by its first bracket` : `step = ${k}: grow the strings of ${k - 1} bracket${k > 2 ? 's' : ''} by one more`,
      k === 1 ? `step = 1: даём пустой строке первую скобку` : `step = ${k}: наращиваем строки длины ${k - 1} ещё на одну скобку`,
    );
    next = [];
    push(3, 'next = []: the strings one bracket longer go here', 'next = []: сюда пойдут строки на скобку длиннее');
    for (const e of layer) {
      at = e;
      const { s, open, close } = e;
      push(
        4,
        `Take s = ${quote(s)}: open = ${open}, close = ${close}`,
        `Берём s = ${quote(s)}: open = ${open}, close = ${close}`,
      );
      checked = ['open', open < N];
      if (open < N) {
        push(5, `open = ${open} < ${N}: there is room for one more "("`, `open = ${open} < ${N}: есть место ещё для одной "("`);
        next.push({ s: `${s}(`, open: open + 1, close });
        added = `${s}(`;
        push(
          6,
          `Add ${quote(`${s}(`)} to next, with open = ${open + 1}, close = ${close}`,
          `Добавляем ${quote(`${s}(`)} в next, open = ${open + 1}, close = ${close}`,
        );
      } else {
        cut.add(`${s}(`);
        push(5, `open = ${open} = n: both "(" are used, so ${quote(`${s}(`)} is cut off`, `open = ${open} = n: обе "(" уже стоят, поэтому ${quote(`${s}(`)} отрезаем`);
      }
      checked = ['close', close < open];
      if (close < open) {
        push(7, `close = ${close} < open = ${open}: a "(" is still waiting for its ")"`, `close = ${close} < open = ${open}: одна "(" ещё ждёт свою ")"`);
        next.push({ s: `${s})`, open, close: close + 1 });
        added = `${s})`;
        push(
          8,
          `Add ${quote(`${s})`)} to next, with open = ${open}, close = ${close + 1}`,
          `Добавляем ${quote(`${s})`)} в next, open = ${open}, close = ${close + 1}`,
        );
      } else {
        cut.add(`${s})`);
        push(
          7,
          open === 0
            ? `close = 0 is not less than open = 0: a ")" here would close nothing, so no string starts with ")"`
            : `close = ${close} = open = ${open}: every "(" is closed, a ")" would close nothing. ${quote(`${s})`)} is cut off`,
          open === 0
            ? `close = 0 не меньше open = 0: ")" здесь ничего бы не закрыла, поэтому ни одна строка не начинается с ")"`
            : `close = ${close} = open = ${open}: все "(" закрыты, ")" ничего бы не закрыла. ${quote(`${s})`)} отрезаем`,
        );
      }
    }
    at = null;
    for (const e of layer) grown.add(e.s);
    layer = next;
    next = null;
    const n = layer.length;
    push(
      9,
      k < 2 * N
        ? `layer = next: ${n} string${n > 1 ? 's' : ''} of ${k} bracket${k > 1 ? 's' : ''}, the next level of the tree`
        : `layer = next: ${n} strings of ${k} brackets, every "(" closed`,
      k < 2 * N
        ? `layer = next: ${n === 1 ? 'одна строка' : `${n} строки`} из ${k} ${k === 1 ? 'скобки' : 'скобок'} — следующий уровень дерева`
        : `layer = next: ${n} строки из ${k} скобок, все "(" закрыты`,
    );
  }
  step = null;
  final = true;
  const out = showResults(layer.map((e) => e.s));
  push(10, `Return the strings of the last layer: ${out}`, `Возвращаем строки последнего слоя: ${out}`);
  return f;
}

function render(view: View, lang: ContentLang): string {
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
  // Each entry as s · open · close.
  const row = (name: string, items: Item[] | null, y: number): string => {
    let r = text(8, y, name, 'th', 'start') + text(64, y, '(s · open · close)', 'ts', 'start');
    if (!items?.length) return r + text(8, y + 27, items ? '[ ]' : '—', 'ts', 'start');
    // A layer holds at most two entries here, so each gets a wide cell: (()) · 2 · 2 is twelve characters.
    items.forEach(([v, st], k) => (r += cell(8 + k * 160, y + 14, 150, 26, st, v)));
    return r;
  };
  const y1 = y0 + 46;
  s += row('layer', view.layer, y1);
  const y2 = y1 + 52;
  s += row('next', view.next, y2);
  return svg(y2 + 50, s, lang === 'ru' ? `правильные строки из ${N} пар, слой за слоем` : `balanced strings of ${N} pairs, layer by layer`);
}

// The strings of the last layer, read off the drawing: each cell is s · open · close.
const finalStrings = (fs: Frame<View>[]): string[] => (fs.at(-1)?.view.layer ?? []).map(([v]: Item) => v.split(' · ')[0] ?? '');

const alt: AltRun<View> = {
  example: T(
    `every balanced string of ${N} pairs without recursion: each layer is one bracket longer, and the counts cut off the brackets that would break a string.`,
    `все правильные строки из ${N} пар без рекурсии: каждый слой на скобку длиннее, а счётчики отрезают скобки, которые испортили бы строку.`,
  ),
  why: {
    en: [
      'Each entry carries its own open and close counts, so the checks that the recursion makes before a call are made here on the entry: "(" while open < n, ")" while close < open. Every string in a layer is the beginning of a balanced one.',
      'After 2n steps every string has 2n brackets with open = close = n, so the last layer holds exactly the balanced strings, and each once: every entry gives each bracket at most once.',
      'A layer is one level of the recursion\'s tree, and each layer keeps "(" before ")", so the last layer comes out in the same order as the recursion saves the strings.',
    ],
    ru: [
      'Каждая запись несёт свои счётчики open и close, поэтому проверки, которые рекурсия делает перед вызовом, здесь делаются над записью: "(" — пока open < n, ")" — пока close < open. Каждая строка слоя — начало правильной строки.',
      'Через 2n шагов в каждой строке 2n скобок и open = close = n, поэтому последний слой — это ровно правильные строки, и каждая по одному разу: из записи каждая скобка добавляется не больше одного раза.',
      'Слой — это один уровень дерева рекурсии, и в каждом слое "(" идёт раньше ")", поэтому последний слой выходит в том же порядке, в каком рекурсия сохраняет строки.',
    ],
  },
  complexity: T(
    'Time O(√n × 4ⁿ): the counts let through O(4ⁿ / √n) beginnings of strings over all the layers, and each new one is copied in up to 2n steps. Memory O(√n × 4ⁿ) besides the answer: next holds a whole layer of strings at once, where the recursion keeps one string per level of its call stack.',
    'Время O(√n × 4ⁿ): за все слои счётчики пропускают O(4ⁿ / √n) начал строк, и каждое новое копируется за 2n шагов. Память O(√n × 4ⁿ) помимо ответа: next держит целый слой строк сразу, а рекурсия — по строке на уровень стека вызовов.',
  ),
  code: [
    'function generateParenthesis(n):',
    '    layer = [("", 0, 0)]  // (s, open, close)',
    '    for step from 1 to 2 * n:',
    '        next = []',
    '        for (s, open, close) in layer:',
    '            if open < n:  // room for one more (',
    '                next.add((s + "(", open + 1, close))',
    '            if close < open:  // a ( is still not closed',
    '                next.add((s + ")", open, close + 1))',
    '        layer = next  // one bracket longer',
    '    return [s for (s, open, close) in layer]',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не были')],
    ['fr', T('in layer: waits for its bracket', 'в layer: ждёт свою скобку')],
    ['cur', T('this step; the count lets the bracket in', 'этот шаг; счётчик пускает скобку')],
    ['alt', T('cut off: the count rules the bracket out', 'отрезано: счётчик не пускает скобку')],
    ['done', T('in next, or a finished string', 'в next или готовая строка')],
    ['out', T('a shorter string, already grown', 'короткая строка, уже наращена')],
  ],
  frames,
  render,
  answer: (fs) => showResults(finalStrings(fs)),
  check(fs) {
    const got = finalStrings(fs);
    // Brute force: every string of 2n brackets, kept when no prefix closes more than it opened and it ends even.
    const want: string[] = [];
    for (let mask = 0; mask < 2 ** (2 * N); mask++) {
      const str = Array.from({ length: 2 * N }, (_, k) => ((mask >> (2 * N - 1 - k)) & 1 ? ')' : '(')).join('');
      let depth = 0;
      let ok = true;
      for (const ch of str) if ((depth += ch === '(' ? 1 : -1) < 0) ok = false;
      if (ok && depth === 0) want.push(str);
    }
    return got.length === want.length && [...got].sort().join() === [...want].sort().join() ? { ok: true } : { ok: false, msg: `last layer ${showResults(got)}` };
  },
};

export default alt;
