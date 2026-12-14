// 212. Word Search II without recursion (MAR-290), on the same grid and words as the recursive walkthrough. The walk
// keeps a stack of entries (r, c, node, k): a cell, the trie node its path has reached, and k, the next of the four
// directions to try from it. The top entry tries one direction per turn and pushes the neighbour if the trie goes on
// with its letter; once all four are tried, it unmarks its cell and is popped. The stack is the path, so the cells come
// in the order the recursion visits them, and "ten" is found before "tea" again.
import { T, cell, row, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame, Text } from '../../core.ts';
import { cap1, childrenOf, drawTrie, layoutTrie, nameEn, nodeVar, prefixes, q, qr } from '../trie-drawing.ts';

const BOARD = ['tea', 'ons'];
const WORDS = ['toe', 'tea', 'ten'];
const ROWS = BOARD.length;
const COLS = BOARD[0]?.length ?? 0;
const NODES = prefixes(WORDS);
const POS = layoutTrie(NODES, 210, 340);
const DIRS: [number, number, Text][] = [
  [-1, 0, T('up', 'вверх')],
  [1, 0, T('down', 'вниз')],
  [0, -1, T('left', 'влево')],
  [0, 1, T('right', 'вправо')],
];
const CW = 36;
const GAP = 4;
const GX = 26;
const GY = 30;
const X = (c: number): number => GX + c * (CW + GAP);
const Y = (r: number): number => GY + r * (CW + GAP);

type Cell = [number, number];
type Entry = { cell: Cell; node: string; k: number };
type View = {
  cells: CellState[][];
  // The stack, bottom first: each entry's trie node and the next direction it will try.
  stack: { node: string; k: number }[];
  going: string | null;
  ends: string[];
  done: string[];
  found: string[];
  // The cells holding # on this step: what the drawing shows as 'fr' or under the top's colour.
  marked: Cell[];
};

const at = ([r, c]: Cell): string => `(${r}, ${c})`;
const letter = ([r, c]: Cell): string => BOARD[r]?.[c] ?? '';
const showEntry = (e: Entry): string => `(${e.cell[0]}, ${e.cell[1]}, ${q(e.node)}, ${e.k})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const board = BOARD.map((line) => [...line]);
  const stack: Entry[] = [];
  const ends: string[] = [];
  const done: string[] = [];
  const found: string[] = [];
  let built = false;
  let started = false;
  let i: number | null = null;
  let j: number | null = null;
  let r: number | null = null;
  let c: number | null = null;
  let node: string | null = null;
  let k: number | null = null;
  let check: { cell: Cell; ok: boolean } | null = null;
  let going: string | null = null;
  let spelled: Cell[] | null = null;
  const vars = (): [string, string][] => [
    ['board', `${ROWS} × ${COLS}`],
    ['words', `[${WORDS.join(', ')}]`],
    ['found', `[${found.join(', ')}]`],
    ['i', i === null ? '–' : String(i)],
    ['j', j === null ? '–' : String(j)],
    ['stack', started ? `[${stack.map(showEntry).join(', ')}]` : '–'],
    ['r', r === null ? '–' : String(r)],
    ['c', c === null ? '–' : String(c)],
    ['node', node === null ? '–' : nodeVar(node)],
    ['k', k === null ? '–' : String(k)],
  ];
  const view = (): View => {
    const cells = BOARD.map((line, a) => [...line].map((_, b): CellState => (board[a]?.[b] === '#' ? 'fr' : 'new')));
    const mark = ([a, b]: Cell, st: CellState): void => {
      const line = cells[a];
      if (line) line[b] = st;
    };
    const top = stack.at(-1);
    if (top) mark(top.cell, 'cur');
    if (check) mark(check.cell, check.ok ? 'alt' : 'out');
    for (const x of spelled ?? []) mark(x, 'done');
    return {
      cells,
      stack: stack.map((e) => ({ node: e.node, k: e.k })),
      going,
      ends: built ? [...ends] : [],
      done: [...done],
      found: [...found],
      marked: board.flatMap((line, a) => line.flatMap((v, b): Cell[] => (v === '#' ? [[a, b]] : []))),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };
  // The top entry as the loop reads it on line 9.
  const read = (e: Entry): void => {
    r = e.cell[0];
    c = e.cell[1];
    node = e.node;
    k = e.k;
  };

  ends.push(...WORDS);
  built = true;
  push(
    1,
    `Put ${WORDS.map(q).join(', ')} into a trie, as on the card; each word is kept on its last node (double ring)`,
    `Кладём ${WORDS.map(qr).join(', ')} в префиксное дерево, как на карточке; каждое слово хранится в своём последнем узле (двойное кольцо)`,
  );
  push(2, 'Nothing is found yet', 'Пока ничего не найдено');
  for (let a = 0; a < ROWS; a++)
    for (let b = 0; b < COLS; b++) {
      i = a;
      j = b;
      const v = letter([a, b]);
      if (!NODES.includes(v)) {
        push(4, `${at([a, b])} holds ${q(v)}: no word starts with ${q(v)}, skip it`, `В ${at([a, b])} стоит ${qr(v)}: ни одно слово не начинается с ${qr(v)}, пропускаем`);
        continue;
      }
      push(4, `${at([a, b])} holds ${q(v)}: the root has the child ${q(v)}, go on`, `В ${at([a, b])} стоит ${qr(v)}: у корня есть потомок ${qr(v)}`);
      started = true;
      stack.push({ cell: [a, b], node: v, k: 0 });
      going = v;
      push(5, `Start a walk here: the stack holds (${a}, ${b}, ${q(v)}, 0), k = 0 means just stepped on`, `Начинаем отсюда обход: в стеке (${a}, ${b}, ${qr(v)}, 0), k = 0 — только что наступили`);
      going = null;
      while (stack.length) {
        const e = stack.at(-1) as Entry;
        const here = e.cell;
        const p = e.node;
        read(e);
        check = null;
        if (e.k === 0) {
          if (ends.includes(p)) {
            push(10, `${at(here)} ends the path ${q(p)}, and its node holds the word ${q(p)}`, `${at(here)} завершает путь ${qr(p)}, и в его узле лежит слово ${qr(p)}`);
            found.push(p);
            spelled = [...stack.map((x) => x.cell)];
            push(11, `Add ${q(p)} to found`, `Добавляем ${qr(p)} в found`);
            ends.splice(ends.indexOf(p), 1);
            done.push(p);
            push(12, `Clear the word on the node: another path that spells ${q(p)} will not add it twice`, `Убираем слово из узла: другой путь, который сложит ${qr(p)}, не добавит его второй раз`);
            spelled = null;
          } else {
            const more = childrenOf(NODES, p).length;
            push(
              10,
              `On top: ${at(here)} with k = 0, just stepped on. The node ${q(p)} holds no word: ${q(p)} is only the start of ${more === 1 ? 'a word' : `${more} words`}`,
              `Наверху ${at(here)} с k = 0, только что наступили. В узле ${qr(p)} нет слова: ${qr(p)} — только начало ${more === 1 ? 'слова' : `${more} слов`}`,
            );
          }
          const row0 = board[here[0]];
          if (row0) row0[here[1]] = '#';
          push(13, `Mark ${at(here)} with #: this path cannot step on it again`, `Помечаем ${at(here)} знаком #: этот путь больше на неё не наступит`);
        }
        if (e.k === DIRS.length) {
          push(14, `${at(here)} has tried all four directions`, `${at(here)} перепробовала все четыре направления`);
          const row0 = board[here[0]];
          if (row0) row0[here[1]] = letter(here);
          push(15, `Unmark ${at(here)}: it is ${q(letter(here))} again for other paths`, `Снимаем пометку с ${at(here)}: там снова ${qr(letter(here))} для других путей`);
          stack.pop();
          const under = stack.at(-1);
          push(
            16,
            under ? `Pop it: ${at(under.cell)} is on top again and goes on with direction ${under.k}` : `Pop it: the stack is empty, the walk from ${at([a, b])} is over`,
            under ? `Снимаем её: наверху снова ${at(under.cell)}, она продолжит с направления ${under.k}` : `Снимаем её: стек пуст, обход из ${at([a, b])} закончен`,
          );
          continue;
        }
        const d = e.k;
        e.k = d + 1;
        const [dr, dc, dir] = DIRS[d] ?? [0, 0, T('', '')];
        const nr = here[0] + dr;
        const nc = here[1] + dc;
        k = d;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) {
          push(20, `k = ${d}, ${dir.en} from ${at(here)}: off the board, no letter there`, `k = ${d}, ${dir.ru} от ${at(here)}: за краем доски, буквы там нет`);
          continue;
        }
        const next: Cell = [nr, nc];
        const v = board[nr]?.[nc] ?? '';
        const child = p + v;
        const ok = v !== '#' && NODES.includes(child);
        check = { cell: next, ok };
        if (v === '#') {
          push(20, `k = ${d}, ${dir.en}: ${at(next)} is marked #, it is on this path already`, `k = ${d}, ${dir.ru}: ${at(next)} помечена #, она уже на этом пути`);
          continue;
        }
        if (!ok) {
          const kids = childrenOf(NODES, p).map((x) => x.slice(-1));
          push(
            20,
            kids.length
              ? `k = ${d}, ${dir.en}: ${at(next)} holds ${q(v)}, but after ${q(p)} only ${kids.map(q).join(' or ')} goes on: skip it`
              : `k = ${d}, ${dir.en}: ${at(next)} holds ${q(v)}, but no word goes on past ${q(p)}: skip it`,
            kids.length
              ? `k = ${d}, ${dir.ru}: в ${at(next)} стоит ${qr(v)}, но после ${qr(p)} идёт только ${kids.map(qr).join(' или ')}: пропускаем`
              : `k = ${d}, ${dir.ru}: в ${at(next)} стоит ${qr(v)}, но ни одно слово не продолжается после ${qr(p)}: пропускаем`,
          );
          continue;
        }
        push(20, `k = ${d}, ${dir.en}: ${at(next)} holds ${q(v)}, and ${nameEn(p)} has the child ${q(v)}`, `k = ${d}, ${dir.ru}: в ${at(next)} стоит ${qr(v)}, и у ${qr(p.slice(-1))} есть потомок ${qr(v)}`);
        stack.push({ cell: next, node: child, k: 0 });
        going = child;
        check = null;
        push(
          22,
          `Push (${nr}, ${nc}, ${q(child)}, 0); ${at(here)} waits below it with k = ${d + 1}`,
          `Кладём (${nr}, ${nc}, ${qr(child)}, 0); ${at(here)} ждёт под ней с k = ${d + 1}`,
        );
        going = null;
      }
      r = null;
      c = null;
      node = null;
      k = null;
    }
  i = null;
  j = null;
  const missed = WORDS.filter((w) => !found.includes(w));
  push(
    23,
    `Every cell is tried: return [${found.join(', ')}]${missed.length ? `. ${cap1(missed.map(q).join(', '))} is not on the board` : ''}`,
    `Все клетки перебраны: возвращаем [${found.join(', ')}]${missed.length ? `. ${cap1(missed.map(qr).join(', '))} на доске нет` : ''}`,
  );
  return f;
}

// Brute force: a word is on the board when some path of distinct touching cells spells it.
const onBoard = (w: string): boolean => {
  const go = (a: number, b: number, n: number, used: Set<string>): boolean => {
    if (a < 0 || a >= ROWS || b < 0 || b >= COLS || used.has(`${a},${b}`) || BOARD[a]?.[b] !== w[n]) return false;
    if (n === w.length - 1) return true;
    const next = new Set(used).add(`${a},${b}`);
    return DIRS.some(([da, db]) => go(a + da, b + db, n + 1, next));
  };
  for (let a = 0; a < ROWS; a++) for (let b = 0; b < COLS; b++) if (go(a, b, 0, new Set())) return true;
  return false;
};

function render(view: View, lang: ContentLang): string {
  let s = '';
  for (let c = 0; c < COLS; c++) s += text(X(c) + CW / 2, GY - 11, c, 'ts');
  for (let r = 0; r < ROWS; r++) s += text(GX - 11, Y(r) + CW / 2, r, 'ts');
  view.cells.forEach((line, r) => line.forEach((st, c) => (s += cell(X(c), Y(r), CW, CW, st, BOARD[r]?.[c]))));
  const nodes = view.stack.map((e) => e.node);
  const top = nodes.at(-1);
  const stateOf = (p: string): CellState =>
    view.done.includes(p) && !nodes.includes(p) ? 'done' : p === top ? 'cur' : nodes.includes(p) ? 'fr' : p === view.going ? 'alt' : view.done.includes(p) ? 'done' : 'new';
  const kindOf = (p: string): EdgeKind => (p === view.going ? 'cur' : nodes.includes(p) ? 'tree' : 'new');
  s += drawTrie({ nodes: NODES, pos: POS, ends: view.ends, state: stateOf, edgeKind: kindOf });
  s += row(lang === 'ru' ? 'найдено' : 'found', view.found.map((w): [string, CellState] => [w, 'done']), 128, { x0: 66, w: 34 });
  // The stack under the grid: each entry's node and k, the top on the right.
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    view.stack.map((e, n): [string, CellState] => [`${e.node} ${e.k}`, n === view.stack.length - 1 ? 'cur' : 'fr']),
    176,
    { sub: lang === 'ru' ? 'узел и k' : 'node and k', x0: 66, w: 58 },
  );
  return svg(214, s, `${BOARD.join(' / ')}; ${WORDS.join(', ')}, a stack of cells`);
}

const alt: AltRun<View> = {
  example: T(
    `the same grid ${BOARD.join(' / ')} and words ${WORDS.join(', ')}. The stack under the grid is the path: each entry keeps its trie node and the next direction to try.`,
    `та же сетка ${BOARD.join(' / ')} и слова ${WORDS.join(', ')}. Стек под сеткой — это путь: каждая запись хранит свой узел дерева и следующее направление.`,
  ),
  why: {
    en: [
      'Each entry keeps what a call of the recursion kept: its cell, its trie node and how far its loop over the neighbours got (k), so the top entry carries on exactly where that call would.',
      'A neighbour is pushed only when the trie has a child for its letter, so the stack always spells the start of some word, and a path that starts no word is never pushed.',
      'A cell stays marked # while its entry is on the stack and is unmarked when the entry is popped, so one path never uses a cell twice and other paths can use it later.',
    ],
    ru: [
      'Каждая запись хранит то же, что хранил вызов рекурсии: свою клетку, свой узел дерева и докуда дошёл её перебор соседей (k), поэтому верхняя запись продолжает ровно там, где продолжил бы вызов.',
      'Соседа кладут в стек, только если у узла есть потомок с его буквой, поэтому стек всегда складывает начало какого-то слова, а путь, с которого не начинается ни одно слово, в стек не попадает.',
      'Клетка помечена #, пока её запись в стеке, и помета снимается, когда запись снимают, поэтому один путь не берёт клетку дважды, а другие пути могут взять её потом.',
    ],
  },
  complexity: T(
    'Time O(m·n · 4 · 3^(L−1)) in the worst case, as with recursion: the same cells are tried in the same order. Memory O(total letters of the words) for the trie and O(L) for the stack, one entry per letter of the path, as the call stack had.',
    'Время O(m·n · 4 · 3^(L−1)) в худшем случае, как и с рекурсией: те же клетки пробуются в том же порядке. Память O(суммы длин слов) на дерево и O(L) на стек — по записи на букву пути, как было со стеком вызовов.',
  ),
  code: [
    'function findWords(board, words):',
    '    root = trie of words  // word kept on its end node',
    '    found = []',
    '    for each cell (i, j) of board:',
    '        if board[i][j] not in root.children: continue',
    '        stack = [(i, j, root.children[board[i][j]], 0)]',
    '        while stack is not empty:',
    '            // k: next direction; 0 = just stepped on',
    '            (r, c, node, k) = top of stack',
    '            if k == 0:',
    '                if node.word is not none:',
    '                    add node.word to found',
    '                    node.word = none  // never twice',
    "                board[r][c] = '#'",
    '            if k == 4:  // all four directions tried',
    '                board[r][c] = letter of node  // unmark',
    '                pop from stack',
    '                continue',
    '            top.k = k + 1',
    '            (nr, nc) = (r, c) + direction k  // ↑ ↓ ← →',
    '            if (nr, nc) is on board and',
    '                    board[nr][nc] in node.children:',
    '                push (nr, nc, that child, 0)',
    '    return found',
  ],
  legend: [
    ['new', T('free cell; a node not on the path', 'свободная клетка; узел вне пути')],
    ['fr', T('on the stack: a cell marked #, its node', 'в стеке: клетка с #, её узел')],
    ['cur', T('top of the stack', 'верх стека')],
    ['alt', T('neighbour the walk goes on to', 'сосед, куда идёт обход')],
    ['out', T('neighbour no word goes on to', 'сосед, которым не продолжается ни одно слово')],
    ['done', T('word found', 'слово найдено')],
  ],
  frames,
  render,
  answer: (fs) => `[${(fs.at(-1)?.view.found ?? []).join(', ')}]`,
  check(fs) {
    const got = [...(fs.at(-1)?.view.found ?? [])].sort().join();
    const want = WORDS.filter(onBoard).sort().join();
    return got === want ? { ok: true } : { ok: false, msg: `found ${got}, brute force ${want}` };
  },
};

export default alt;
