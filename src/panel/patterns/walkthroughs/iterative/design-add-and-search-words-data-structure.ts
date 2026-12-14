// 211. Design Add and Search Words Data Structure without recursion (MAR-290), on the same calls as the recursive
// walkthrough: addWord("pot"), addWord("pin"), search("p.t"). addWord is a loop already and stays as it was. search
// keeps a queue of (node, i) pairs, a node and how many letters of the pattern led to it: the dot under "p" puts both
// "i" and "o" in the queue, "i" has no child "t" and adds nothing, and "o" leads to "pot", which ends a word.
import { T, array, pointer, row, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { cap1, childrenOf, drawTrie, layoutTrie, nameEn, nameRu, nodeVar, ofRu, prefixes, q, qr, underRu } from '../trie-drawing.ts';

const WORDS = ['pot', 'pin'];
const PATTERN = 'p.t';
const NODES = prefixes(WORDS);
const POS = layoutTrie(NODES, 215, 315);
const LY = 40;

type Entry = [string, number];
type View = {
  nodes: string[];
  ends: string[];
  // addWord: the path so far, the current node and a node just added.
  path: string[];
  cur: string | null;
  added: string | null;
  // search: the queue, front first; the node taken from it; the nodes taken before it, the ones that led nowhere and
  // the one that matched; a node just put into the queue.
  queue: Entry[];
  taken: string | null;
  seen: string[];
  failed: string[];
  matched: string[];
  going: string | null;
  searching: boolean;
  title: string;
  letters: string;
  at: number | null;
  log: string[];
  answer: boolean | null;
};

const entry = ([p, i]: Entry): string => `(${p ? q(p.slice(-1)) : 'root'}, ${i})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: string[] = [''];
  const ends: string[] = [];
  const log: string[] = [];
  const queue: Entry[] = [];
  const seen: string[] = [];
  const failed: string[] = [];
  const matched: string[] = [];
  let taken: string | null = null;
  let going: string | null = null;
  let searching = false;
  let answer: boolean | null = null;
  let word: string | null = null;
  let node: string | null = null;
  let i: number | null = null;
  let ch: string | null = null;
  let at: number | null = null;
  let title = '';
  let started = false;
  const push = (line: number, en: string, ru: string, added: string | null = null): void => {
    const path: string[] = [];
    if (!searching && node !== null) for (let k = 0; k < node.length; k++) path.push(node.slice(0, k));
    f.push({
      line,
      vars: [
        ['word', word === null ? show(null) : q(word)],
        ['node', node === null ? show(null) : nodeVar(node)],
        ['i', show(i)],
        ['ch', ch === null ? show(null) : q(ch)],
        ['queue', started ? `[${queue.map(entry).join(', ')}]` : show(null)],
      ],
      cap: T(en, ru),
      view: {
        nodes: [...nodes],
        ends: [...ends],
        path,
        cur: searching ? null : node,
        added,
        queue: queue.map(([p, k]): Entry => [p, k]),
        taken,
        seen: [...seen],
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
    });
  };

  for (const w of WORDS) {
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
  }

  searching = true;
  word = PATTERN;
  title = `search(${q(PATTERN)})`;
  node = null;
  ch = null;
  at = null;
  started = true;
  queue.push(['', 0]);
  push(
    9,
    `search(${q(PATTERN)}): the queue starts with the root and i = 0, no letter matched yet`,
    `search(${qr(PATTERN)}): в очереди корень и i = 0, ни одна буква ещё не сверена`,
  );
  let ok = false;
  while (queue.length) {
    const [p, k] = queue.shift() ?? ['', 0];
    if (taken !== null && !failed.includes(taken)) seen.push(taken);
    taken = p;
    going = null;
    node = p;
    i = k;
    at = k;
    ch = null;
    push(
      11,
      `Take ${entry([p, k])} from the front: ${p ? `"${p}"` : 'nothing'} so far matches ${k ? q(PATTERN.slice(0, k)) : 'the empty start'}`,
      `Берём ${entry([p, k])} из начала очереди: ${p ? `«${p}»` : 'пустой путь'} совпадает с ${k ? qr(PATTERN.slice(0, k)) : 'пустым началом'}`,
    );
    if (k === PATTERN.length) {
      push(12, `i = ${k}: every letter of ${q(PATTERN)} is matched`, `i = ${k}: все буквы ${qr(PATTERN)} совпали`);
      if (ends.includes(p)) {
        push(13, `${cap1(nameEn(p))} ends the word ${q(p)}`, `${cap1(nameRu(p))} — конец слова ${qr(p)}`);
        matched.push(p);
        taken = null;
        answer = true;
        ok = true;
        log.push(`${title} → true`);
        push(14, `Return true: ${q(p)} fits ${q(PATTERN)}`, `Возвращаем true: ${qr(p)} подходит под ${qr(PATTERN)}`);
        break;
      }
      failed.push(p);
      push(13, `${cap1(nameEn(p))} is not an end of a word: nothing to return, go on`, `${cap1(nameRu(p))} — не конец слова: возвращать нечего, идём дальше`);
      continue;
    }
    push(12, `i = ${k}: letters are left to match`, `i = ${k}: ещё есть буквы для сравнения`);
    ch = PATTERN[k] ?? '';
    push(16, `ch = word[${k}] = ${q(ch)}`, `ch = word[${k}] = ${qr(ch)}`);
    const kids = childrenOf(nodes, p);
    push(
      17,
      ch === '.'
        ? `"." matches any letter: every child of ${nameEn(p)} fits, ${kids.map((c) => q(c.slice(-1))).join(' and ')}`
        : `Look at the children of ${nameEn(p)}: ${kids.map((c) => q(c.slice(-1))).join(', ')}`,
      ch === '.'
        ? `«.» подходит к любой букве: годится каждый потомок ${p ? qr(p.slice(-1)) : 'корня'} — ${kids.map((c) => qr(c.slice(-1))).join(' и ')}`
        : `Смотрим потомков ${p ? qr(p.slice(-1)) : 'корня'}: ${kids.map((c) => qr(c.slice(-1))).join(', ')}`,
    );
    let added = 0;
    for (const c of kids) {
      const letter = c.slice(-1);
      const fits = ch === '.' || ch === letter;
      going = null;
      push(
        18,
        fits ? (ch === '.' ? `${q(letter)}: the dot takes any letter` : `${q(letter)} is ${q(ch)}`) : `${q(letter)} is not ${q(ch)}: skip it`,
        fits ? (ch === '.' ? `${qr(letter)}: точка берёт любую букву` : `${qr(letter)} — это ${qr(ch)}`) : `${qr(letter)} — не ${qr(ch)}: пропускаем`,
      );
      if (!fits) continue;
      queue.push([c, k + 1]);
      going = c;
      added++;
      push(19, `Add ${entry([c, k + 1])} to the back of the queue`, `Добавляем ${entry([c, k + 1])} в конец очереди`);
    }
    going = null;
    if (!added) {
      failed.push(p);
      taken = null;
      push(
        17,
        `No child of ${nameEn(p)} is ${q(ch)}: this branch adds nothing, a dead end`,
        `Ни один потомок ${p ? qr(p.slice(-1)) : 'корня'} не ${qr(ch)}: ветка ничего не добавила, тупик`,
      );
    }
  }
  if (!ok) {
    answer = false;
    log.push(`${title} → false`);
    push(20, 'The queue is empty: no stored word fits, return false', 'Очередь пуста: ни одно слово не подходит, возвращаем false');
  }
  return f;
}

const brute = (): boolean => WORDS.some((w) => w.length === PATTERN.length && [...PATTERN].every((c, k) => c === '.' || c === w[k]));

function render(view: View, lang: ContentLang): string {
  const inQueue = (p: string): boolean => view.queue.some(([x]) => x === p);
  const stateOf = (p: string): CellState => {
    if (view.searching)
      return view.matched.includes(p)
        ? 'done'
        : view.failed.includes(p)
          ? 'out'
          : p === view.taken
            ? 'cur'
            : inQueue(p)
              ? 'fr'
              : 'new';
    if (p === view.added) return 'alt';
    if (p === view.cur) return 'cur';
    return view.path.includes(p) ? 'fr' : 'new';
  };
  const kindOf = (p: string): EdgeKind => {
    if (view.searching)
      return p === view.going
        ? 'cur'
        : view.failed.includes(p)
          ? 'out'
          : inQueue(p) || view.seen.includes(p) || view.matched.includes(p) || p === view.taken
            ? 'tree'
            : 'new';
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
    if (view.searching && view.at === view.letters.length) s += pointer(a.X(view.at) + a.w / 2, LY + 30 + 6, 'i');
  }
  view.log.forEach((line, k) => (s += text(8, 112 + k * 16, line, 'ts', 'start')));
  if (view.searching)
    s += row(
      lang === 'ru' ? 'очередь' : 'queue',
      view.queue.map(([p, k], n): [string, CellState] => [`${p || 'root'} ${k}`, n === view.queue.length - 1 && p === view.going ? 'alt' : 'fr']),
      178,
      { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 132, w: 50 },
    );
  return svg(214, s, `addWord("pot"), addWord("pin"), search("p.t") with a queue`);
}

const alt: AltRun<View> = {
  example: T(
    `the same calls: addWord("pot"), addWord("pin"), search("p.t"). The dot under "p" puts both of its children into the queue at once.`,
    `те же вызовы: addWord("pot"), addWord("pin"), search("p.t"). Точка под «p» кладёт в очередь сразу обоих его потомков.`,
  ),
  why: {
    en: [
      'Each pair in the queue is a node and i, the number of letters of the pattern on the way to it, so a pair is a partial match that still has letters to check, as a waiting call of match was.',
      'A plain letter adds at most one child, and a dot adds every child, so every path that fits the pattern so far is in the queue, and one that does not fit is never added.',
      'Only a pair with i at the end of the pattern whose node ends a word gives true; when the queue runs out, no stored word fits.',
    ],
    ru: [
      'Каждая пара в очереди — узел и i, сколько букв шаблона пройдено до него, то есть частичное совпадение, у которого ещё есть буквы для проверки, как ждущий вызов match.',
      'Обычная буква добавляет не больше одного потомка, а точка — всех, поэтому в очереди каждый путь, который пока подходит под шаблон, а неподходящий туда не попадает.',
      'true даёт только пара с i в конце шаблона, узел которой — конец слова; если очередь опустела, ни одно слово не подходит.',
    ],
  },
  complexity: T(
    'addWord: time O(L), as before. search: time O(L) without dots, and up to O(26^d · L) with d dots, as with recursion: the queue holds the same partial matches the calls did. Memory O(26^d) for the queue at its longest, instead of O(L) for the call stack.',
    'addWord: время O(L), как и раньше. search: время O(L) без точек и до O(26^d · L) с d точками, как и с рекурсией: в очереди те же частичные совпадения, что были в вызовах. Память O(26^d) на очередь в самом длинном месте вместо O(L) на стек вызовов.',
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
    '    queue = [(root, 0)]  // i: letters matched so far',
    '    while queue is not empty:',
    '        (node, i) = take from the front of queue',
    '        if i == len(word):',
    '            if node.end:',
    '                return true',
    '        else:',
    '            ch = word[i]',
    '            for each letter, child in node.children:',
    "                if ch is '.' or ch == letter:",
    '                    add (child, i + 1) to queue',
    '    return false',
  ],
  legend: [
    ['new', T('in the trie; a double ring ends a word', 'в дереве; двойное кольцо — конец слова')],
    ['alt', T('just added', 'только что добавлен')],
    ['fr', T('addWord: the path so far; search: waiting in the queue', 'addWord: пройденный путь; search: ждёт в очереди')],
    ['cur', T('current node', 'текущий узел')],
    ['out', T('dead branch: no child for the next letter', 'тупик: нет потомка для следующей буквы')],
    ['done', T('the whole pattern matched at the end of a word', 'весь шаблон совпал на конце слова')],
  ],
  frames,
  render,
  answer: (fs) => String(fs.at(-1)?.view.answer),
  check(fs) {
    const got = fs.at(-1)?.view.answer;
    return got === brute() ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${brute()}` };
  },
};

export default alt;
