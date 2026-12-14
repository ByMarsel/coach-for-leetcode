// 211. Design Add and Search Words Data Structure, on our own calls: addWord("pot"), addWord("pin"), search("p.t").
// addWord is the card's insert. At the dot, match tries every child of "p" in turn: "i" leads to a dead end one
// letter later, so the call returns false and match backs up to try "o", which spells "pot".
import { T, array, callStack, pointer, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { cap1, childrenOf, drawTrie, layoutTrie, nameEn, nameRu, nodeVar, ofRu, prefixes, q, qr, underRu } from './trie-drawing.ts';

const WORDS = ['pot', 'pin'];
const PATTERN = 'p.t';
const NODES = prefixes(WORDS);
const POS = layoutTrie(NODES, 215, 315);
// The letters' row: low enough for the search's indices to clear the title.
const LY = 40;

type View = {
  nodes: string[];
  ends: string[];
  // addWord: the path so far, the current node and a node just added.
  path: string[];
  cur: string | null;
  added: string | null;
  // search: the calls of match on the stack by their nodes, and the nodes whose call returned.
  stack: string[];
  failed: string[];
  matched: string[];
  going: string | null;
  searching: boolean;
  title: string;
  letters: string;
  // The letter addWord is at, or i of the running match.
  at: number | null;
  log: string[];
  answer: boolean | null;
};

const callArgs = (p: string): string => `${p ? q(p.slice(-1)) : 'root'}, ${p.length}`;
const callEn = (p: string): string => `match(${callArgs(p)})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: string[] = [''];
  const ends: string[] = [];
  const log: string[] = [];
  const calls = callStack();
  const stack: string[] = [];
  const failed: string[] = [];
  const matched: string[] = [];
  let going: string | null = null;
  let searching = false;
  let answer: boolean | null = null;
  let word: string | null = null;
  let node: string | null = null;
  let i: number | null = null;
  let ch: string | null = null;
  let at: number | null = null;
  let title = '';
  const vars = (): [string, string][] => [
    ['word', word === null ? show(null) : q(word)],
    ['node', node === null ? show(null) : nodeVar(node)],
    ['i', show(i)],
    ['ch', ch === null ? show(null) : q(ch)],
  ];
  const push = (line: number, en: string, ru: string, added: string | null = null): void => {
    const path: string[] = [];
    if (!searching && node !== null) for (let k = 0; k < node.length; k++) path.push(node.slice(0, k));
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nodes: [...nodes],
        ends: [...ends],
        path,
        cur: searching ? null : node,
        added,
        stack: [...stack],
        failed: [...failed],
        matched: [...matched],
        going,
        searching,
        title,
        letters: word ?? '',
        at,
        log: [...log],
        answer,
      },
      calls: calls.snapshot(),
    });
  };

  for (const w of WORDS) {
    calls.enter('addWord', q(w));
    word = w;
    title = `addWord(${q(w)})`;
    let here = '';
    node = here;
    ch = null;
    at = null;
    push(2, `addWord(${q(w)}): start at the root`, `addWord(${qr(w)}): начинаем с корня`);
    for (let k = 0; k < w.length; k++) {
      ch = w[k] ?? '';
      at = k;
      push(3, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(4, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`);
        nodes.push(child);
        push(5, `Add a new node ${q(ch)} under ${nameEn(here)}`, `Добавляем новый узел ${qr(ch)} ${underRu(here)}`, child);
      } else push(4, `${cap1(nameEn(here))} already has ${q(ch)}: the prefix ${q(child)} is shared`, `${ofRu(here)} уже есть ${qr(ch)}: префикс ${qr(child)} общий`);
      here = child;
      node = here;
      push(6, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
    }
    at = w.length;
    ends.push(here);
    push(7, `Mark ${q(ch ?? '')} as an end: ${q(w)} is a whole word`, `Отмечаем ${qr(ch ?? '')} как конец: ${qr(w)} — целое слово`);
    calls.leave();
  }

  const match = (p: string): boolean => {
    const record = calls.enter('match', callArgs(p));
    stack.push(p);
    going = null;
    node = p;
    i = p.length;
    at = i;
    ch = null;
    // Colours the node by its answer, shows the return line, then leaves the call.
    const ret = (ok: boolean, line: number, en: string, ru: string): boolean => {
      (ok ? matched : failed).push(p);
      record.ret = String(ok);
      push(line, en, ru);
      stack.pop();
      calls.leave();
      return ok;
    };
    // Back in this call after a call below it returned.
    const back = (): void => {
      going = null;
      node = p;
      i = p.length;
      at = i;
      ch = PATTERN[i] ?? null;
    };
    if (i === PATTERN.length) {
      push(11, `i = ${i}: every letter of ${q(PATTERN)} is matched`, `i = ${i}: все буквы ${qr(PATTERN)} совпали`);
      const end = ends.includes(p);
      return ret(
        end,
        12,
        end ? `${cap1(nameEn(p))} ends the word ${q(p)}: return true` : `${cap1(nameEn(p))} is not an end of a word: return false`,
        end ? `${cap1(nameRu(p))} — конец слова ${qr(p)}: возвращаем true` : `${cap1(nameRu(p))} — не конец слова: возвращаем false`,
      );
    }
    push(11, `i = ${i}: letters are left to match`, `i = ${i}: ещё есть буквы для сравнения`);
    ch = PATTERN[i] ?? '';
    push(13, `ch = word[${i}] = ${q(ch)}`, `ch = word[${i}] = ${qr(ch)}`);
    if (ch === '.') {
      const kids = childrenOf(nodes, p);
      push(
        14,
        `"." matches any letter: try every child of ${nameEn(p)}, ${kids.map((c) => q(c.slice(-1))).join(' and ')}`,
        `«.» подходит к любой букве: пробуем всех потомков ${p ? qr(p.slice(-1)) : 'корня'} — ${kids.map((c) => qr(c.slice(-1))).join(' и ')}`,
      );
      for (const c of kids) {
        going = c;
        push(15, `Try the child ${q(c.slice(-1))}`, `Пробуем потомка ${qr(c.slice(-1))}`);
        push(16, `Call ${callEn(c)}`, `Вызываем ${callEn(c)}`);
        const ok = match(c);
        back();
        calls.back(String(ok));
        if (ok) {
          push(16, `Back in ${callEn(p)}: the branch ${q(c.slice(-1))} gave true`, `Снова в ${callEn(p)}: ветка ${qr(c.slice(-1))} дала true`);
          return ret(true, 17, 'One matching child is enough: return true', 'Хватает одного подходящего потомка: возвращаем true');
        }
        push(
          16,
          `Back in ${callEn(p)}: the branch ${q(c.slice(-1))} is a dead end, so the dot tries the next child`,
          `Снова в ${callEn(p)}: ветка ${qr(c.slice(-1))} — тупик, поэтому точка пробует следующего потомка`,
        );
      }
      push(15, `${cap1(nameEn(p))} has no children left to try`, `${ofRu(p)} больше нет потомков для проверки`);
      return ret(false, 18, 'No branch matched: return false', 'Ни одна ветка не подошла: возвращаем false');
    }
    push(14, `${q(ch)} is a plain letter: only one child can match`, `${qr(ch)} — обычная буква: подойти может только один потомок`);
    const c = p + ch;
    if (!nodes.includes(c)) {
      push(19, `${cap1(nameEn(p))} has no child ${q(ch)}`, `${ofRu(p)} нет потомка ${qr(ch)}`);
      return ret(false, 20, 'Dead end: return false', 'Тупик: возвращаем false');
    }
    push(19, `${cap1(nameEn(p))} has the child ${q(ch)}`, `${ofRu(p)} есть потомок ${qr(ch)}`);
    going = c;
    push(21, `Go down: call ${callEn(c)}`, `Спускаемся: вызываем ${callEn(c)}`);
    const ok = match(c);
    back();
    calls.back(String(ok));
    return ret(ok, 21, `Back in ${callEn(p)}: pass on what ${q(ch)} returned, ${ok}`, `Снова в ${callEn(p)}: передаём выше то, что вернул ${qr(ch)}, ${ok}`);
  };

  const search = calls.enter('search', q(PATTERN));
  searching = true;
  word = PATTERN;
  title = `search(${q(PATTERN)})`;
  node = null;
  ch = null;
  at = null;
  push(9, `search(${q(PATTERN)}): match the pattern from the root, starting at i = 0`, `search(${qr(PATTERN)}): сверяем шаблон, начиная с корня и i = 0`);
  const ok = match('');
  calls.back(String(ok));
  search.ret = String(ok);
  answer = ok;
  log.push(`${title} → ${ok}`);
  node = null;
  i = null;
  ch = null;
  at = null;
  push(9, `match returned ${ok}: search returns ${ok}`, `match вернул ${ok}: search возвращает ${ok}`);
  calls.leave();
  return f;
}

const brute = (): boolean => WORDS.some((w) => w.length === PATTERN.length && [...PATTERN].every((c, k) => c === '.' || c === w[k]));

const walkthrough: Walkthrough<View> = {
  slug: 'design-add-and-search-words-data-structure',
  pattern: 'trie',
  titleRu: 'Структура данных для добавления и поиска слов',
  hook: T('Store words in a trie; a dot in the search tries every child: O(L), up to O(26^d · L).', 'Слова хранятся в префиксном дереве; точка перебирает всех детей, O(L), до O(26^d · L).'),
  retold: T(
    `Build a class with two methods: addWord(word) stores a word, and search(word) says whether some stored word fits it, where a "." in the search stands for any one letter. Our calls: addWord("pot"), addWord("pin"), search("p.t") — the search returns true, because "pot" fits.`,
    `Нужно написать класс с двумя методами: addWord(word) запоминает слово, а search(word) отвечает, подходит ли под него какое-нибудь запомненное слово, причём «.» в поиске означает любую одну букву. Наши вызовы: addWord("pot"), addWord("pin"), search("p.t") — поиск вернёт true, потому что подходит «pot».`,
  ),
  example: T(
    `addWord("pot"), addWord("pin"), search("p.t"). Children are tried in letter order, so the dot under "p" tries "i" before "o".`,
    `addWord("pot"), addWord("pin"), search("p.t"). Потомков пробуем по алфавиту, поэтому точка под «p» пробует «i» раньше «o».`,
  ),
  why: {
    en: [
      'A plain letter has at most one child to go to, so the walk stays on one path, as in a normal trie search.',
      'A dot can be any letter, so every child is a possible path. match tries them one by one and only gives up on the dot when all of them returned false, so no stored word that fits is missed.',
      'At the end of the pattern the node must carry the end mark: reaching it only proves that some stored word starts this way.',
    ],
    ru: [
      'У обычной буквы не больше одного потомка, куда можно пойти, поэтому поиск идёт по одному пути, как в обычном дереве.',
      'Точка может быть любой буквой, поэтому путём может оказаться любой потомок. match пробует их по одному и сдаётся на точке, только когда все вернули false, поэтому подходящее слово не потеряется.',
      'Когда шаблон кончился, на узле должна стоять отметка конца: дойти до узла — значит только, что какое-то слово так начинается.',
    ],
  },
  complexity: T(
    'addWord: time O(L) for a word of L letters, memory O(L) at most for its new nodes. search: time O(L) without dots; each dot can branch to up to 26 children, so a pattern with d dots costs up to O(26^d · L). Memory O(L) for the call stack.',
    'addWord: время O(L) для слова из L букв, память — не больше O(L) на новые узлы. search: время O(L) без точек; каждая точка может разойтись на 26 потомков, поэтому шаблон с d точками стоит до O(26^d · L). Память O(L) на стек вызовов.',
  ),
  code: [
    'root = new node  // WordDictionary() makes one empty trie',
    'function addWord(word):',
    '    node = root',
    '    for each ch in word:',
    '        if ch not in node.children:',
    '            node.children[ch] = new node',
    '        node = node.children[ch]',
    '    node.end = true',
    'function search(word):',
    '    return match(root, word, 0)',
    'function match(node, word, i):',
    '    if i == len(word):',
    '        return node.end',
    '    ch = word[i]',
    "    if ch is '.':",
    '        for each child in node.children:',
    '            if match(child, word, i + 1):',
    '                return true',
    '        return false',
    '    if ch not in node.children:',
    '        return false',
    '    return match(node.children[ch], word, i + 1)',
  ],
  legend: [
    ['new', T('in the trie; a double ring ends a word', 'в дереве; двойное кольцо — конец слова')],
    ['alt', T('just added', 'только что добавлен')],
    ['fr', T('addWord: the path so far; search: waiting on the call stack', 'addWord: пройденный путь; search: ждёт в стеке вызовов')],
    ['cur', T('current node or call', 'текущий узел или вызов')],
    ['out', T('dead branch: returned false', 'тупик: вернул false')],
    ['done', T('returned true', 'вернул true')],
  ],
  // search with a queue of trie nodes, without recursion (MAR-290): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/design-add-and-search-words-data-structure.ts') },
  frames,
  render(view, lang) {
    const top = view.stack.at(-1);
    const stateOf = (p: string): CellState => {
      if (view.searching)
        return view.matched.includes(p) ? 'done' : view.failed.includes(p) ? 'out' : p === top ? 'cur' : view.stack.includes(p) ? 'fr' : 'new';
      if (p === view.added) return 'alt';
      if (p === view.cur) return 'cur';
      return view.path.includes(p) ? 'fr' : 'new';
    };
    const kindOf = (p: string): EdgeKind => {
      if (view.searching)
        return p === view.going ? 'cur' : view.failed.includes(p) ? 'out' : view.stack.includes(p) || view.matched.includes(p) ? 'tree' : 'new';
      return p === view.added ? 'alt' : view.path.includes(p) || p === view.cur ? 'tree' : 'new';
    };
    let s = drawTrie({ nodes: view.nodes, pos: POS, ends: view.ends, state: stateOf, edgeKind: kindOf });
    s += text(8, 12, view.title, 'th', 'start');
    if (view.letters) {
      const name = view.searching ? 'i' : 'ch';
      const a = array({
        values: [...view.letters],
        states: [...view.letters].map((_, k): CellState => (view.at === null ? 'new' : k < view.at ? 'fr' : k === view.at ? 'cur' : 'new')),
        y: LY,
        w: 28,
        h: 30,
        index: view.searching,
        x0: 8,
        ptrs: [[view.at, name]],
      });
      s += a.svg;
      // i one past the last letter: the whole pattern is matched.
      if (view.searching && view.at === view.letters.length) s += pointer(a.X(view.at) + a.w / 2, LY + 30 + 6, 'i');
    }
    view.log.forEach((line, k) => (s += text(8, 112 + k * 16, line, 'ts', 'start')));
    if (view.searching)
      s += row(
        lang === 'ru' ? 'стек вызовов' : 'call stack',
        view.stack.map((p, k): [string, CellState] => [p || 'root', k === view.stack.length - 1 ? 'cur' : 'fr']),
        178,
        { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 132, w: 44 },
      );
    return svg(214, s, `addWord("pot"), addWord("pin"), search("p.t")`);
  },
  check(fs) {
    const got = fs.at(-1)?.view.answer;
    return got === brute() ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${brute()}` };
  },
};

export default walkthrough;
