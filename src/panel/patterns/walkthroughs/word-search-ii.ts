// 212. Word Search II, on our own example: the words go into a trie, and one walk over the grid follows the trie at the
// same time. The walk from "t" finds both "ten" and "tea", because their shared start "te" is walked once, and it gives
// up on "to" as soon as the next cell holds a letter no word continues with.
import { T, callStack, cell, row, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Text, Walkthrough } from '../core.ts';
import { cap1, childrenOf, drawTrie, layoutTrie, nameEn, nodeVar, prefixes, q, qr } from './trie-drawing.ts';

const BOARD = ['tea', 'ons'];
const WORDS = ['toe', 'tea', 'ten'];
const ROWS = BOARD.length;
const COLS = BOARD[0]?.length ?? 0;
const NODES = prefixes(WORDS);
const POS = layoutTrie(NODES, 210, 340);
const DIRS: [number, number, Text][] = [
  [-1, 0, T('Above', 'Сверху')],
  [1, 0, T('Below', 'Снизу')],
  [0, -1, T('Left', 'Слева')],
  [0, 1, T('Right', 'Справа')],
];
const CW = 36;
const GAP = 4;
const GX = 26;
const GY = 30;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);

type Cell = [number, number];
type View = {
  cells: CellState[][];
  // The trie nodes of the calls on the stack, outermost first.
  stack: string[];
  going: string | null;
  // Nodes that still hold their word.
  ends: string[];
  done: string[];
  found: string[];
};

const at = ([r, c]: Cell): string => `(${r}, ${c})`;
const letter = ([r, c]: Cell): string => BOARD[r]?.[c] ?? '';

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = BOARD.map((line) => [...line]);
  const calls = callStack();
  const path: Cell[] = [];
  const stack: string[] = [];
  const ends: string[] = [];
  const done: string[] = [];
  const found: string[] = [];
  let built = false;
  let r: number | null = null;
  let c: number | null = null;
  let ch: string | null = null;
  let check: { cell: Cell; ok: boolean } | null = null;
  let going: string | null = null;
  // The cells that spell a word, on the steps that add it.
  let spelled: Cell[] | null = null;
  const vars = (): [string, string][] => {
    const top = stack.at(-1);
    return [
      ['board', `${ROWS} × ${COLS}`],
      ['words', `[${WORDS.join(', ')}]`],
      ['found', `[${found.join(', ')}]`],
      ['r', r === null ? '–' : String(r)],
      ['c', c === null ? '–' : String(c)],
      ['node', top === undefined ? '–' : nodeVar(top)],
      ['ch', ch === null ? '–' : q(ch)],
    ];
  };
  const view = (): View => {
    const cells = BOARD.map((line, i) => [...line].map((_, j): CellState => (path.some(([a, b]) => a === i && b === j) ? 'fr' : 'new')));
    const mark = ([i, j]: Cell, st: CellState): void => {
      const line = cells[i];
      if (line) line[j] = st;
    };
    const top = path.at(-1);
    if (top) mark(top, 'cur');
    if (check) mark(check.cell, check.ok ? 'alt' : 'out');
    for (const x of spelled ?? []) mark(x, 'done');
    return { cells, stack: [...stack], going, ends: built ? [...ends] : [], done: [...done], found: [...found] };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view(), calls: calls.snapshot() });
  };

  const dfs = (cellAt: Cell, p: string): void => {
    const [cr, cc] = cellAt;
    const record = calls.enter('dfs', `${cr}, ${cc}, ${q(p)}`);
    path.push(cellAt);
    stack.push(p);
    r = cr;
    c = cc;
    ch = null;
    check = null;
    going = null;
    if (ends.includes(p)) {
      push(8, `${at(cellAt)} ends the path ${q(p)}, and its node holds the word ${q(p)}`, `${at(cellAt)} завершает путь ${qr(p)}, и в его узле лежит слово ${qr(p)}`);
      found.push(p);
      record.saved = true;
      spelled = [...path];
      push(9, `Add ${q(p)} to found`, `Добавляем ${qr(p)} в found`);
      ends.splice(ends.indexOf(p), 1);
      done.push(p);
      push(10, `Clear the word on the node: another path that spells ${q(p)} will not add it twice`, `Убираем слово из узла: другой путь, который сложит ${qr(p)}, не добавит его второй раз`);
      spelled = null;
    } else {
      const more = childrenOf(NODES, p).length;
      push(
        8,
        `The node ${q(p)} holds no word: ${q(p)} is only the start of ${more === 1 ? 'a word' : `${more} words`}`,
        `В узле ${qr(p)} нет слова: ${qr(p)} — только начало ${more === 1 ? 'слова' : `${more} слов`}`,
      );
    }
    ch = letter(cellAt);
    push(11, `Remember ch = board[${cr}][${cc}] = ${q(ch)}`, `Запоминаем ch = board[${cr}][${cc}] = ${qr(ch)}`);
    const row0 = board[cr];
    if (row0) row0[cc] = '#';
    push(12, `Mark ${at(cellAt)} with #: this walk cannot step on it again`, `Помечаем ${at(cellAt)} знаком #: этот обход больше на неё не наступит`);
    for (const [dr, dc, dir] of DIRS) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const next: Cell = [nr, nc];
      const v = board[nr]?.[nc] ?? '';
      const child = p + v;
      const ok = v !== '#' && NODES.includes(child);
      check = { cell: next, ok };
      if (v === '#') {
        push(14, `${dir.en}: ${at(next)} is marked #, it is on this walk already`, `${dir.ru}: ${at(next)} помечена #, она уже на этом пути`);
        continue;
      }
      if (!ok) {
        const kids = childrenOf(NODES, p).map((x) => x.slice(-1));
        push(
          14,
          kids.length
            ? `${dir.en}: ${at(next)} holds ${q(v)}, but after ${q(p)} only ${kids.map(q).join(' or ')} goes on: skip it`
            : `${dir.en}: ${at(next)} holds ${q(v)}, but no word goes on past ${q(p)}: skip it`,
          kids.length
            ? `${dir.ru}: в ${at(next)} стоит ${qr(v)}, но после ${qr(p)} идёт только ${kids.map(qr).join(' или ')}: пропускаем`
            : `${dir.ru}: в ${at(next)} стоит ${qr(v)}, но ни одно слово не продолжается после ${qr(p)}: пропускаем`,
        );
        continue;
      }
      push(14, `${dir.en}: ${at(next)} holds ${q(v)}, and ${nameEn(p)} has the child ${q(v)}`, `${dir.ru}: в ${at(next)} стоит ${qr(v)}, и у ${qr(p.slice(-1))} есть потомок ${qr(v)}`);
      going = child;
      push(15, `Go on: dfs(${nr}, ${nc}, ${q(child)})`, `Идём дальше: dfs(${nr}, ${nc}, ${qr(child)})`);
      dfs(next, child);
      r = cr;
      c = cc;
      ch = letter(cellAt);
      going = null;
      check = null;
      // The step back on the call line (MAR-267).
      push(15, `dfs(${nr}, ${nc}, ${q(child)}) is done: back in ${at(cellAt)} on the call line`, `dfs(${nr}, ${nc}, ${qr(child)}) закончил: вернулись в ${at(cellAt)} на строку вызова`);
    }
    check = null;
    if (row0) row0[cc] = ch;
    push(
      16,
      `No neighbour is left: unmark ${at(cellAt)}, it is ${q(ch)} again for other walks`,
      `Соседей больше нет: снимаем пометку с ${at(cellAt)}, там снова ${qr(ch)} для других обходов`,
    );
    path.pop();
    stack.pop();
    calls.leave();
  };

  const root = calls.enter('findWords', 'board, words');
  ends.push(...WORDS);
  built = true;
  push(
    1,
    `Put ${WORDS.map(q).join(', ')} into a trie, as on the card; each word is kept on its last node (double ring)`,
    `Кладём ${WORDS.map(qr).join(', ')} в префиксное дерево, как на карточке; каждое слово хранится в своём последнем узле (двойное кольцо)`,
  );
  push(2, 'Nothing is found yet', 'Пока ничего не найдено');
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < COLS; j++) {
      r = i;
      c = j;
      ch = null;
      const v = letter([i, j]);
      if (!NODES.includes(v)) {
        push(4, `${at([i, j])} holds ${q(v)}: no word starts with ${q(v)}, skip it`, `В ${at([i, j])} стоит ${qr(v)}: ни одно слово не начинается с ${qr(v)}, пропускаем`);
        continue;
      }
      push(4, `${at([i, j])} holds ${q(v)}: the root has the child ${q(v)}`, `В ${at([i, j])} стоит ${qr(v)}: у корня есть потомок ${qr(v)}`);
      going = v;
      push(5, `Start a walk here: dfs(${i}, ${j}, ${q(v)})`, `Начинаем отсюда обход: dfs(${i}, ${j}, ${qr(v)})`);
      dfs([i, j], v);
      going = null;
      r = i;
      c = j;
      ch = null;
      push(5, `The walk from ${at([i, j])} is over: back on the call line`, `Обход из ${at([i, j])} закончен: вернулись на строку вызова`);
    }
  r = null;
  c = null;
  ch = null;
  root.ret = `[${found.join(', ')}]`;
  const missed = WORDS.filter((w) => !found.includes(w));
  push(
    6,
    `Every cell is tried: return [${found.join(', ')}]${missed.length ? `. ${cap1(missed.map(q).join(', '))} is not on the board` : ''}`,
    `Все клетки перебраны: возвращаем [${found.join(', ')}]${missed.length ? `. ${cap1(missed.map(qr).join(', '))} на доске нет` : ''}`,
  );
  return f;
}

// Brute force: a word is on the board when some path of distinct touching cells spells it.
const onBoard = (w: string): boolean => {
  const go = (i: number, j: number, k: number, used: Set<string>): boolean => {
    if (i < 0 || i >= ROWS || j < 0 || j >= COLS || used.has(`${i},${j}`) || BOARD[i]?.[j] !== w[k]) return false;
    if (k === w.length - 1) return true;
    const next = new Set(used).add(`${i},${j}`);
    return DIRS.some(([di, dj]) => go(i + di, j + dj, k + 1, next));
  };
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) if (go(i, j, 0, new Set())) return true;
  return false;
};

const walkthrough: Walkthrough<View> = {
  slug: 'word-search-ii',
  pattern: 'trie',
  titleRu: 'Поиск слов II',
  hook: T('Build a trie of the words and run DFS from each cell only along trie children: O(m·n · 4 · 3^(L−1)).', 'Строим префиксное дерево слов и идём DFS из каждой клетки только по его детям — O(m·n · 4 · 3^(L−1)).'),
  label: T('Trie and grid together', 'Дерево и сетка вместе'),
  retold: T(
    `There is a grid of letters and a list of words. Return every word that can be spelled by a path of cells touching up, down, left or right, with no cell used twice in one word. Our example: the grid ${BOARD.join(' / ')} and the words ${WORDS.join(', ')} — the answer is [ten, tea]; "toe" is not on the board.`,
    `Есть сетка букв и список слов. Нужно вернуть все слова, которые складываются по пути из клеток, соседних сверху, снизу, слева или справа, причём в одном слове клетка берётся не больше одного раза. Наш пример: сетка ${BOARD.join(' / ')} и слова ${WORDS.join(', ')} — ответ [ten, tea]; «toe» на доске нет.`,
  ),
  example: T(
    `the grid ${BOARD.join(' / ')} and the words ${WORDS.join(', ')}. The trie on the right follows the walk: a double ring is a word not found yet.`,
    `сетка ${BOARD.join(' / ')} и слова ${WORDS.join(', ')}. Дерево справа идёт вместе с обходом: двойное кольцо — ещё не найденное слово.`,
  ),
  why: {
    en: [
      'The walk steps into a cell only when the trie has a child for its letter, so the path so far is always the start of some word. A path that is the start of no word stops at once.',
      'One walk serves every word at the same time: "ten" and "tea" share "te", which is walked once, and each word is found when the walk reaches the node that holds it.',
      'The # mark keeps one path from using a cell twice, and the unmark on the way back frees it for other paths. Clearing the word from its node keeps a word that two paths spell from being added twice.',
    ],
    ru: [
      'Обход входит в клетку, только если у узла дерева есть потомок с её буквой, поэтому пройденный путь всегда — начало какого-то слова. Путь, с которого не начинается ни одно слово, сразу обрывается.',
      'Один обход работает на все слова сразу: у «ten» и «tea» общее «te», его проходим один раз, а каждое слово находится, когда обход доходит до узла, где оно лежит.',
      'Пометка # не даёт одному пути взять клетку дважды, а снятие пометки на обратном пути освобождает её для других путей. Убранное из узла слово не добавится второй раз, если его сложат два пути.',
    ],
  },
  complexity: T(
    'Time O(m·n · 4 · 3^(L−1)) in the worst case for an m×n grid and words of up to L letters: a walk starts from each cell, the first step has 4 directions and every later one at most 3. The trie usually cuts this short. Memory O(total letters of the words) for the trie and O(L) for the call stack.',
    'Время O(m·n · 4 · 3^(L−1)) в худшем случае для сетки m×n и слов до L букв: обход стартует из каждой клетки, у первого шага 4 направления, у следующих — не больше 3. Дерево обычно обрывает это гораздо раньше. Память O(суммы длин слов) на дерево и O(L) на стек вызовов.',
  ),
  code: [
    'function findWords(board, words):',
    '    root = trie of words  // word kept on its end node',
    '    found = []',
    '    for each cell (r, c) of board:',
    '        if board[r][c] in root.children:',
    '            dfs(r, c, root.children[board[r][c]])',
    '    return found',
    'function dfs(r, c, node):',
    '    if node.word is not none:',
    '        add node.word to found',
    '        node.word = none  // never added twice',
    '    ch = board[r][c]',
    "    board[r][c] = '#'",
    '    for each neighbour (nr, nc) of (r, c):',
    '        if board[nr][nc] in node.children:',
    '            dfs(nr, nc, node.children[board[nr][nc]])',
    '    board[r][c] = ch',
  ],
  legend: [
    ['new', T('free cell; a node not on the walk', 'свободная клетка; узел вне обхода')],
    ['fr', T('on the walk: a cell marked #, its node', 'на пути: клетка с #, её узел')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('neighbour the walk goes on to', 'сосед, куда идёт обход')],
    ['out', T('neighbour no word goes on to', 'сосед, которым не продолжается ни одно слово')],
    ['done', T('word found', 'слово найдено')],
  ],
  // The walk over the grid with a stack of cells and their trie nodes, without recursion (MAR-290): loaded only when the
  // reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/word-search-ii.ts') },
  frames,
  render(view, lang) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
    for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
    view.cells.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, BOARD[r]?.[c]))));
    const top = view.stack.at(-1);
    const stateOf = (p: string): CellState =>
      view.done.includes(p) && !view.stack.includes(p) ? 'done' : p === top ? 'cur' : view.stack.includes(p) ? 'fr' : p === view.going ? 'alt' : view.done.includes(p) ? 'done' : 'new';
    const kindOf = (p: string): EdgeKind => (p === view.going ? 'cur' : view.stack.includes(p) ? 'tree' : 'new');
    s += drawTrie({ nodes: NODES, pos: POS, ends: view.ends, state: stateOf, edgeKind: kindOf });
    s += row(lang === 'ru' ? 'найдено' : 'found', view.found.map((w): [string, CellState] => [w, 'done']), 128, { x0: 66, w: 34 });
    return svg(176, s, `${BOARD.join(' / ')}; ${WORDS.join(', ')}`);
  },
  check(fs) {
    const got = [...(fs.at(-1)?.view.found ?? [])].sort().join();
    const want = WORDS.filter(onBoard).sort().join();
    return got === want ? { ok: true } : { ok: false, msg: `found ${got}, brute force ${want}` };
  },
};

export default walkthrough;
