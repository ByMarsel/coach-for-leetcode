// 1268. Search Suggestions System, on our own example: products are sorted first, so while they are inserted each node
// keeps the first three words that pass through it, which are its three smallest. "ox" comes last after sorting and
// does not get into the full list of "o". Typing "oxen" falls off the trie at "e", and every later prefix gets [].
import { T, array, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { cap1, drawGhost, drawTrie, layoutTrie, nameEn, nameRu, nodeVar, ofRu, prefixes, q, qr, underRu } from './trie-drawing.ts';

const PRODUCTS = ['ox', 'on', 'of', 'or'];
const SEARCH = 'oxen';
const LIMIT = 3;
const SORTED = [...PRODUCTS].sort();
// The letter the typing falls off at, drawn where it would hang.
const GHOST = (() => {
  for (let k = 1; k <= SEARCH.length; k++) if (!SORTED.some((w) => w.startsWith(SEARCH.slice(0, k)))) return SEARCH.slice(0, k);
  return null;
})();
const POS = layoutTrie(prefixes(GHOST ? [...PRODUCTS, GHOST] : PRODUCTS), 200, 340);

type View = {
  nodes: string[];
  path: string[];
  cur: string | null;
  added: string | null;
  ghost: string | null;
  sorted: boolean;
  // Index of the product being inserted; products.length once all are in.
  word: number | null;
  title: string;
  letters: string;
  i: number | null;
  top: [string, CellState][] | null;
  result: string[][];
};

const list = (ws: readonly string[]): string => `[${ws.join(', ')}]`;
const hintsRu = (n: number): string => (n === 1 ? 'подсказка' : n >= 2 && n <= 4 ? 'подсказки' : 'подсказок');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const nodes: string[] = [];
  const top = new Map<string, string[]>();
  let products = [...PRODUCTS];
  let sorted = false;
  let word: string | null = null;
  let wordAt: number | null = null;
  let ch: string | null = null;
  // undefined: not assigned yet; null: none.
  let node: string | null | undefined;
  let result: string[][] | null = null;
  let title = '';
  let letters = '';
  let i: number | null = null;
  const vars = (): [string, string][] => [
    ['products', list(products)],
    ['word', word === null ? show(null) : q(word)],
    ['ch', ch === null ? show(null) : q(ch)],
    ['node', node === undefined ? show(null) : node === null ? 'none' : nodeVar(node)],
    ['node.top', typeof node === 'string' ? list(top.get(node) ?? []) : show(null)],
    ['result', result === null ? show(null) : `[${result.map(list).join(', ')}]`],
  ];
  const push = (line: number, en: string, ru: string, { added = null, ghost = null, fresh = null }: { added?: string | null; ghost?: string | null; fresh?: string | null } = {}): void => {
    const at = typeof node === 'string' ? node : null;
    const path: string[] = [];
    if (at !== null) for (let k = 0; k < at.length; k++) path.push(at.slice(0, k));
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        nodes: [...nodes],
        path,
        cur: at,
        added,
        ghost,
        sorted,
        word: wordAt,
        title,
        letters,
        i,
        top: at === null ? null : (top.get(at) ?? []).map((w): [string, CellState] => [w, w === fresh ? 'alt' : 'fr']),
        result: result ? result.map((r) => [...r]) : [],
      },
    });
  };

  title = 'products';
  push(1, `Sort the products: ${list(PRODUCTS)} becomes ${list(SORTED)}`, `Сортируем товары: ${list(PRODUCTS)} становится ${list(SORTED)}`);
  products = [...SORTED];
  sorted = true;
  nodes.push('');
  top.set('', []);
  push(2, 'Make an empty trie: only the root', 'Заводим пустое дерево: только корень');

  wordAt = 0;
  for (const w of SORTED) {
    word = w;
    title = `insert ${q(w)}`;
    letters = w;
    let here = '';
    node = here;
    ch = null;
    i = null;
    push(4, `Insert ${q(w)}: start at the root`, `Вставляем ${qr(w)}: начинаем с корня`);
    for (i = 0; i < w.length; i++) {
      ch = w[i] ?? '';
      push(5, `Next letter: ${q(ch)}`, `Следующая буква: ${qr(ch)}`);
      const child = here + ch;
      if (!nodes.includes(child)) {
        push(6, `${cap1(nameEn(here))} has no child ${q(ch)}`, `${ofRu(here)} нет потомка ${qr(ch)}`);
        nodes.push(child);
        top.set(child, []);
        push(7, `Add a new node ${q(ch)} under ${nameEn(here)}`, `Добавляем новый узел ${qr(ch)} ${underRu(here)}`, { added: child });
      } else push(6, `${cap1(nameEn(here))} already has ${q(ch)}`, `${ofRu(here)} уже есть ${qr(ch)}`);
      here = child;
      node = here;
      push(8, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
      const t = top.get(here) ?? [];
      if (t.length < LIMIT) {
        push(9, `${cap1(nameEn(here))} keeps ${t.length} of ${LIMIT} suggestions: there is room`, `У ${qr(ch)} ${t.length} ${hintsRu(t.length)} из ${LIMIT}: место есть`);
        t.push(w);
        push(10, `Append ${q(w)} to the suggestions of ${q(ch)}`, `Добавляем ${qr(w)} в подсказки ${qr(ch)}`, { fresh: w });
      } else
        push(
          9,
          `${cap1(nameEn(here))} already keeps ${LIMIT}: ${q(w)} is not added. The products are sorted, so the first ${LIMIT} words through ${q(ch)} are its smallest`,
          `У ${qr(ch)} уже ${LIMIT} подсказки: ${qr(w)} не добавляем. Товары отсортированы, поэтому первые ${LIMIT} слова через ${qr(ch)} и есть самые маленькие`,
        );
    }
    wordAt++;
  }

  word = null;
  ch = null;
  i = null;
  node = undefined;
  title = `searchWord = ${q(SEARCH)}`;
  letters = SEARCH;
  result = [];
  push(11, `All products are in. Now type ${q(SEARCH)} letter by letter`, `Все товары в дереве. Теперь набираем ${qr(SEARCH)} по букве`);
  node = '';
  push(12, 'Start at the root', 'Начинаем с корня');
  let fell: string | null = null;
  for (i = 0; i < SEARCH.length; i++) {
    ch = SEARCH[i] ?? '';
    const typed = SEARCH.slice(0, i + 1);
    push(13, `Typed ${q(typed)}: the next letter is ${q(ch)}`, `Набрано ${qr(typed)}: следующая буква ${qr(ch)}`);
    if (node !== null && node !== undefined) {
      const from: string = node;
      push(14, `node is ${nameEn(from)}, not none: look for its child ${q(ch)}`, `node — ${nameRu(from)}, не none: ищем у него потомка ${qr(ch)}`);
      const child = from + ch;
      if (nodes.includes(child)) {
        node = child;
        push(15, `Step down to ${q(ch)}`, `Спускаемся в ${qr(ch)}`);
      } else {
        node = null;
        fell = child;
        push(15, `${cap1(nameEn(from))} has no child ${q(ch)}: node becomes none`, `${ofRu(from)} нет потомка ${qr(ch)}: node становится none`, { ghost: child });
      }
    } else
      push(
        14,
        `node is none: no product starts with ${q(SEARCH.slice(0, i))}, so none starts with ${q(typed)} either`,
        `node — none: ни один товар не начинается с ${qr(SEARCH.slice(0, i))}, значит, и с ${qr(typed)} тоже`,
        { ghost: fell },
      );
    const got = typeof node === 'string' ? [...(top.get(node) ?? [])] : [];
    result.push(got);
    push(
      16,
      typeof node === 'string'
        ? `Suggestions for ${q(typed)}: ${list(got)}, ready in the node`
        : `Suggestions for ${q(typed)}: none, append []`,
      typeof node === 'string' ? `Подсказки для ${qr(typed)}: ${list(got)}, уже лежат в узле` : `Подсказки для ${qr(typed)}: нет, добавляем []`,
      { ghost: typeof node === 'string' ? null : fell },
    );
  }
  i = SEARCH.length;
  push(17, `One list per typed prefix: return ${result.length} lists`, `По списку на каждый набранный префикс: возвращаем ${result.length} списка`, { ghost: fell });
  return f;
}

// The answer by brute force: for each prefix, the sorted products that start with it, at most three.
const brute = (): string[][] =>
  Array.from({ length: SEARCH.length }, (_, k) => SORTED.filter((w) => w.startsWith(SEARCH.slice(0, k + 1))).slice(0, LIMIT));

const walkthrough: Walkthrough<View> = {
  slug: 'search-suggestions-system',
  pattern: 'trie',
  titleRu: 'Система поисковых подсказок',
  hook: T('Sort, then insert into a trie where each node keeps its first three words: O(n log n · L).', 'Сортируем и вставляем в префиксное дерево, где узел хранит первые три слова, O(n log n · L).'),
  retold: T(
    `There is a list of products and a word being typed. After each typed letter, suggest up to three products that start with the letters typed so far, the smallest in alphabetical order first. Return one list per letter. Our example: products ${list(PRODUCTS)}, typed "${SEARCH}" — the answer is [[of, on, or], [ox], [], []].`,
    `Есть список товаров и слово, которое набирают. После каждой набранной буквы нужно подсказать до трёх товаров, начинающихся с уже набранных букв, — первые по алфавиту. Вернуть по списку на каждую букву. Наш пример: товары ${list(PRODUCTS)}, набирают «${SEARCH}» — ответ [[of, on, or], [ox], [], []].`,
  ),
  example: T(
    `products ${list(PRODUCTS)}, searchWord "${SEARCH}". Each node keeps up to ${LIMIT} suggestions: the row node.top shows them for the current node.`,
    `товары ${list(PRODUCTS)}, searchWord «${SEARCH}». Каждый узел хранит до ${LIMIT} подсказок: строка node.top показывает их у текущего узла.`,
  ),
  why: {
    en: [
      'Every product that starts with a prefix passes through that prefix\'s node when it is inserted, so the node sees all of its candidates.',
      `The products are inserted in sorted order, so the first ${LIMIT} that pass through a node are the ${LIMIT} smallest, and the node can stop taking words once it has ${LIMIT}.`,
      'Typing walks one node per letter. Once a letter is missing, no product starts with the typed letters, and none starts with any longer prefix either, so every later list is [].',
    ],
    ru: [
      'Каждый товар, который начинается с префикса, при вставке проходит через узел этого префикса, поэтому узел видит всех своих кандидатов.',
      `Товары вставляются в отсортированном порядке, поэтому первые ${LIMIT}, прошедшие через узел, — это ${LIMIT} самых маленьких, и набрав ${LIMIT}, узел может больше не брать слова.`,
      'Набор букв — шаг на узел за букву. Если буквы нет, ни один товар не начинается с набранного, а значит, и с любого более длинного префикса, поэтому все следующие списки — [].',
    ],
  },
  complexity: T(
    `Time O(n log n · L) to sort n products of up to L letters, plus O(total letters) to insert them and O(len(searchWord)) to type: each list is ready in its node. Memory O(total letters): a node per letter with at most ${LIMIT} words in it.`,
    `Время O(n log n · L) на сортировку n товаров длиной до L букв, плюс O(суммы длин) на вставку и O(len(searchWord)) на набор: каждый список уже лежит в узле. Память O(суммы длин): узел на букву и не больше ${LIMIT} слов в нём.`,
  ),
  code: [
    'function suggestedProducts(products, searchWord):',
    '    sort products',
    '    root = new node  // node.top: its first 3 words',
    '    for each word in products:',
    '        node = root',
    '        for each ch in word:',
    '            if ch not in node.children:',
    '                node.children[ch] = new node',
    '            node = node.children[ch]',
    '            if len(node.top) < 3:',
    '                append word to node.top',
    '    result = []',
    '    node = root',
    '    for each ch in searchWord:',
    '        if node is not none:',
    '            node = node.children.get(ch)  // or none',
    '        append (node.top if node else []) to result',
    '    return result',
  ],
  legend: [
    ['new', T('in the trie', 'в дереве')],
    ['alt', T('just added', 'только что добавлено')],
    ['fr', T('the path so far; a stored suggestion', 'пройденный путь; сохранённая подсказка')],
    ['cur', T('current node and product', 'текущий узел и товар')],
    ['out', T('missing letter', 'нет такой буквы')],
  ],
  frames,
  render(view, lang) {
    const stateOf = (p: string): CellState => {
      if (p === view.added) return 'alt';
      if (p === view.cur) return 'cur';
      return view.path.includes(p) ? 'fr' : 'new';
    };
    const kindOf = (p: string): EdgeKind => (p === view.added ? 'alt' : view.path.includes(p) || p === view.cur ? 'tree' : 'new');
    let s = drawTrie({ nodes: view.nodes, pos: POS, ends: [], state: stateOf, edgeKind: kindOf });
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
    s += row('node.top', view.top ?? [], 96, { x0: 76, w: 28, gap: 4 });
    const items = (view.sorted ? SORTED : PRODUCTS).map((w, k): [string, CellState] => [
      w,
      view.word === null ? 'new' : k < view.word ? 'fr' : k === view.word ? 'cur' : 'new',
    ]);
    s += row('products', items, 134, { x0: 76, w: 28, gap: 4 });
    s += text(8, 182, lang === 'ru' ? 'результат' : 'result', 'th', 'start');
    view.result.forEach((r, k) => (s += text(84, 182 + k * 16, `${q(SEARCH.slice(0, k + 1))} → ${list(r)}`, 'ts', 'start')));
    return svg(238, s, `products ${list(PRODUCTS)}, searchWord ${q(SEARCH)}`);
  },
  check(fs) {
    const got = JSON.stringify(fs.at(-1)?.view.result ?? []);
    const want = JSON.stringify(brute());
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
