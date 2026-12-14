// 127. Word Ladder, on our own words: BFS level by level, counting words rather than moves. A word leaves the set
// as soon as it is queued, so the set itself says what is still unreached and no word is queued twice.
import { T, svg, text, cell, edge, row } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const BEGIN = 'sit';
const END = 'pan';
const WORDS = ['pit', 'sat', 'pat', 'pan'];
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// Where each word sits once it is reached: x, and its level (= words in the ladder up to it, minus one).
const POS: Record<string, [number, number]> = {
  sit: [200, 0],
  pit: [150, 1],
  sat: [250, 1],
  pat: [200, 2],
  pan: [200, 3],
};
const NW = 40;
const NH = 22;
const LEVEL_Y = [13, 51, 89, 127];
const SET_Y = 150;
const QUEUE_Y = 188;

type View = {
  reached: string[];
  parent: [string, string][];
  // Pairs looked at that did not join the tree, drawn dashed.
  checked: [string, string][];
  inSet: string[];
  queue: string[];
  word: string | null;
  next: string | null;
  done: string[];
  answer: number | null;
};

// Every word of the list that differs from w in exactly one letter, by position and then by letter.
const oneLetterAway = (w: string): string[] => {
  const out: string[] = [];
  for (let i = 0; i < w.length; i++)
    for (const ch of LETTERS) {
      const cand = w.slice(0, i) + ch + w.slice(i + 1);
      if (cand !== w && WORDS.includes(cand)) out.push(cand);
    }
  return out;
};
const changed = (a: string, b: string): string => {
  const i = [...a].findIndex((ch, k) => ch !== b[k]);
  return `${a[i]}→${b[i]}`;
};
const wordsEn = (n: number): string => `${n} ${n === 1 ? 'word' : 'words'}`;
const wordsRu = (n: number): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? 'слово' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'слова' : 'слов'}`;
};
const pair = (a: string, b: string): string => [a, b].sort().join('-');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent = new Map<string, string>();
  const checked = new Map<string, [string, string]>();
  const reached: string[] = [BEGIN];
  const done: string[] = [];
  let wordSet: Set<string> | null = null;
  let queue: string[] | null = null;
  let steps: number | null = null;
  let word: string | null = null;
  let next: string | null = null;
  let answer: number | null = null;
  const vars = (): [string, string][] => [
    ['wordSet', wordSet ? `{${[...wordSet].join(', ')}}` : '–'],
    ['queue', queue ? `[${queue.join(', ')}]` : '–'],
    ['steps', steps === null ? '–' : String(steps)],
    ['word', word ?? '–'],
    ['next', next ?? '–'],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        reached: [...reached],
        parent: [...parent],
        checked: [...checked.values()],
        inSet: [...(wordSet ?? [])],
        queue: [...(queue ?? [])],
        word,
        next,
        done: [...done],
        answer,
      },
    });
  };

  wordSet = new Set(WORDS);
  push(1, `Put the list in a set: {${WORDS.join(', ')}}`, `Кладём список в множество: {${WORDS.join(', ')}}`);
  push(2, `${END} is in the set, so a ladder may exist`, `${END} есть в множестве, значит лестница возможна`);
  queue = [BEGIN];
  push(4, `Put ${BEGIN} in the queue`, `Кладём ${BEGIN} в очередь`);
  steps = 1;
  push(5, `steps = 1: the ladder so far is ${BEGIN} alone, one word`, `steps = 1: пока лестница — одно слово, ${BEGIN}`);
  outer: for (;;) {
    if (!queue.length) {
      push(6, 'The queue is empty', 'Очередь пуста');
      break;
    }
    push(6, 'The queue is not empty', 'Очередь не пуста');
    const size = queue.length;
    const level = queue.join(', ');
    push(
      7,
      size === 1
        ? `This level is just ${level}: a ladder to it has ${wordsEn(steps)}`
        : `This level is the ${size} words in the queue, ${level}: a ladder to each has ${wordsEn(steps)}`,
      size === 1
        ? `Этот уровень — только ${level}: лестница до него — ${wordsRu(steps)}`
        : `Этот уровень — ${wordsRu(size)} в очереди, ${level}: лестница до каждого — ${wordsRu(steps)}`,
    );
    for (let k = 0; k < size; k++) {
      const w = queue.shift() ?? '';
      word = w;
      next = null;
      push(8, `Take ${w} from the front`, `Берём ${w} из начала очереди`);
      for (const nx of oneLetterAway(w)) {
        next = nx;
        const isTree = parent.get(nx) === w || parent.get(w) === nx;
        if (!isTree && nx !== END && !wordSet.has(nx)) checked.set(pair(w, nx), [w, nx]);
        push(9, `Change ${changed(w, nx)}: ${w} becomes ${nx}`, `Меняем ${changed(w, nx)}: ${w} превращается в ${nx}`);
        if (nx === END) {
          parent.set(nx, w);
          reached.push(nx);
          push(10, `${nx} is the end word`, `${nx} — конечное слово`);
          answer = steps + 1;
          const path: string[] = [];
          for (let x: string | undefined = nx; x; x = parent.get(x)) path.unshift(x);
          push(
            11,
            `Return steps + 1 = ${answer}: we count words, ${path.join(' → ')}, which is ${path.length - 1} moves`,
            `Возвращаем steps + 1 = ${answer}: считаем слова, ${path.join(' → ')}, а ходов ${path.length - 1}`,
          );
          break outer;
        }
        if (!wordSet.has(nx)) {
          const from = parent.get(nx) ?? '';
          const sameLevel = (POS[from]?.[1] ?? -1) === (POS[w]?.[1] ?? -2);
          push(
            12,
            sameLevel
              ? `${nx} is not in the set: ${from}, on this same level, already queued it and took it out. Skip`
              : `${nx} is not in the set: ${from} already queued it and took it out. Skip`,
            sameLevel
              ? `${nx} нет в множестве: его уже поставил в очередь ${from} с этого же уровня и убрал из множества. Пропускаем`
              : `${nx} нет в множестве: его уже поставил в очередь ${from} и убрал из множества. Пропускаем`,
          );
          continue;
        }
        push(12, `${nx} is still in the set: not reached yet`, `${nx} ещё в множестве: до него не доходили`);
        wordSet.delete(nx);
        parent.set(nx, w);
        reached.push(nx);
        push(13, `Take ${nx} out of the set, so no one queues it again`, `Убираем ${nx} из множества, чтобы его больше никто не поставил в очередь`);
        queue.push(nx);
        push(14, `Put ${nx} at the back of the queue`, `Кладём ${nx} в конец очереди`);
      }
      done.push(w);
      word = null;
      next = null;
    }
    steps += 1;
    push(15, `Level done: steps = ${steps}`, `Уровень готов: steps = ${steps}`);
  }
  if (answer === null) push(16, `${END} cannot be reached: return 0`, `До ${END} не дойти: возвращаем 0`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'word-ladder',
  pattern: 'bfs',
  titleRu: 'Лестница слов',
  hook: T('BFS level by level over one-letter changes, removing a word from the set once queued: O(n · 26 · L²).', 'BFS по уровням через замену одной буквы; слово убираем из множества, ставя в очередь, — O(n · 26 · L²).'),
  retold: T(
    `You get a begin word, an end word and a list of words of the same length. A ladder goes from the begin word to the end word, changing one letter at a time, and every word after the first must be in the list. Return how many words the shortest ladder has, counting both ends, or 0 if there is none. Our example: ${BEGIN} → ${END} with the list [${WORDS.join(', ')}] — the answer is 4.`,
    `Даны начальное слово, конечное слово и список слов той же длины. Лестница идёт от начального слова к конечному, меняя по одной букве, и каждое слово после первого должно быть в списке. Вернуть, сколько слов в самой короткой лестнице, считая оба конца, или 0, если её нет. Наш пример: ${BEGIN} → ${END} со списком [${WORDS.join(', ')}] — ответ 4.`,
  ),
  example: T(
    `the shortest ladder from ${BEGIN} to ${END} through the list [${WORDS.join(', ')}], counted in words.`,
    `самая короткая лестница от ${BEGIN} до ${END} через список [${WORDS.join(', ')}], в словах.`,
  ),
  why: {
    en: [
      'BFS goes level by level and steps counts the words up to the current level, so the first time the end word comes up, steps + 1 is the shortest ladder.',
      'A word is taken out of the set the moment it is queued: a second word of the same level that leads to it finds it gone, so nothing is queued twice and no visited set is needed.',
      'If the end word is not in the list, no ladder can end there, so the answer is 0 before any search.',
    ],
    ru: [
      'BFS идёт по уровням, а steps считает слова до текущего уровня, поэтому первый раз, когда появилось конечное слово, steps + 1 — самая короткая лестница.',
      'Слово убираем из множества в момент, когда кладём в очередь: второе слово того же уровня, которое ведёт к нему, его уже не находит, поэтому дважды ничего не попадает в очередь и отдельный visited не нужен.',
      'Если конечного слова нет в списке, лестница не может на нём закончиться, и ответ 0 ещё до поиска.',
    ],
  },
  complexity: T(
    'Time O(n · 26 · L²) for n words of length L: each word is queued once and tries 26 letters in each of its L places, and making and looking up each new word takes O(L). Memory O(n) for the set and the queue.',
    'Время O(n · 26 · L²) для n слов длины L: каждое слово попадает в очередь один раз и пробует 26 букв на каждом из L мест, а собрать и найти каждое новое слово — O(L). Память O(n) на множество и очередь.',
  ),
  code: [
    'function ladderLength(begin, end, words):',
    '    wordSet = set(words)',
    '    if end not in wordSet:',
    '        return 0',
    '    queue = [begin]',
    '    steps = 1',
    '    while queue is not empty:',
    '        repeat queue.size times:',
    '            word = queue.popFront()',
    '            for next in oneLetterAway(word):',
    '                if next == end:',
    '                    return steps + 1',
    '                if next in wordSet:',
    '                    wordSet.remove(next)',
    '                    queue.pushBack(next)',
    '        steps = steps + 1',
    '    return 0',
  ],
  legend: [
    ['new', T('in the set, not reached', 'в множестве, не достигнуто')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current word', 'текущее слово')],
    ['alt', T('one letter away', 'на одну букву дальше')],
    ['done', T('done', 'готово')],
    ['out', T('taken out of the set', 'убрано из множества')],
  ],
  frames,
  render(view, lang) {
    const state = (w: string): CellState =>
      w === view.next
        ? 'alt'
        : w === view.word
          ? 'cur'
          : view.done.includes(w)
            ? 'done'
            : view.queue.includes(w)
              ? 'fr'
              : 'new';
    let s = '';
    LEVEL_Y.forEach((y, k) => (s += text(8, y, lang === 'ru' ? wordsRu(k + 1) : wordsEn(k + 1), 'ts', 'start')));
    const link = (a: string, b: string, kind: EdgeKind): string => {
      const [xa, la] = POS[a] ?? [0, 0];
      const [xb, lb] = POS[b] ?? [0, 0];
      const ya = LEVEL_Y[la] ?? 0;
      const yb = LEVEL_Y[lb] ?? 0;
      if (la === lb) {
        const dir = xb > xa ? 1 : -1;
        return edge(xa + (dir * NW) / 2, ya, xb - (dir * NW) / 2, yb, kind, { arrow: kind !== 'out' });
      }
      const dir = lb > la ? 1 : -1;
      return edge(xa, ya + (dir * NH) / 2, xb, yb - (dir * NH) / 2, kind, { arrow: kind !== 'out' });
    };
    const now = view.word && view.next ? pair(view.word, view.next) : null;
    for (const [a, b] of view.checked) if (pair(a, b) !== now) s += link(a, b, 'out');
    for (const [child, par] of view.parent) if (pair(par, child) !== now) s += link(par, child, 'tree');
    if (view.word && view.next && view.reached.includes(view.next)) s += link(view.word, view.next, 'cur');
    for (const w of view.reached) {
      const [x, lvl] = POS[w] ?? [0, 0];
      s += cell(x - NW / 2, (LEVEL_Y[lvl] ?? 0) - NH / 2, NW, NH, state(w), w);
    }
    s += row(
      'wordSet',
      WORDS.map((w): [string, CellState] => [w, w === view.next ? 'alt' : view.inSet.includes(w) ? 'new' : 'out']),
      SET_Y,
      { x0: 108, w: 32, gap: 3 },
    );
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QUEUE_Y, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128, w: 32, gap: 3 });
    return svg(QUEUE_Y + 32, s, `${BEGIN} → ${END}`);
  },
  check(fs) {
    // Brute force: relax every one-letter link until nothing improves, counting words from 1 at the begin word.
    const near = (a: string, b: string): boolean => a.length === b.length && [...a].filter((ch, k) => ch !== b[k]).length === 1;
    const best = new Map<string, number>([[BEGIN, 1]]);
    for (let changedAny = true; changedAny; ) {
      changedAny = false;
      for (const a of [BEGIN, ...WORDS])
        for (const b of WORDS) {
          const da = best.get(a);
          if (da === undefined || !near(a, b)) continue;
          if ((best.get(b) ?? Infinity) > da + 1) {
            best.set(b, da + 1);
            changedAny = true;
          }
        }
    }
    const want = WORDS.includes(END) ? (best.get(END) ?? 0) : 0;
    const got = fs.at(-1)?.view.answer ?? 0;
    return got === want ? { ok: true } : { ok: false, msg: `words ${got}, brute force ${want}` };
  },
};

export default walkthrough;
