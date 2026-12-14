// 90. Subsets II without recursion (MAR-289), on the same [3, 1, 3] as the recursive walkthrough, sorted to [1, 3, 3]:
// built in rounds, one per number, each copying subsets found so far and adding the number to the copy. A repeat, the
// second 3, copies only the subsets the round before it added, the ones that already have a 3: copying [ ] or [1] would
// make [3] and [1, 3] again. Those two are the branches the recursion skips, drawn cut in the same tree. The rounds give
// the subsets in another order than the recursion, which LeetCode accepts.
import { T, cell, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';
import { drawTree, treeLabel } from '../choice-tree.ts';
import { INPUT, SORTED, TREE } from '../subsets-ii.ts';

const N = SORTED.length;
type Item = [string, CellState];
type View = { st: Record<string, CellState>; ed: Record<string, EdgeKind>; nums: CellState[]; results: Item[] };

// A subset is kept with its node id in the tree: the indices of its numbers in the sorted list, as digits.
type Found = { id: string; vals: number[] };
const showResults = (r: readonly number[][] | null): string => (r ? `[${r.map((s) => show(s)).join(', ')}]` : show(null));
const name = (s: readonly number[]): string => (s.length ? show(s) : '[ ]');
const names = (all: readonly Found[]): string => all.map((r) => name(r.vals)).join(' and ');
const namesRu = (all: readonly Found[]): string => all.map((r) => name(r.vals)).join(' и ');

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let nums: number[] = [...INPUT];
  let results: Found[] | null = null;
  let size: number | null = null;
  let i: number | null = null;
  let start: number | null = null;
  let j: number | null = null;
  let added: number | null = null;
  // Subsets this round skips (before start), and the cut nodes a skipped copy would have been.
  let skipping = false;
  const cut = new Set<string>();
  const view = (): View => {
    const st: Record<string, CellState> = {};
    const ed: Record<string, EdgeKind> = {};
    const state = (k: number): CellState =>
      k === added ? 'cur' : k === j ? 'fr' : skipping && start !== null && k < start ? 'out' : 'done';
    for (const id of cut) {
      st[id] = 'alt';
      ed[id] = 'alt';
    }
    (results ?? []).forEach((r, k) => {
      st[r.id] = state(k);
      ed[r.id] = k === added ? 'cur' : 'tree';
    });
    return {
      st,
      ed,
      nums: nums.map((_, k): CellState => (i === null ? (results && size !== null ? 'done' : 'new') : k < i ? 'done' : k === i ? 'cur' : 'new')),
      results: (results ?? []).map((r, k): Item => [treeLabel(r.vals), state(k)]),
    };
  };
  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['nums', show(nums)],
        ['results', showResults(results ? results.map((r) => r.vals) : null)],
        ['size', show(size)],
        ['i', show(i)],
        ['start', show(start)],
        ['j', show(j)],
      ],
      cap: T(en, ru),
      view: view(),
    });
  };

  nums = [...SORTED];
  push(
    1,
    `sort(nums): ${show(INPUT)} → ${show(SORTED)}, the two 3s now stand side by side`,
    `sort(nums): ${show(INPUT)} → ${show(SORTED)}, обе 3 теперь стоят рядом`,
  );
  const list: Found[] = [{ id: '', vals: [] }];
  results = list;
  push(2, 'Start with one subset, the empty one: results = [[ ]]', 'Начинаем с одного подмножества, пустого: results = [[ ]]');
  size = 0;
  push(3, 'size = 0: no round has added anything yet', 'size = 0: ни один круг ещё ничего не добавил');
  for (let k = 0; k < N; k++) {
    i = k;
    j = null;
    const v = SORTED[k] ?? 0;
    start = null;
    push(4, `i = ${k}: the number ${v}`, `i = ${k}: число ${v}`);
    start = 0;
    push(5, `start = 0: if ${v} is not a repeat, every subset gets a copy with it`, `start = 0: если ${v} не повтор, копию с ним получит каждое подмножество`);
    const repeat = k > 0 && SORTED[k] === SORTED[k - 1];
    push(
      6,
      k === 0 ? `i = 0: there is no number before ${v}, so it is not a repeat` : repeat ? `${v} == ${SORTED[k - 1]}: a repeat of the number before it` : `${v} ≠ ${SORTED[k - 1]}: not a repeat`,
      k === 0 ? `i = 0: перед ${v} чисел нет, значит, это не повтор` : repeat ? `${v} == ${SORTED[k - 1]}: повтор числа перед ним` : `${v} ≠ ${SORTED[k - 1]}: не повтор`,
    );
    if (repeat) {
      start = size;
      skipping = true;
      const kept = list.slice(start);
      const skipped = list.slice(0, start);
      for (const r of skipped) cut.add(r.id + k);
      push(
        7,
        `start = size = ${start}: only ${names(kept)}, which the first ${v} made, get the second ${v}. ${names(skipped)} are skipped: with it they would give ${skipped.map((r) => name([...r.vals, v])).join(' and ')} again`,
        `start = size = ${start}: вторую ${v} получат только ${namesRu(kept)}, которые сделала первая ${v}. ${namesRu(skipped)} пропускаем: с ней они снова дали бы ${skipped.map((r) => name([...r.vals, v])).join(' и ')}`,
      );
    }
    size = list.length;
    push(
      8,
      `size = ${size}: the loop stops before the copies it adds itself`,
      `size = ${size}: цикл остановится перед копиями, которые добавит сам`,
    );
    for (let m = start; m < size; m++) {
      j = m;
      const from = list[m] ?? { id: '', vals: [] };
      push(9, `j = ${m}: copy ${name(from.vals)}`, `j = ${m}: копируем ${name(from.vals)}`);
      const next = { id: from.id + k, vals: [...from.vals, v] };
      list.push(next);
      added = list.length - 1;
      push(
        10,
        `Add ${name(from.vals)} + [${v}] = ${name(next.vals)}: subset ${list.length}`,
        `Добавляем ${name(from.vals)} + [${v}] = ${name(next.vals)}: подмножество № ${list.length}`,
      );
      added = null;
    }
    skipping = false;
  }
  i = null;
  j = null;
  start = null;
  push(
    11,
    `Return ${list.length} subsets: the second 3 extended only the ones that already had a 3, so none repeats`,
    `Возвращаем ${list.length} подмножеств: вторая 3 расширила только те, где 3 уже была, поэтому повторов нет`,
  );
  return f;
}

function render(view: View, lang: ContentLang): string {
  let s = drawTree(TREE, view.st, view.ed);
  const y0 = TREE.bottom + 14;
  const line = (label: string, y: number): string => text(8, y + 15, label, 'th', 'start');
  s += line('nums', y0);
  view.nums.forEach((st, k) => (s += text(84 + k * 36 + 15, y0 - 7, k, 'ts') + cell(84 + k * 36, y0 + 4, 30, 26, st, SORTED[k])));
  s += line(lang === 'ru' ? 'результаты' : 'results', y0 + 36);
  // Each subset under its index, as results[j] reads it.
  view.results.forEach(([v, st], k) => {
    const x = 8 + (k % 6) * 58;
    const y = y0 + 82 + Math.floor(k / 6) * 42;
    s += text(x + 26, y - 8, k, 'ts') + cell(x, y, 52, 26, st, v);
  });
  return svg(y0 + 82 + 34, s, `subsets of ${show(INPUT)} without repeats, round by round`);
}

const alt: AltRun<View> = {
  example: T(
    `every different subset of ${show(INPUT)} without recursion, round by round. Watch the second 3: it copies only [3] and [1, 3], the subsets the first 3 made.`,
    `все разные подмножества ${show(INPUT)} без рекурсии, круг за кругом. Смотрите на вторую 3: она копирует только [3] и [1, 3] — подмножества, которые сделала первая 3.`,
  ),
  why: {
    en: [
      'Each round copies subsets found so far and adds its number to the copy, so after the last round every subset that can be picked is there, as in Subsets.',
      'Copies of the older subsets with a repeat would be the copies the first copy of the number already made: [ ] + [3] is [3] again. So a repeat starts at size, at the subsets the round before it added, the ones that already end with this number.',
      'Those subsets get one more copy of the number, [3] gives [3, 3], so every count of the number appears once and no subset twice.',
    ],
    ru: [
      'Каждый круг копирует найденные подмножества и добавляет в копию своё число, поэтому после последнего круга есть все подмножества, которые можно выбрать, как в задаче Subsets.',
      'Копии старых подмножеств с повтором совпали бы с копиями, которые уже сделало первое такое число: [ ] + [3] — это снова [3]. Поэтому повтор начинает с size, с подмножеств, которые добавил предыдущий круг, — тех, что уже кончаются этим числом.',
      'Эти подмножества получают ещё одну копию числа, из [3] выходит [3, 3], поэтому каждое количество этого числа встречается один раз, и ни одно подмножество не повторяется.',
    ],
  },
  complexity: T(
    'Time O(n × 2ⁿ): sorting is O(n log n), then at most 2ⁿ subsets, each a copy of up to n numbers. Memory O(1) besides the answer: no call stack and no path, only a few indices.',
    'Время O(n × 2ⁿ): сортировка — O(n log n), потом не больше 2ⁿ подмножеств, и каждое — копия до n чисел. Память O(1) помимо ответа: ни стека вызовов, ни пути, только несколько индексов.',
  ),
  code: [
    'function subsetsWithDup(nums):',
    '    sort(nums)  // equal numbers side by side',
    '    results = [[]]  // the empty subset',
    '    size = 0  // results before the last round',
    '    for i from 0 to len(nums) - 1:',
    '        start = 0',
    '        if i > 0 and nums[i] == nums[i-1]:  // a repeat',
    "            start = size  // last round's new ones only",
    '        size = len(results)',
    '        for j from start to size - 1:',
    '            results.add(results[j] + [nums[i]])',
    '    return results',
  ],
  legend: [
    ['new', T('not found yet', 'ещё не найдено')],
    ['fr', T('results[j]: the subset this step copies', 'results[j]: подмножество, которое копируем')],
    ['cur', T('the copy with nums[i], just added', 'копия с nums[i], только что добавлена')],
    ['done', T('found subset; a number already used', 'найденное подмножество; уже пройденное число')],
    ['out', T('before start: a repeat does not copy it', 'до start: повтор его не копирует')],
    ['alt', T('skipped: would repeat a subset', 'пропущено: повторило бы подмножество')],
  ],
  frames,
  render,
  anyOrder: true,
  answer: (fs) => fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1] ?? '',
  check(fs) {
    const shown = fs.at(-1)?.vars.find(([k]) => k === 'results')?.[1];
    if (shown === undefined) return { ok: false, msg: 'no results in the last step' };
    const got: number[][] = JSON.parse(shown);
    // Brute force: one pick per bit mask, kept once per different sorted content.
    const want = new Set<string>();
    for (let mask = 0; mask < 2 ** N; mask++)
      want.add(
        INPUT.filter((_, k) => (mask >> k) & 1)
          .sort((a, b) => a - b)
          .join(),
      );
    const keys = got.map((s) => [...s].sort((a, b) => a - b).join());
    const ok = keys.length === want.size && new Set(keys).size === keys.length && keys.every((k) => want.has(k));
    return ok ? { ok: true } : { ok: false, msg: `results ${shown}, want ${[...want].join(' | ')}` };
  },
};

export default alt;
