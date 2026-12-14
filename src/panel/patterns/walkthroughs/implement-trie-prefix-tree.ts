// 208. Implement Trie (Prefix Tree), on our own calls: insert, search and startsWith share one walk down the letters,
// find. "to" is first only a path inside "top": search says false, startsWith says true. insert("to") then adds no
// node at all, it only puts the end mark on "o", and the same search turns true.
import { T, array, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { cap1, drawGhost, drawTrie, layoutTrie, nameEn, nameRu, nodeVar, ofRu, prefixes, q, qr, underRu } from './trie-drawing.ts';

type Call = ['insert' | 'search' | 'startsWith', string];
const CALLS: Call[] = [
  ['insert', 'top'],
  ['insert', 'tea'],
  ['search', 'to'],
  ['startsWith', 'to'],
  ['insert', 'to'],
  ['search', 'to'],
  ['startsWith', 'tu'],
];
const WORDS = CALLS.filter(([fn]) => fn === 'insert').map(([, w]) => w);
// The missing letter the last call runs into, drawn where it would hang.
const GHOST = 'tu';
const POS = layoutTrie(prefixes([...WORDS, GHOST]), 205, 335);
const callText = ([fn, w]: Call): string => `${fn}(${q(w)})`;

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
  // What each search and startsWith returned, in order.
  answers: boolean[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: string[] = [];
  const ends: string[] = [];
  const log: string[] = [];
  const answers: boolean[] = [];
  let word: string | null = null;
  let prefix: string | null = null;
  let ch: string | null = null;
  // undefined: not assigned yet; null: none.
  let node: string | null | undefined;
  let i: number | null = null;
  let title = '';
  const vars = (): [string, string][] => [
    ['word', word === null ? show(null) : q(word)],
    ['prefix', prefix === null ? show(null) : q(prefix)],
    ['ch', ch === null ? show(null) : q(ch)],
    ['node', node === undefined ? show(null) : node === null ? 'none' : nodeVar(node)],
  ];
  const push = (line: number, en: string, ru: string, { added = null, ghost = null, found = false }: { added?: string | null; ghost?: string | null; found?: boolean } = {}): void => {
    const at = typeof node === 'string' ? node : null;
    const path: string[] = [];
    if (at !== null) for (let k = 0; k < at.length; k++) path.push(at.slice(0, k));
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nodes: [...nodes],
        ends: [...ends],
        path,
        cur: at,
        added,
        ghost,
        found,
        title,
        letters: word ?? prefix ?? '',
        i,
        log: [...log],
        answers: [...answers],
      },
    });
  };

  nodes.push('');
  push(2, 'Trie() is created: the trie is only its root', 'Создаём Trie(): в дереве пока только корень');

  const insert = (w: string): void => {
    word = w;
    prefix = null;
    ch = null;
    i = null;
    title = callText(['insert', w]);
    let here = '';
    node = here;
    let made = 0;
    push(4, `insert(${q(w)}): start at the root`, `insert(${qr(w)}): начинаем с корня`);
    for (i = 0; i < w.length; i++) {
      ch = w[i] ?? '';
      push(5, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(6, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`);
        nodes.push(child);
        made++;
        push(7, `Add a new node ${q(ch)} under ${nameEn(here)}`, `Добавляем новый узел ${qr(ch)} ${underRu(here)}`, { added: child });
      } else push(6, `${cap1(nameEn(here))} already has ${q(ch)}: the prefix ${q(child)} is shared`, `${ofRu(here)} уже есть ${qr(ch)}: префикс ${qr(child)} общий`);
      here = child;
      node = here;
      push(8, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
    }
    i = w.length;
    ends.push(here);
    const last = q(ch ?? '');
    const lastRu = qr(ch ?? '');
    if (made === 0)
      push(
        9,
        `Every node was already there: insert(${q(w)}) adds no node, it only marks ${last} as an end`,
        `Все узлы уже были: insert(${qr(w)}) не добавляет ни одного узла, только отмечает ${lastRu} как конец слова`,
      );
    else push(9, `Mark ${last} as an end: ${q(w)} is a whole word`, `Отмечаем ${lastRu} как конец: ${qr(w)} — целое слово`);
  };

  // The walk search and startsWith share: the node the letters lead to, or none.
  const find = (w: string): string | null => {
    word = w;
    let here = '';
    node = here;
    i = null;
    ch = null;
    push(16, `find(${q(w)}): start at the root`, `find(${qr(w)}): начинаем с корня`);
    for (i = 0; i < w.length; i++) {
      ch = w[i] ?? '';
      push(17, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(18, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`, { ghost: child });
        node = null;
        push(19, `No word goes this way: return none`, `Сюда не ведёт ни одно слово: возвращаем none`, { ghost: child });
        return null;
      }
      push(18, `${cap1(nameEn(here))} has the child ${q(ch)}`, `${ofRu(here)} есть потомок ${qr(ch)}`);
      here = child;
      node = here;
      push(20, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
    }
    i = w.length;
    push(21, `Every letter is walked: return the node ${q(ch ?? '')}`, `Все буквы пройдены: возвращаем узел ${qr(ch ?? '')}`);
    return here;
  };

  const answer = (c: Call, a: boolean): void => {
    answers.push(a);
    log.push(`${callText(c)} → ${a}`);
  };

  for (const c of CALLS) {
    const [fn, w] = c;
    if (fn === 'insert') {
      insert(w);
      continue;
    }
    title = callText(c);
    ch = null;
    i = null;
    node = undefined;
    if (fn === 'search') {
      word = w;
      prefix = null;
      push(11, `search(${q(w)}): find the node the letters lead to`, `search(${qr(w)}): ищем узел, к которому ведут буквы`);
      const got = find(w);
      const end = got !== null && ends.includes(got);
      // The same search said false before the word was inserted.
      const again = log.includes(`${callText(c)} → false`);
      answer(c, end);
      if (got === null) push(12, 'find returned none: return false', 'find вернул none: возвращаем false');
      else if (end && again)
        push(
          12,
          `The same path as before, but now ${nameEn(got)} has the end mark: return true`,
          `Тот же путь, что и раньше, но теперь на ${nameRu(got)} есть отметка конца: возвращаем true`,
          { found: true },
        );
      else if (end) push(12, `${cap1(nameEn(got))} ends a word: return true`, `${cap1(nameRu(got))} — конец слова: возвращаем true`, { found: true });
      else {
        const longer = WORDS.find((x) => x.startsWith(w) && x !== w) ?? '';
        push(
          12,
          `The path exists, but ${nameEn(got)} has no end mark: ${q(w)} is only the start of ${q(longer)}. Return false`,
          `Путь есть, но на ${nameRu(got)} нет отметки конца: ${qr(w)} — только начало ${qr(longer)}. Возвращаем false`,
        );
      }
    } else {
      word = null;
      prefix = w;
      push(14, `startsWith(${q(w)}): find the node the letters lead to`, `startsWith(${qr(w)}): ищем узел, к которому ведут буквы`);
      const got = find(w);
      word = null;
      answer(c, got !== null);
      if (got === null) push(14, `find returned none: no word starts with ${q(w)}, return false`, `find вернул none: ни одно слово не начинается с ${qr(w)}, возвращаем false`);
      else
        push(
          14,
          `find returned a node: a prefix needs no end mark, return true`,
          `find вернул узел: префиксу отметка конца не нужна, возвращаем true`,
          { found: true },
        );
    }
  }
  return f;
}

// What the calls must return, by a plain list of the words.
const brute = (): boolean[] => {
  const words: string[] = [];
  const out: boolean[] = [];
  for (const [fn, w] of CALLS) {
    if (fn === 'insert') words.push(w);
    else out.push(fn === 'search' ? words.includes(w) : words.some((x) => x.startsWith(w)));
  }
  return out;
};

const walkthrough: Walkthrough<View> = {
  slug: 'implement-trie-prefix-tree',
  pattern: 'trie',
  titleRu: 'Реализация префиксного дерева (Trie)',
  hook: T('Words share nodes along common letters, and an end mark tells a word from a prefix: O(L) per call.', 'Слова делят узлы по общим буквам, а метка конца отличает слово от префикса: O(L) на вызов.'),
  retold: T(
    'Build a class with three methods: insert(word) adds a word, search(word) says whether exactly this word was added, and startsWith(prefix) says whether some added word begins with these letters. Our calls: insert("top"), insert("tea"), search("to"), startsWith("to"), insert("to"), search("to"), startsWith("tu") — they return false, true, true and false; the inserts return nothing.',
    'Нужно написать класс с тремя методами: insert(word) добавляет слово, search(word) отвечает, добавлено ли ровно это слово, а startsWith(prefix) — начинается ли с этих букв какое-нибудь добавленное слово. Наши вызовы: insert("top"), insert("tea"), search("to"), startsWith("to"), insert("to"), search("to"), startsWith("tu") — они возвращают false, true, true и false; insert ничего не возвращает.',
  ),
  example: T(
    `${CALLS.map(callText).join(', ')}. Answers are listed under the word being walked.`,
    `${CALLS.map(callText).join(', ')}. Ответы копятся под словом, по которому идём.`,
  ),
  why: {
    en: [
      'A word is stored as a path of letters from the root, so every word that starts with the same letters walks through the same nodes, and find reaches the node for any prefix in as many steps as the prefix has letters.',
      'Reaching the node only proves that some word starts this way. A whole word needs its own end mark: that is the one difference between search and startsWith.',
      'A word that is the start of a longer one, like "to" in "top", already has its path. Inserting it adds no node and only sets the mark.',
    ],
    ru: [
      'Слово хранится путём из букв от корня, поэтому все слова с одинаковым началом проходят через одни и те же узлы, и find доходит до узла любого префикса за столько шагов, сколько в нём букв.',
      'Дойти до узла — значит только, что какое-то слово так начинается. Целому слову нужна своя отметка конца: в этом вся разница между search и startsWith.',
      'У слова, которое служит началом более длинного, как «to» у «top», путь уже есть. Вставка не добавляет узлов, а только ставит отметку.',
    ],
  },
  complexity: T(
    'Time O(L) per call, where L is the length of its word: one step per letter. Memory O(total letters of the inserted words): at most one node per letter, fewer when words share a start.',
    'Время O(L) на вызов, где L — длина его слова: по шагу на букву. Память O(суммы длин вставленных слов): не больше узла на букву и меньше, когда у слов общее начало.',
  ),
  code: [
    'class Trie:',
    '    function init():',
    '        root = new node',
    '    function insert(word):',
    '        node = root',
    '        for each ch in word:',
    '            if ch not in node.children:',
    '                node.children[ch] = new node',
    '            node = node.children[ch]',
    '        node.end = true',
    '    function search(word):',
    '        node = find(word)',
    '        return node is not none and node.end',
    '    function startsWith(prefix):',
    '        return find(prefix) is not none',
    '    function find(word):',
    '        node = root',
    '        for each ch in word:',
    '            if ch not in node.children:',
    '                return none',
    '            node = node.children[ch]',
    '        return node',
  ],
  legend: [
    ['new', T('in the trie; a double ring ends a word', 'в дереве; двойное кольцо — конец слова')],
    ['alt', T('just added', 'только что добавлен')],
    ['fr', T('the path so far', 'пройденный путь')],
    ['cur', T('current node', 'текущий узел')],
    ['done', T('the call returns true', 'вызов возвращает true')],
    ['out', T('missing letter', 'нет такой буквы')],
  ],
  frames,
  render(view) {
    const stateOf = (p: string): CellState => {
      if (p === view.added) return 'alt';
      if (view.found && (view.path.includes(p) || p === view.cur)) return 'done';
      if (p === view.cur) return 'cur';
      return view.path.includes(p) ? 'fr' : 'new';
    };
    const kindOf = (p: string): EdgeKind => (p === view.added ? 'alt' : view.path.includes(p) || p === view.cur ? 'tree' : 'new');
    let s = drawTrie({ nodes: view.nodes, pos: POS, ends: view.ends, state: stateOf, edgeKind: kindOf });
    if (view.ghost) s += drawGhost(POS, view.ghost);
    s += text(8, 12, view.title, 'th', 'start');
    if (view.letters) {
      const a = array({
        values: [...view.letters],
        states: [...view.letters].map((_, k): CellState => (view.i === null ? 'new' : k < view.i ? 'fr' : k === view.i ? 'cur' : 'new')),
        y: 28,
        w: 28,
        h: 30,
        index: false,
        x0: 8,
        ptrs: [[view.i, 'ch']],
      });
      s += a.svg;
    }
    view.log.forEach((line, k) => (s += text(8, 102 + k * 16, line, 'ts', 'start')));
    return svg(184, s, CALLS.map(callText).join(', '));
  },
  check(fs) {
    const got = fs.at(-1)?.view.answers ?? [];
    const want = brute();
    return got.join() === want.join() ? { ok: true } : { ok: false, msg: `returned ${got.join(', ')}, brute force ${want.join(', ')}` };
  },
};

export default walkthrough;
