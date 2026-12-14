import { T, svg, node, edge, array, text, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';
import wildcard from './trie-wildcard.ts';

const WORDS = ['sun', 'sum', 'so'];
// [query, isPrefix]: the same path asked as a word and as a prefix, then a letter that is not there.
const QUERIES: [string, boolean][] = [['su', false], ['su', true], ['b', true]];

// A node is named by the letters on the way to it; the root is ''.
const R = 14;
const POS: Record<string, [number, number]> = {
  '': [250, 20],
  b: [190, 64],
  s: [250, 64],
  so: [205, 108],
  su: [295, 108],
  sum: [265, 152],
  sun: [325, 152],
};

type View = {
  nodes: string[];
  ends: string[];
  path: string[];
  cur: string | null;
  added: string | null;
  ghost: string | null;
  found: boolean;
  title: string;
  letters: string;
  i: number | null;
  log: string[];
  answers: [string, boolean, boolean][];
};

const q = (s: string): string => `"${s}"`;
const qr = (s: string): string => `«${s}»`;
const nodeVar = (p: string): string => ['root', ...p].join('→');
// "the root" or the node's letter; every letter in this trie sits on one node only.
const nameEn = (p: string): string => (p ? q(p.slice(-1)) : 'the root');
const nameRu = (p: string): string => (p ? qr(p.slice(-1)) : 'корень');
const ofRu = (p: string): string => (p ? `У ${qr(p.slice(-1))}` : 'У корня');
const cap1 = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: string[] = [''];
  const ends: string[] = [];
  const log: string[] = [];
  const answers: [string, boolean, boolean][] = [];
  let word: string | null = null;
  let ch: string | null = null;
  let at: string | null = null;
  let isPrefix: boolean | null = null;
  let i: number | null = null;
  let title = '';
  const vars = (): [string, string][] => [
    ['word', word === null ? show(null) : q(word)],
    ['ch', ch === null ? show(null) : q(ch)],
    ['node', at === null ? show(null) : nodeVar(at)],
    ['isPrefix', show(isPrefix)],
  ];
  const push = (line: number, en: string, ru: string, { added = null, ghost = null, found = false }: { added?: string | null; ghost?: string | null; found?: boolean } = {}): void => {
    const path: string[] = [];
    if (at !== null) for (let k = 0; k < at.length; k++) path.push(at.slice(0, k));
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { nodes: [...nodes], ends: [...ends], path, cur: at, added, ghost, found, title, letters: word ?? '', i, log: [...log], answers: [...answers] },
    });
  };

  for (const w of WORDS) {
    word = w;
    isPrefix = null;
    ch = null;
    i = null;
    title = `insert(${q(w)})`;
    let here = '';
    at = here;
    push(1, `Insert ${q(w)}: start at the root`, `Вставляем ${qr(w)}: начинаем с корня`);
    for (i = 0; i < w.length; i++) {
      ch = w[i] ?? '';
      push(2, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(3, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`);
        nodes.push(child);
        push(4, `Add a new node ${q(ch)} under ${nameEn(here)}`, `Добавляем новый узел ${qr(ch)} под ${here ? qr(here.slice(-1)) : 'корнем'}`, { added: child });
      } else push(3, `${cap1(nameEn(here))} already has ${q(ch)}: the prefix ${q(child)} is shared`, `${ofRu(here)} уже есть ${qr(ch)}: префикс ${qr(child)} общий`);
      here = child;
      at = here;
      push(5, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
    }
    // Past the last letter: the whole word is walked.
    i = w.length;
    ends.push(here);
    push(6, `Mark ${q(ch ?? '')} as an end: ${q(w)} is a whole word`, `Отмечаем ${qr(ch ?? '')} как конец: ${qr(w)} — целое слово`);
  }

  for (const [w, pre] of QUERIES) {
    word = w;
    isPrefix = pre;
    ch = null;
    i = null;
    at = null;
    title = `search(${q(w)}, ${pre})`;
    push(
      7,
      pre ? `Does any word start with ${q(w)}? isPrefix = true` : `Is ${q(w)} a whole word? isPrefix = false`,
      pre ? `Начинается ли какое-нибудь слово с ${qr(w)}? isPrefix = true` : `Есть ли целое слово ${qr(w)}? isPrefix = false`,
    );
    let here = '';
    at = here;
    push(8, 'Start at the root', 'Начинаем с корня');
    let answer: boolean | null = null;
    for (i = 0; i < w.length; i++) {
      ch = w[i] ?? '';
      push(9, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(10, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`, { ghost: child });
        answer = false;
        answers.push([w, pre, answer]);
        log.push(`search(${q(w)}, ${pre}) → false`);
        push(11, `No word goes this way: return false`, `Сюда не ведёт ни одно слово: возвращаем false`, { ghost: child });
        break;
      }
      push(10, `${cap1(nameEn(here))} has a child ${q(ch)}`, `${ofRu(here)} есть потомок ${qr(ch)}`);
      here = child;
      at = here;
      push(12, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
    }
    if (answer !== null) continue;
    i = w.length;
    answer = pre || ends.includes(here);
    answers.push([w, pre, answer]);
    log.push(`search(${q(w)}, ${pre}) → ${answer}`);
    if (pre) push(13, `isPrefix is true: the path is enough, return true`, `isPrefix = true: хватает самого пути, возвращаем true`, { found: true });
    else if (answer) push(13, `${cap1(nameEn(here))} ends a word: return true`, `${cap1(nameRu(here))} — конец слова: возвращаем true`, { found: true });
    else
      push(
        13,
        `The path exists, but ${nameEn(here)} is not an end: no word ${q(w)}, return false`,
        `Путь есть, но ${nameRu(here)} — не конец слова: слова ${qr(w)} нет, возвращаем false`,
      );
  }
  return f;
}

const pattern: Pattern<View> = {
  id: 'trie',
  group: 'graphs',
  order: 4,
  name: T('Trie (prefix tree)', 'Префиксное дерево (trie)'),
  short: T('Autocomplete and prefix search', 'Автодополнение и поиск по началу слова'),
  label: T('Insert and search', 'Вставка и поиск'),
  variants: [wildcard],
  example: T(
    `a dictionary for autocomplete. Insert ${WORDS.map(q).join(', ')}, then answer: is "su" a word? Does some word start with "su"? With "b"? Answer: no, yes, no.`,
    `словарь для автодополнения. Вставить ${WORDS.map(qr).join(', ')} и ответить: есть ли слово «su»? Начинается ли какое-нибудь слово с «su»? А с «b»? Ответ: нет, да, нет.`,
  ),
  recognise: T(
    'many words and questions about their starts: does a word or prefix exist, autocomplete, a word with wildcard letters, or many words to find in one grid.',
    'много слов и вопросы про их начала: есть ли слово или префикс, автодополнение, слово с буквами-джокерами или поиск многих слов в одной сетке.',
  ),
  idea: T(
    'Store words as a tree of letters: words with the same start share a path. Finding a word or a prefix takes as many steps as it has letters, however many words are stored.',
    'Храним слова деревом из букв: слова с общим началом идут по общему пути. Поиск слова или начала слова занимает столько шагов, сколько в нём букв, сколько бы слов ни было в словаре.',
  ),
  how: {
    en: [
      'Make a node type: children by letter (a map or an array of 26) and an end flag.',
      'Insert: walk from the root, add a missing child for each letter, mark the last node as an end.',
      'Search: walk the same way and stop at a missing letter. A word needs the end mark, a prefix does not.',
      'For many words in a grid, walk the trie and the grid together, so every prefix that leads nowhere stops the search early.',
    ],
    ru: [
      'Заведи узел: потомки по буквам (словарь или массив из 26) и флаг конца слова.',
      'Вставка: иди от корня, добавляй недостающего потомка для каждой буквы, последний узел отметь как конец.',
      'Поиск: иди так же и останавливайся на отсутствующей букве. Слову нужна отметка конца, префиксу — нет.',
      'Если в сетке нужно найти много слов, иди по дереву и по сетке вместе: любой префикс, который никуда не ведёт, сразу обрывает поиск.',
    ],
  },
  code: [
    'function insert(word):',
    '    node = root',
    '    for each ch in word:',
    '        if ch not in node.children:',
    '            node.children[ch] = new node',
    '        node = node.children[ch]',
    '    node.end = true',
    'function search(word, isPrefix):',
    '    node = root',
    '    for each ch in word:',
    '        if ch not in node.children:',
    '            return false',
    '        node = node.children[ch]',
    '    return isPrefix or node.end',
  ],
  legend: [
    ['new', T('in the trie; a double ring ends a word', 'в дереве; двойное кольцо — конец слова')],
    ['alt', T('just added', 'только что добавлен')],
    ['fr', T('the path so far', 'пройденный путь')],
    ['cur', T('current node', 'текущий узел')],
    ['done', T('found', 'найдено')],
    ['out', T('missing letter', 'нет такой буквы')],
  ],
  frames,
  render(view) {
    let s = '';
    const kindOf = (p: string): EdgeKind => (p === view.added ? 'alt' : view.path.includes(p) || p === view.cur ? 'tree' : 'new');
    const stateOf = (p: string): CellState => {
      if (p === view.added) return 'alt';
      if (view.found && (view.path.includes(p) || p === view.cur)) return 'done';
      if (p === view.cur) return 'cur';
      return view.path.includes(p) ? 'fr' : 'new';
    };
    const pos = (p: string): [number, number] => POS[p] ?? [0, 0];
    for (const p of view.nodes) if (p) s += edge(...pos(p.slice(0, -1)), ...pos(p), kindOf(p), { r1: R, r2: R });
    if (view.ghost) s += edge(...pos(view.ghost.slice(0, -1)), ...pos(view.ghost), 'out', { r1: R, r2: R });
    for (const p of view.nodes) {
      const [x, y] = pos(p);
      const st = stateOf(p);
      // An end of a word: a second ring around the node, in the node's own state.
      if (view.ends.includes(p)) s += `<g class="st-${st}"><circle cx="${x}" cy="${y}" r="${R + 4}"/></g>`;
      s += node(x, y, R, st, p.slice(-1));
    }
    if (view.ghost) s += node(...pos(view.ghost), R, 'out', view.ghost.slice(-1));
    const [rx, ry] = pos('');
    s += text(rx - R - 6, ry, 'root', 'ts', 'end');

    s += text(8, 12, view.title, 'th', 'start');
    if (view.letters) {
      const a = array({ values: [...view.letters], states: [...view.letters].map((_, k): CellState => (view.i === null ? 'new' : k < view.i ? 'fr' : k === view.i ? 'cur' : 'new')), y: 28, w: 28, h: 30, index: false, x0: 8, ptrs: [[view.i, 'ch']] });
      s += a.svg;
    }
    view.log.forEach((line, k) => {
      s += text(8, 102 + k * 16, line, 'ts', 'start');
    });
    return svg(196, s);
  },
  uses: [
    {
      name: T('Routing', 'Маршрутизация'),
      text: T(
        'The Linux kernel decides where to send a packet using a trie of IP addresses (fib_trie): it walks down the bits of the address and finds the longest matching prefix.',
        'Ядро Linux решает, куда отправить пакет, по префиксному дереву IP-адресов (fib_trie): идёт по битам адреса и находит самый длинный подходящий префикс.',
      ),
    },
    {
      name: T('Web frameworks', 'Веб-фреймворки'),
      text: T(
        'The Go routers httprouter and Gin keep page paths such as /users/:id in a prefix tree, so the right handler is found in as many steps as the path is long, however many routes there are.',
        'Роутеры httprouter и Gin на Go хранят адреса страниц вроде /users/:id в префиксном дереве, поэтому нужный обработчик находится за длину адреса, сколько бы маршрутов ни было.',
      ),
    },
    {
      name: T('Redis', 'Redis'),
      text: T(
        'Redis stores its Streams in a compressed prefix tree called rax.',
        'Redis хранит потоки (Streams) в сжатом префиксном дереве rax.',
      ),
    },
  ],
  thumb() {
    const e = (x1: number, y1: number, x2: number, y2: number, kind: EdgeKind): string => edge(x1, y1, x2, y2, kind, { r1: 4, r2: 4 });
    return `<svg viewBox="0 0 48 32">${e(24, 5, 12, 16, 'tree')}${e(24, 5, 36, 16, 'new')}${e(12, 16, 6, 27, 'new')}${e(12, 16, 18, 27, 'tree')}${node(24, 5, 4, 'fr', '')}${node(12, 16, 4, 'fr', '')}${node(36, 16, 4, 'new', '')}${node(6, 27, 4, 'new', '')}${node(18, 27, 4, 'cur', '')}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const ends = [...last.view.ends].sort().join();
    if (ends !== [...WORDS].sort().join()) return { ok: false, msg: `ends ${ends}, words ${WORDS.join()}` };
    const want = QUERIES.map(([w, pre]) => (pre ? WORDS.some((x) => x.startsWith(w)) : WORDS.includes(w)));
    const got = last.view.answers.map(([, , a]) => a);
    return got.join() === want.join() ? { ok: true } : { ok: false, msg: `answers ${got.join()}, brute force ${want.join()}` };
  },
};

export default pattern;
