import { T, callStack, svg, text, cell, array } from './core.ts';
import type { CellState, Frame, Text, Variant } from './core.ts';

const GRID = ['NSO', 'ECT', 'SEA'];
const WORD = 'SEAT';
const ROWS = GRID.length;
const COLS = GRID[0]?.length ?? 0;
const DIRS: [number, number, Text][] = [
  [-1, 0, T('Above', 'Сверху')],
  [1, 0, T('Below', 'Снизу')],
  [0, -1, T('Left', 'Слева')],
  [0, 1, T('Right', 'Справа')],
];
const CW = 40;
const GAP = 4;
const GX = 34;
const GY = 24;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);

type Cell = [number, number];
type View = { states: CellState[][]; word: CellState[]; k: number | null; answer: boolean | null; path: Cell[] };

const at = ([r, c]: Cell): string => `(${r}, ${c})`;
const key = ([r, c]: Cell): string => `${r},${c}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const grid = GRID.map((line) => [...line]);
  const calls: { cell: Cell; k: number; next: Cell | null }[] = [];
  const undone = new Set<string>();
  let starts: Cell[] | null = null;
  const found: Cell[] = [];
  let answer: boolean | null = null;
  const top = (): (typeof calls)[number] | undefined => calls[calls.length - 1];
  const vars = (): [string, string][] => {
    const t = top();
    return [
      ['grid', `${ROWS} × ${COLS}`],
      ['word', `"${WORD}"`],
      ['starts', starts ? `[${starts.map(at).join(', ')}]` : '–'],
      ['cell', t ? at(t.cell) : '–'],
      ['k', t ? String(t.k) : '–'],
      ['next', t?.next ? at(t.next) : '–'],
    ];
  };
  const view = (): View => {
    const states: CellState[][] = GRID.map((line, r) => [...line].map((_, c): CellState => (undone.has(key([r, c])) ? 'out' : 'new')));
    const mark = ([r, c]: Cell, st: CellState): void => {
      const line = states[r];
      if (line) line[c] = st;
    };
    for (const call of calls) mark(call.cell, 'fr');
    const t = top();
    if (t) mark(t.cell, 'cur');
    if (t?.next) mark(t.next, 'alt');
    for (const c of found) mark(c, 'done');
    const k = t?.k ?? null;
    const word = [...WORD].map((_, j): CellState => {
      if (found.length) return 'done';
      if (k === null || j > k + 1) return 'new';
      if (j < k) return 'fr';
      if (j === k) return 'cur';
      return t?.next ? 'alt' : 'new';
    });
    return { states, word, k: found.length ? null : k, answer, path: [...found] };
  };
  const stack = callStack();
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: stack.snapshot() });
  };

  const setCell = ([r, c]: Cell, ch: string): void => {
    const line = grid[r];
    if (line) line[c] = ch;
  };

  const search = (cellAt: Cell, k: number): boolean => {
    const me = { cell: cellAt, k, next: null as Cell | null };
    calls.push(me);
    const record = stack.enter('search', `${at(cellAt)}, ${k}`);
    const [r, c] = cellAt;
    undone.delete(key(cellAt));
    if (k === WORD.length - 1) {
      found.push(cellAt);
      push(1, `${at(cellAt)} holds ${WORD[k]}, the last letter of ${WORD}`, `В ${at(cellAt)} стоит ${WORD[k]} — последняя буква ${WORD}`);
      record.ret = 'true';
      push(2, 'The whole word is spelled: return true', 'Слово собрано целиком: возвращаем true');
      calls.pop();
      stack.leave();
      return true;
    }
    // Every call starts on its check (MAR-267), so going down into a call is a step of its own.
    push(
      1,
      `In search(${at(cellAt)}, ${k}): k = ${k} < ${WORD.length - 1}, ${WORD[k]} is not the last letter`,
      `В search(${at(cellAt)}, ${k}): k = ${k} < ${WORD.length - 1}, ${WORD[k]} — не последняя буква`,
    );
    setCell(cellAt, '#');
    push(
      3,
      `${at(cellAt)} holds ${WORD[k]} = word[${k}]: mark it # so the path cannot use it twice`,
      `В ${at(cellAt)} стоит ${WORD[k]} = word[${k}]: помечаем её #, чтобы путь не прошёл здесь дважды`,
    );
    let tried = false;
    for (const [dr, dc, dir] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const next: Cell = [nr, nc];
      me.next = next;
      const ch = grid[nr]?.[nc] ?? '';
      const need = WORD[k + 1] ?? '';
      if (ch !== need) {
        push(
          5,
          ch === '#'
            ? `${dir.en}: ${at(next)} is marked #, it is already on the path`
            : `${dir.en}: ${at(next)} holds ${ch}, not ${need}`,
          ch === '#'
            ? `${dir.ru}: ${at(next)} помечена #, она уже на пути`
            : `${dir.ru}: в ${at(next)} стоит ${ch}, а не ${need}`,
        );
        continue;
      }
      push(5, `${dir.en}: ${at(next)} holds ${need} = word[${k + 1}]`, `${dir.ru}: в ${at(next)} стоит ${need} = word[${k + 1}]`);
      push(6, `Go deeper: search(${at(next)}, ${k + 1})`, `Идём глубже: search(${at(next)}, ${k + 1})`);
      const got = search(next, k + 1);
      stack.back(String(got));
      me.next = next;
      // The step back on the call line (MAR-267), with what the call returned.
      push(
        6,
        got ? `search(${at(next)}, ${k + 1}) returned true: back in ${at(cellAt)}` : `search(${at(next)}, ${k + 1}) returned false: back in ${at(cellAt)}, ${at(next)} was a dead end`,
        got ? `search(${at(next)}, ${k + 1}) вернул true: снова в ${at(cellAt)}` : `search(${at(next)}, ${k + 1}) вернул false: снова в ${at(cellAt)}, ${at(next)} оказалась тупиком`,
      );
      if (got) {
        found.unshift(cellAt);
        record.ret = 'true';
        push(7, `search(${at(next)}) found the rest: return true`, `search(${at(next)}) нашёл остаток слова: возвращаем true`);
        calls.pop();
        stack.leave();
        return true;
      }
      me.next = null;
      tried = true;
    }
    me.next = null;
    push(
      4,
      tried ? `No neighbour is left: ${at(cellAt)} is a dead end` : `No neighbour of ${at(cellAt)} holds ${WORD[k + 1]}: a dead end`,
      tried ? `Соседей больше нет: ${at(cellAt)} — тупик` : `Ни в одной соседней с ${at(cellAt)} клетке нет ${WORD[k + 1]}: тупик`,
    );
    setCell(cellAt, WORD[k] ?? '');
    undone.add(key(cellAt));
    push(8, `Unmark ${at(cellAt)}: it is ${WORD[k]} again, free for other paths`, `Снимаем пометку с ${at(cellAt)}: там снова ${WORD[k]}, она свободна для других путей`);
    record.ret = 'false';
    push(9, `Return false: no path through ${at(cellAt)} works`, `Возвращаем false: через ${at(cellAt)} путь не идёт`);
    calls.pop();
    stack.leave();
    return false;
  };

  const root = stack.enter('exist', `grid, "${WORD}"`);
  push(11, `Is ${WORD} spelled by a path in the grid?`, `Складывается ли ${WORD} по пути в сетке?`);
  starts = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (GRID[r]?.[c] === WORD[0]) starts.push([r, c]);
  push(12, `${WORD[0]} stands in ${starts.length} cells: each one is a start`, `${WORD[0]} стоит в ${starts.length} клетках: каждая — старт`);
  let ok = false;
  for (const [n, s] of starts.entries()) {
    push(
      13,
      n === 0 ? `Try the first start: search(${at(s)}, 0)` : `Try the next start: search(${at(s)}, 0)`,
      n === 0 ? `Пробуем первый старт: search(${at(s)}, 0)` : `Пробуем следующий старт: search(${at(s)}, 0)`,
    );
    const got = search(s, 0);
    // A step of its own back in exist, apart from the next start or the final return (MAR-267).
    stack.back(String(got));
    push(
      13,
      got ? `search(${at(s)}, 0) returned true: the word starts at ${at(s)}` : `search(${at(s)}, 0) returned false: that start failed`,
      got ? `search(${at(s)}, 0) вернул true: слово начинается в ${at(s)}` : `search(${at(s)}, 0) вернул false: этот старт не сработал`,
    );
    if (got) {
      ok = true;
      break;
    }
  }
  answer = ok;
  root.ret = String(ok);
  push(
    13,
    ok ? `Return true: ${WORD} is spelled by ${found.map(at).join(' → ')}` : `No start works: return false`,
    ok ? `Возвращаем true: ${WORD} складывается по ${found.map(at).join(' → ')}` : `Ни один старт не подошёл: возвращаем false`,
  );
  return f;
}

const variant: Variant<View> = {
  id: 'grid',
  label: T('Path on a grid', 'Путь по сетке'),
  example: T(
    `find the word ${WORD} in the letter grid ${GRID.join(' / ')}, moving between cells that touch up, down, left or right and using each cell at most once. Answer: it is there: S → E → A along the bottom row, then T above A.`,
    `в сетке букв ${GRID.join(' / ')} найти слово ${WORD}, идя по соседним клеткам (вверх, вниз, влево, вправо) и беря каждую клетку не больше одного раза. Ответ: есть — S → E → A по нижней строке, потом T над A.`,
  ),
  idea: T(
    'The same, but the path runs over a grid. Cells on the path are marked so they are not stepped on twice, and at a dead end the mark is removed so another path can use the cell.',
    'То же, но путь идёт по сетке. Клетки на пути помечаем, чтобы не наступить на них дважды, а в тупике снимаем пометку, чтобы через клетку мог пройти другой путь.',
  ),
  how: {
    en: [
      'Start a search from every cell that holds the first letter.',
      'In a call: if this is the last letter, return true. Otherwise mark the cell (overwrite it with # or keep a used set).',
      'Try the four neighbours: go deeper only into one that holds the next letter. If a call below returns true, return true at once.',
      'If no neighbour works, unmark the cell and return false, so other paths can use it.',
      'With many words, search a trie of the words instead: one walk over the grid follows every word that shares the prefix so far (Word Search II).',
    ],
    ru: [
      'Запускай поиск из каждой клетки с первой буквой.',
      'В вызове: если это последняя буква, верни true. Иначе пометь клетку (замени её на # или храни множество занятых).',
      'Перебери четырёх соседей: иди глубже только в того, где стоит следующая буква. Если вызов ниже вернул true, сразу верни true.',
      'Если ни один сосед не подошёл, сними пометку и верни false, чтобы клетку могли взять другие пути.',
      'Если слов много, ищи по префиксному дереву (trie) этих слов: один обход сетки ведёт сразу все слова с текущим префиксом (Word Search II).',
    ],
  },
  code: [
    'function search(cell, k):',
    '    if k == len(word) - 1:',
    '        return true',
    "    grid[cell] = '#'  // mark: in use",
    '    for each neighbour next of cell:',
    '        if grid[next] == word[k + 1]:',
    '            if search(next, k + 1):',
    '                return true',
    '    grid[cell] = word[k]  // unmark',
    '    return false',
    '',
    'function exist(grid, word):',
    '    starts = cells holding word[0]',
    '    return any(search(s, 0) for s in starts)',
  ],
  legend: [
    ['new', T('free cell', 'свободная клетка')],
    ['fr', T('on the path, marked #', 'на пути, помечена #')],
    ['cur', T('current cell', 'текущая клетка')],
    ['alt', T('neighbour being checked', 'проверяемый сосед')],
    ['out', T('dead end, unmarked', 'тупик, пометка снята')],
    ['done', T('the path found', 'найденный путь')],
  ],
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
    view.states.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, GRID[r]?.[c]))));
    s += text(206, 18, lang === 'ru' ? 'слово' : 'word', 'th', 'start');
    const w = array({ values: [...WORD], states: view.word, y: 52, w: 32, gap: 6, x0: 206, ptrs: [[view.k, 'k']] });
    s += w.svg;
    return svg(Y(ROWS) + 4, s);
  },
  check(fs) {
    // Brute force: every sequence of distinct cells, kept when neighbours touch and the letters spell the word.
    const cells: Cell[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push([r, c]);
    const paths = (len: number): Cell[][] =>
      len === 0 ? [[]] : paths(len - 1).flatMap((p) => cells.filter((x) => !p.some((y) => key(y) === key(x))).map((x) => [...p, x]));
    const touch = ([a, b]: Cell, [c, d]: Cell): boolean => Math.abs(a - c) + Math.abs(b - d) === 1;
    const want = paths(WORD.length).some(
      (p) => p.every(([r, c], j) => GRID[r]?.[c] === WORD[j]) && p.every((x, j) => j === 0 || touch(p[j - 1] ?? x, x)),
    );
    const last = fs.at(-1);
    const got = last?.line === 13 ? last.view.answer : null;
    if (got !== want) return { ok: false, msg: `returned ${got}, brute force ${want}` };
    // A true answer must come with a real path: distinct touching cells that spell the word.
    const p = last?.view.path ?? [];
    const valid =
      !got ||
      (p.length === WORD.length &&
        new Set(p.map(key)).size === p.length &&
        p.every(([r, c], j) => GRID[r]?.[c] === WORD[j] && (j === 0 || touch(p[j - 1] ?? [r, c], [r, c]))));
    return valid ? { ok: true } : { ok: false, msg: `path ${p.map(at).join(' ')} does not spell ${WORD}` };
  },
};

export default variant;
