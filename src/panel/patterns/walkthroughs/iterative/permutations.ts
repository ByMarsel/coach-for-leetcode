// 46. Permutations without recursion (MAR-289), on the same [4, 5, 6] as the recursive walkthrough: built in rounds. perms
// starts as one empty order; each round makes every order one number longer, once with each number it does not hold
// yet. After len(nums) rounds the orders are full: 1 → 3 → 6 → 6. The orders come sorted, [6, 4, 5] before [6, 5, 4],
// where the swaps of the recursion give them the other way round; LeetCode takes them in any order.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree, treeLabel } from '../choice-tree.ts';
import { NUMS, TREE } from '../permutations.ts';

const N = NUMS.length;
type Item = [string, CellState];
type View = {
  st: Record<string, CellState>;
  ed: Record<string, EdgeKind>;
  // The numbers: taken by perm ('out'), the x of this step ('cur') or free.
  nums: CellState[];
  perms: Item[];
  next: Item[] | null;
};

const showList = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));
// A tree node id lists the numbers of an order as digits: '' is the root, '64' the order [6, 4].
const idOf = (p: readonly number[]): string => p.join('');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let perms: number[][] | null = null;
  let next: number[][] | null = null;
  let size: number | null = null;
  let perm: number[] | null = null;
  let x: number | null = null;
  // Orders that already grew into the next round, and the one just added.
  const grown = new Set<string>();
  let added: string | null = null;
  let finished = false;
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    for (const id of grown) {
      st[id] = 'out';
      ed[id] = 'out';
    }
    for (const p of perms ?? []) {
      if (grown.has(idOf(p))) continue;
      st[idOf(p)] = finished ? 'done' : 'fr';
      ed[idOf(p)] = 'tree';
    }
    for (const p of next ?? []) {
      if (next === perms) break;
      st[idOf(p)] = 'done';
      ed[idOf(p)] = 'tree';
    }
    if (perm) st[idOf(perm)] = 'cur';
    if (added !== null) {
      st[added] = 'cur';
      ed[added] = 'cur';
    }
    return {
      st,
      ed,
      nums: NUMS.map((v): CellState => (v === x ? 'cur' : perm?.includes(v) ? 'out' : 'new')),
      perms: (perms ?? []).map((p): Item => [treeLabel(p), finished ? 'done' : perm === p ? 'cur' : grown.has(idOf(p)) ? 'out' : 'fr']),
      next: next && next.map((p): Item => [treeLabel(p), idOf(p) === added ? 'cur' : 'done']),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['nums', show(NUMS)],
        ['size', show(size)],
        ['perm', show(perm)],
        ['x', show(x)],
        ['next', showList(next)],
        ['perms', showList(perms)],
      ],
      cap: T(en, ru),
      view: view(),
    });
    added = null;
  };
  const orders = (m: number): string => `${m} ${m === 1 ? 'order' : 'orders'}`;
  const ordersRu = (m: number): string => `${m} ${m === 1 ? 'порядок' : m < 5 ? 'порядка' : 'порядков'}`;

  push(0, `Find every order of ${show(NUMS)}, one number longer each round`, `Ищем все перестановки ${show(NUMS)}, каждый раунд на одно число длиннее`);
  perms = [[]];
  push(1, 'perms holds one empty order: every order starts from it', 'В perms один пустой порядок: с него начинается любой порядок');
  for (size = 1; size <= N; size++) {
    perm = null;
    x = null;
    push(
      2,
      size === 1
        ? `size = 1: each order in perms gets one more number, here the first one`
        : `size = ${size}: each of the ${perms.length} orders of ${size - 1} ${size - 1 === 1 ? 'number' : 'numbers'} gets one more`,
      size === 1
        ? `size = 1: каждый порядок в perms получает ещё одно число, здесь — первое`
        : `size = ${size}: каждый из ${perms.length} порядков из ${size - 1} ${size - 1 === 1 ? 'числа' : 'чисел'} получает ещё одно`,
    );
    next = [];
    push(3, `next starts empty: it collects the orders of ${size} ${size === 1 ? 'number' : 'numbers'}`, `next пока пуст: в него собираем порядки из ${size} ${size === 1 ? 'числа' : 'чисел'}`);
    for (const p of perms) {
      perm = p;
      x = null;
      const free = NUMS.filter((v) => !p.includes(v));
      push(
        4,
        p.length
          ? `perm = ${show(p)}: ${free.length === 1 ? `only ${free[0]} is free, it goes last` : `${free.join(' and ')} are free, each makes its own order`}`
          : `perm = [ ]: any of ${NUMS.join(', ')} may come first`,
        p.length
          ? `perm = ${show(p)}: ${free.length === 1 ? `свободно только ${free[0]}, оно встаёт последним` : `свободны ${free.join(' и ')}, каждое даёт свой порядок`}`
          : `perm = [ ]: первым может быть любое из ${NUMS.join(', ')}`,
      );
      for (const v of NUMS) {
        x = v;
        if (p.includes(v)) {
          push(6, `x = ${v}: ${v} is already in ${show(p)}, skip it`, `x = ${v}: ${v} уже есть в ${show(p)}, пропускаем`);
          continue;
        }
        const longer = [...p, v];
        next.push(longer);
        added = idOf(longer);
        push(
          7,
          `x = ${v}: not in ${show(p)}, add ${show(longer)} to next`,
          `x = ${v}: в ${show(p)} его нет, добавляем ${show(longer)} в next`,
        );
      }
      grown.add(idOf(p));
    }
    perm = null;
    x = null;
    const was = perms.length;
    perms = next;
    push(
      8,
      size < N
        ? `perms = next: ${was} → ${orders(perms.length)} of ${size} ${size === 1 ? 'number' : 'numbers'}`
        : `perms = next: ${orders(perms.length)} of all ${N} numbers, each made once`,
      size < N
        ? `perms = next: ${was} → ${ordersRu(perms.length)} из ${size} ${size === 1 ? 'числа' : 'чисел'}`
        : `perms = next: ${ordersRu(perms.length)} из всех ${N} чисел, каждый собран один раз`,
    );
  }
  size = null;
  finished = true;
  push(
    9,
    `Return all ${perms.length} orders: sorted, so [6, 4, 5] comes before [6, 5, 4]`,
    `Возвращаем все ${perms.length} порядков: по возрастанию, поэтому [6, 4, 5] идёт раньше [6, 5, 4]`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line('nums', y0);
  view.nums.forEach((st, k) => (s += cell(84 + k * 36, y0 + 4, 30, 26, st, NUMS[k])));
  const row = (label: string, items: Item[] | null, y: number): void => {
    s += line(label, y);
    if (!items?.length) s += text(8, y + 48, '—', 'ts', 'start');
    (items ?? []).forEach(([v, st], k) => (s += cell(8 + k * 58, y + 35, 52, 26, st, v)));
  };
  row('perms', view.perms, y0 + 34);
  row('next', view.next, y0 + 100);
  return svg(y0 + 170, s, `orders of ${show(NUMS)} round by round`);
}

const alt: AltRun<View> = {
  example: T(
    `every order of ${show(NUMS)} without recursion, one number longer each round: 1 empty order, then 3, 6 and 6.`,
    `все перестановки ${show(NUMS)} без рекурсии, каждый раунд на одно число длиннее: 1 пустой порядок, потом 3, 6 и 6.`,
  ),
  why: {
    en: [
      'An order of all n numbers is an order of its first n − 1 numbers with one more at the end, the one they do not hold. Round size makes each order of size − 1 numbers longer by each free number, so every order of size numbers is made.',
      'Two orders that differ in the round before stay different after it, and one order grows with different numbers, so no order is made twice.',
      'After len(nums) rounds every order holds all the numbers: perms is the answer.',
    ],
    ru: [
      'Порядок всех n чисел — это порядок его первых n − 1 чисел и ещё одно в конце, которого в них нет. Раунд size удлиняет каждый порядок из size − 1 чисел каждым свободным числом, поэтому получается каждый порядок из size чисел.',
      'Два порядка, разные до раунда, остаются разными и после, а один порядок удлиняется разными числами, поэтому ни один порядок не собирается дважды.',
      'После len(nums) раундов в каждом порядке все числа: perms — это ответ.',
    ],
  },
  complexity: T(
    'Time O(n² × n!): the last rounds hold n! orders, and each tries n numbers, checking and copying up to n each. Memory O(n × n!) besides the answer: a whole round is kept, perms beside next, unlike the recursion\'s O(n).',
    'Время O(n² × n!): в последних раундах n! порядков, и каждый пробует n чисел, проверяя и копируя до n каждое. Память O(n × n!) помимо ответа: хранится весь раунд, perms рядом с next, а не O(n), как у рекурсии.',
  ),
  code: [
    'function permute(nums):',
    '    perms = [[]]  // one empty order',
    '    for size from 1 to len(nums):  // one number longer',
    '        next = []',
    '        for perm in perms:',
    '            for x in nums:',
    '                if x in perm: continue',
    '                next.add(perm + [x])',
    '        perms = next',
    '    return perms',
  ],
  legend: [
    ['new', T('not made yet; a number still free', 'ещё не собран; свободное число')],
    ['fr', T('in perms, waiting to grow', 'в perms, ждёт удлинения')],
    ['cur', T('this step', 'этот шаг')],
    ['done', T('made this round, in next; a full order at the end', 'собран в этом раунде, в next; в конце — полный порядок')],
    ['out', T('grew already; a number already in perm', 'уже удлинён; число, которое уже есть в perm')],
  ],
  frames,
  render,
  anyOrder: true,
  answer: (fs) => fs.at(-1)?.vars.find(([k]) => k === 'perms')?.[1] ?? '',
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'perms')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no perms in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: every sequence of n picks, kept when no number repeats.
    const want: number[][] = [];
    for (let code = 0; code < N ** N; code++) {
      const seq = Array.from({ length: N }, (_, k) => NUMS[Math.floor(code / N ** (N - 1 - k)) % N] ?? 0);
      if (new Set(seq).size === N) want.push(seq);
    }
    const key = (all: readonly number[][]): string => all.map((s) => s.join()).sort().join('|');
    const drawn = fs.at(-1)?.view.perms.map(([v]: Item) => v).join('|');
    if (drawn !== got.map((s) => treeLabel(s)).join('|')) return { ok: false, msg: `drawn ${drawn}, perms ${shown}` };
    return got.length === want.length && new Set(got.map((s) => s.join())).size === got.length && key(got) === key(want)
      ? { ok: true }
      : { ok: false, msg: `perms ${shown}` };
  },
};

export default alt;
