// 78. Subsets without recursion (MAR-289), on the same [2, 5, 8] as the recursive walkthrough: built in rounds, one per
// number. A round copies every subset found so far and adds the number to the copy, so the list doubles: 1 → 2 → 4 → 8.
// A copy of subset [2] with 8 is [2, 8], its child in the recursion's tree, so each new subset lights up there. The
// rounds give the subsets in another order than the recursion, [ ], [2], [5], [2, 5], [8]…, which LeetCode accepts.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree, treeLabel } from '../choice-tree.ts';
import { NUMS, TREE } from '../subsets.ts';

const N = NUMS.length;
type Item = [string, CellState];
type View = { st: Record<string, CellState>; ed: Record<string, EdgeKind>; nums: CellState[]; results: Item[] };

// A subset is kept with its node id in the tree: the indices of its numbers, as digits.
type Found = { id: string; vals: number[] };
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));
const name = (s: readonly number[]): string => (s.length ? show(s) : '[ ]');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let results: Found[] | null = null;
  let num: number | null = null;
  let round: number | null = null;
  let size: number | null = null;
  let i: number | null = null;
  let added: number | null = null;
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    const state = (k: number): CellState => (k === added ? 'cur' : k === i ? 'fr' : 'done');
    (results ?? []).forEach((r, k) => {
      st[r.id] = state(k);
      ed[r.id] = k === added ? 'cur' : 'tree';
    });
    return {
      st,
      ed,
      nums: NUMS.map((_, k): CellState => (round === null ? 'new' : k < round ? 'done' : k === round ? 'cur' : 'new')),
      results: (results ?? []).map((r, k): Item => [treeLabel(r.vals), state(k)]),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['nums', show(NUMS)],
        ['num', show(num)],
        ['size', show(size)],
        ['i', show(i)],
        ['results', showResults(results ? results.map((r) => r.vals) : null)],
      ],
      cap: T(en, ru),
      view: view(),
    });
  };

  const list: Found[] = [{ id: '', vals: [] }];
  results = list;
  push(1, 'Start with one subset, the empty one: results = [[ ]]', 'Начинаем с одного подмножества, пустого: results = [[ ]]');
  NUMS.forEach((v, r) => {
    round = r;
    num = v;
    size = null;
    i = null;
    push(
      2,
      r === 0 ? `num = ${v}: every subset found so far gets a copy with ${v}` : `num = ${v}: there are ${list.length} subsets now, and each gets a copy with ${v}`,
      r === 0 ? `num = ${v}: каждое найденное подмножество получит копию с ${v}` : `num = ${v}: подмножеств уже ${list.length}, и каждое получит копию с ${v}`,
    );
    size = list.length;
    push(
      3,
      size === 1
        ? `size = 1: the loop goes over the one subset there now, not over the copies it adds`
        : `size = ${size}: the loop goes over the ${size} subsets there now, not over the copies it adds`,
      size === 1
        ? `size = 1: цикл пройдёт по одному подмножеству, которое есть сейчас, а не по копиям, которые добавит`
        : `size = ${size}: цикл пройдёт по ${size} подмножествам, которые есть сейчас, а не по копиям, которые добавит`,
    );
    for (let k = 0; k < size; k++) {
      i = k;
      const from = list[k] ?? { id: '', vals: [] };
      push(4, `i = ${k}: copy ${name(from.vals)}`, `i = ${k}: копируем ${name(from.vals)}`);
      const next = { id: from.id + r, vals: [...from.vals, v] };
      list.push(next);
      added = list.length - 1;
      push(
        5,
        `Add ${name(from.vals)} + [${v}] = ${name(next.vals)}: subset ${list.length}`,
        `Добавляем ${name(from.vals)} + [${v}] = ${name(next.vals)}: подмножество № ${list.length}`,
      );
      added = null;
    }
  });
  round = N;
  num = null;
  size = null;
  i = null;
  push(
    6,
    `Return all ${list.length} subsets: each round doubled the list, ${NUMS.map((_, r) => 2 ** r).join(' → ')} → ${list.length}`,
    `Возвращаем все ${list.length} подмножеств: каждый круг удваивал список, ${NUMS.map((_, r) => 2 ** r).join(' → ')} → ${list.length}`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line('nums', y0);
  view.nums.forEach((st, k) => (s += text(84 + k * 36 + 15, y0 - 7, k, 'ts') + cell(84 + k * 36, y0 + 4, 30, 26, st, NUMS[k])));
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 36);
  // Each subset under its index, as results[i] reads it.
  view.results.forEach(([v, st], k) => {
    const x = 8 + (k % 6) * 58;
    const y = y0 + 82 + Math.floor(k / 6) * 42;
    s += text(x + 26, y - 8, k, 'ts') + cell(x, y, 52, 26, st, v);
  });
  return svg(y0 + 82 + 42 + 34, s, `subsets of ${show(NUMS)} round by round`);
}

const alt: AltRun<View> = {
  example: T(
    `every subset of ${show(NUMS)} without recursion: each number doubles the list, copying every subset found so far and adding itself to the copy.`,
    `все подмножества ${show(NUMS)} без рекурсии: каждое число удваивает список — копирует каждое найденное подмножество и добавляется в копию.`,
  ),
  why: {
    en: [
      'Every subset of the first k numbers either leaves the k-th number out, and was found before its round, or takes it, and is a copy of one found before with that number added: so after the round of the last number every subset is there.',
      'size is read before the loop, so a round extends only the subsets that were there when it began: a copy never gets the same number twice.',
      'Each round adds every number to a different group of subsets, so no subset is made twice, and the list doubles: 2ⁿ subsets in the end.',
    ],
    ru: [
      'Каждое подмножество первых k чисел либо не берёт k-е число — тогда оно найдено до его круга, — либо берёт, и тогда это копия найденного раньше с этим числом. Поэтому после круга последнего числа есть все подмножества.',
      'size запоминается до цикла, поэтому круг расширяет только подмножества, которые были в начале круга: в копию одно число не попадёт дважды.',
      'Каждый круг добавляет число к своему набору подмножеств, поэтому ни одно не получается дважды, а список удваивается: в конце 2ⁿ подмножеств.',
    ],
  },
  complexity: T(
    'Time O(n × 2ⁿ): 2ⁿ subsets, and each is a copy of up to n numbers. Memory O(1) besides the answer: no call stack and no path, only size and i.',
    'Время O(n × 2ⁿ): 2ⁿ подмножеств, и каждое — копия до n чисел. Память O(1) помимо ответа: ни стека вызовов, ни пути, только size и i.',
  ),
  code: [
    'function subsets(nums):',
    '    results = [[]]  // the empty subset',
    '    for num in nums:',
    '        size = len(results)  // only the ones there now',
    '        for i from 0 to size - 1:',
    '            results.add(results[i] + [num])',
    '    return results',
  ],
  legend: [
    ['new', T('not found yet', 'ещё не найдено')],
    ['fr', T('results[i]: the subset this step copies', 'results[i]: подмножество, которое копируем')],
    ['cur', T('the copy with num, just added', 'копия с num, только что добавлена')],
    ['done', T('found subset; a number already used', 'найденное подмножество; уже пройденное число')],
  ],
  frames,
  render,
  anyOrder: true,
  answer: (fs) => fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1] ?? '',
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: one subset per bit mask.
    const want: number[][] = [];
    for (let mask = 0; mask < 2 ** N; mask++) want.push(NUMS.filter((_, j) => (mask >> j) & 1));
    const key = (all: readonly number[][]): string => all.map((s) => [...s].sort((a, b) => a - b).join()).sort().join('|');
    if (got.length !== want.length || key(got) !== key(want)) return { ok: false, msg: `results ${shown}` };
    // The drawing shows the same subsets, each on its own node of the tree.
    const drawn = fs.at(-1)?.view.results.map(([v]) => v);
    return drawn?.join('|') === got.map((s) => treeLabel(s)).join('|') ? { ok: true } : { ok: false, msg: `drawn ${drawn?.join(' ')}` };
  },
};

export default alt;
