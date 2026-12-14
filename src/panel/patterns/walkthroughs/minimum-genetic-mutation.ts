// 433. Minimum Genetic Mutation, on our own genes: a gene is a state, and its neighbours are the genes of the bank
// that differ from it in exactly one letter. The bank is small, so each gene taken from the queue scans it whole.
import { T, svg, text, cell, edge, row } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const START = 'AAGGTTCC';
const END = 'AAGCTTCA';
const BANK = ['AAGCTTCA', 'TAGGTTCC', 'AAGGTTCA'];

// Where each gene sits once it is reached: x, and its level (= mutations from the start).
const POS: Record<string, [number, number]> = {
  AAGGTTCC: [210, 0],
  TAGGTTCC: [150, 1],
  AAGGTTCA: [270, 1],
  AAGCTTCA: [270, 2],
};
const NW = 84;
const NH = 22;
const LEVEL_Y = [14, 52, 90];
const BANK_Y = 114;
const QUEUE_Y = 152;

type View = {
  reached: string[];
  parent: [string, string][];
  queue: string[];
  cur: string | null;
  gene: string | null;
  done: string[];
  answer: number | null;
};

const ruPlural = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const mutEn = (n: number): string => `${n} ${n === 1 ? 'mutation' : 'mutations'}`;
const mutRu = (n: number): string => `${n} ${ruPlural(n, 'мутация', 'мутации', 'мутаций')}`;
const lettersEn = (n: number): string => `${n} ${n === 1 ? 'letter' : 'letters'}`;
const lettersRu = (n: number): string => `${n} ${ruPlural(n, 'букве', 'буквах', 'буквах')}`;
// Positions (1-based) where two genes differ.
const diffAt = (a: string, b: string): number[] => [...a].flatMap((ch, i) => (ch === b[i] ? [] : [i + 1]));
const fmtDist = (d: Map<string, number> | null): string => (d ? `{${[...d].map(([g, n]) => `${g}: ${n}`).join(', ')}}` : '–');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent = new Map<string, string>();
  const done: string[] = [];
  let dist: Map<string, number> | null = null;
  let queue: string[] | null = null;
  let cur: string | null = null;
  let gene: string | null = null;
  let answer: number | null = null;
  const vars = (): [string, string][] => [
    ['dist', fmtDist(dist)],
    ['queue', queue ? `[${queue.join(', ')}]` : '–'],
    ['cur', cur ?? '–'],
    ['gene', gene ?? '–'],
  ];
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: { reached: [...(dist?.keys() ?? [])], parent: [...parent], queue: [...(queue ?? [])], cur, gene, done: [...done], answer },
    });
  };

  dist = new Map([[START, 0]]);
  push(1, `The start ${START} is 0 mutations away`, `До старта ${START} — 0 мутаций`);
  queue = [START];
  push(2, `Put ${START} in the queue`, `Кладём ${START} в очередь`);
  for (;;) {
    if (cur !== null) done.push(cur);
    cur = null;
    gene = null;
    if (!queue.length) {
      push(3, 'The queue is empty', 'Очередь пуста');
      break;
    }
    push(3, 'The queue is not empty', 'Очередь не пуста');
    const g = queue.shift() ?? '';
    cur = g;
    const d = dist.get(g) ?? 0;
    push(
      4,
      d === 0 ? `Take the start ${g} from the front` : `Take ${g} from the front: ${mutEn(d)} from the start`,
      d === 0 ? `Берём старт ${g} из начала очереди` : `Берём ${g} из начала очереди: ${mutRu(d)} от старта`,
    );
    if (g === END) {
      push(5, `${g} is the end gene`, `${g} — конечный ген`);
      answer = d;
      const path: string[] = [];
      for (let w: string | undefined = g; w; w = parent.get(w)) path.unshift(w);
      push(6, `Return dist[cur] = ${d}: ${path.join(' → ')}`, `Возвращаем dist[cur] = ${d}: ${path.join(' → ')}`);
      break;
    }
    push(5, `${g} is not the end gene`, `${g} — не конечный ген`);
    push(7, `Go through the bank: ${BANK.length} genes`, `Проходим по банку: ${BANK.length} гена`);
    for (const b of BANK) {
      gene = b;
      const seen = dist.get(b);
      if (seen !== undefined) {
        push(8, `${b} already has a distance, ${seen}: skip`, `У ${b} уже есть расстояние, ${seen}: пропускаем`);
        continue;
      }
      const at = diffAt(g, b);
      if (at.length !== 1) {
        const isEnd = b === END && d === 0;
        push(
          8,
          isEnd
            ? `${b}, the end, is in the bank but ${lettersEn(at.length)} from ${g} (positions ${at.join(' and ')}): not one mutation`
            : `${b} differs from ${g} in ${lettersEn(at.length)}: not one mutation`,
          isEnd
            ? `${b}, конечный ген, есть в банке, но отличается от ${g} в ${lettersRu(at.length)} (позиции ${at.join(' и ')}): это не одна мутация`
            : `${b} отличается от ${g} в ${lettersRu(at.length)}: это не одна мутация`,
        );
        continue;
      }
      const k = at[0] ?? 0;
      push(
        8,
        `${b} is new and differs in 1 letter, position ${k}: ${g[k - 1]}→${b[k - 1]}`,
        `${b} — новый и отличается в 1 букве, позиция ${k}: ${g[k - 1]}→${b[k - 1]}`,
      );
      dist.set(b, d + 1);
      parent.set(b, g);
      push(9, `dist[${b}] = ${d} + 1 = ${d + 1}`, `dist[${b}] = ${d} + 1 = ${d + 1}`);
      queue.push(b);
      push(10, `Put ${b} at the back of the queue`, `Кладём ${b} в конец очереди`);
    }
  }
  if (answer === null) push(11, `${END} cannot be reached: return -1`, `До ${END} не дойти: возвращаем -1`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'minimum-genetic-mutation',
  pattern: 'bfs',
  titleRu: 'Минимальная генетическая мутация',
  hook: T('BFS over bank genes one letter apart finds the fewest mutations: O(b² · L).', 'BFS по генам банка, отличающимся одной буквой, даёт наименьшее число мутаций — O(b² · L).'),
  retold: T(
    `A gene is a string of 8 letters, each A, C, G or T. One mutation changes one letter, and only genes from a given bank are allowed along the way; the start gene does not have to be in the bank. Find the fewest mutations from the start gene to the end gene, or -1 if it cannot be done. Our example: start ${START}, end ${END}, bank [${BANK.join(', ')}] — the answer is 2.`,
    `Ген — строка из 8 букв, каждая A, C, G или T. Одна мутация меняет одну букву, и по пути разрешены только гены из данного банка; стартовый ген в банке быть не обязан. Найти наименьшее число мутаций от стартового гена до конечного или -1, если так нельзя. Наш пример: старт ${START}, конец ${END}, банк [${BANK.join(', ')}] — ответ 2.`,
  ),
  example: T(
    `the fewest one-letter mutations from ${START} to ${END} through the bank [${BANK.join(', ')}].`,
    `наименьшее число мутаций по одной букве от ${START} до ${END} через банк [${BANK.join(', ')}].`,
  ),
  why: {
    en: [
      'A gene is a state and a mutation is an edge between bank genes one letter apart, so BFS reaches each gene first by the fewest mutations.',
      'The end gene being in the bank is not enough: two letters apart is two mutations, and the middle gene has to be in the bank too.',
      'Genes leave the queue fewest mutations first, so when the end gene leaves it, its distance is the answer; if the queue runs out first, there is no way and the answer is -1.',
    ],
    ru: [
      'Ген — состояние, мутация — ребро между генами банка, которые отличаются одной буквой, поэтому BFS доходит до каждого гена впервые за наименьшее число мутаций.',
      'Того, что конечный ген есть в банке, мало: две разные буквы — это две мутации, и промежуточный ген тоже должен быть в банке.',
      'Гены выходят из очереди по возрастанию мутаций, поэтому, когда выходит конечный, его расстояние — ответ; если очередь кончилась раньше, пути нет и ответ -1.',
    ],
  },
  complexity: T(
    'Time O(b² · L) for a bank of b genes of length L: each gene is taken from the queue once and compared with the whole bank letter by letter. Memory O(b) for dist and the queue.',
    'Время O(b² · L) для банка из b генов длины L: каждый ген берём из очереди один раз и сравниваем по буквам со всем банком. Память O(b) на dist и очередь.',
  ),
  code: [
    'function minMutation(start, end, bank):',
    '    dist = {start: 0}',
    '    queue = [start]',
    '    while queue is not empty:',
    '        cur = queue.popFront()',
    '        if cur == end:',
    '            return dist[cur]',
    '        for gene in bank:',
    '            if gene not in dist and oneApart(cur, gene):',
    '                dist[gene] = dist[cur] + 1',
    '                queue.pushBack(gene)',
    '    return -1',
  ],
  legend: [
    ['new', T('not reached', 'не достигнут')],
    ['fr', T('waiting in the queue', 'ждёт в очереди')],
    ['cur', T('current gene', 'текущий ген')],
    ['alt', T('bank gene being checked', 'проверяемый ген банка')],
    ['done', T('done', 'готов')],
  ],
  frames,
  render(view, lang) {
    const state = (g: string): CellState =>
      g === view.gene
        ? 'alt'
        : g === view.cur
          ? 'cur'
          : view.done.includes(g)
            ? 'done'
            : view.reached.includes(g)
              ? 'fr'
              : 'new';
    let s = '';
    LEVEL_Y.forEach((y, k) => (s += text(8, y, lang === 'ru' ? mutRu(k) : mutEn(k), 'ts', 'start')));
    const box = (g: string): [number, number] => {
      const [x, lvl] = POS[g] ?? [0, 0];
      return [x, LEVEL_Y[lvl] ?? 0];
    };
    for (const [child, par] of view.parent) {
      const [xa, ya] = box(par);
      const [xb, yb] = box(child);
      const kind: EdgeKind = view.cur === par && view.gene === child ? 'cur' : 'tree';
      s += edge(xa, ya + NH / 2, xb, yb - NH / 2, kind, { arrow: true });
    }
    for (const g of view.reached) {
      const [x, y] = box(g);
      s += cell(x - NW / 2, y - NH / 2, NW, NH, state(g), g);
    }
    s += row(lang === 'ru' ? 'банк' : 'bank', BANK.map((g): [string, CellState] => [g, state(g)]), BANK_Y, { x0: 70, w: NW, gap: 4 });
    s += row(lang === 'ru' ? 'очередь' : 'queue', view.queue, QUEUE_Y, { sub: lang === 'ru' ? 'начало слева' : 'front on the left', x0: 128, w: NW, gap: 4 });
    return svg(QUEUE_Y + 38, s, `${START} → ${END}`);
  },
  check(fs) {
    // Brute force: relax every one-letter link until nothing improves.
    const near = (a: string, b: string): boolean => diffAt(a, b).length === 1;
    const best = new Map<string, number>([[START, 0]]);
    for (let changed = true; changed; ) {
      changed = false;
      for (const a of [START, ...BANK])
        for (const b of BANK) {
          const da = best.get(a);
          if (da === undefined || !near(a, b)) continue;
          if ((best.get(b) ?? Infinity) > da + 1) {
            best.set(b, da + 1);
            changed = true;
          }
        }
    }
    const want = best.get(END) ?? -1;
    const got = fs.at(-1)?.view.answer ?? -1;
    return got === want ? { ok: true } : { ok: false, msg: `mutations ${got}, brute force ${want}` };
  },
};

export default walkthrough;
