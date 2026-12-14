// What each solution without recursion of MAR-290 has to show on its run: 51 and 52 with a stack of columns, 211 with
// a queue of trie nodes, 212 with a stack of cells. The checks every other solution shares (lazy loading, the same
// answer as the recursive run, no function calling itself) are in iterative.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyAltRun, AnyWalkthrough, Frame } from '../../core.ts';
import { bruteForce } from '../queens-board.ts';
import { WALKTHROUGHS } from '../index.ts';

const SLUGS = ['n-queens', 'n-queens-ii', 'design-add-and-search-words-data-structure', 'word-search-ii'];
const walkthroughOf = (slug: string): AnyWalkthrough => {
  const w = WALKTHROUGHS.find((x) => x.slug === slug);
  assert.ok(w, slug);
  return w;
};
const ALTS = new Map<string, AnyAltRun>(
  await Promise.all(SLUGS.map(async (slug) => [slug, (await walkthroughOf(slug).alt?.load())?.default] as [string, AnyAltRun])),
);
const altOf = (slug: string): AnyAltRun => {
  const a = ALTS.get(slug);
  assert.ok(a, `${slug} has no solution without recursion`);
  return a;
};
const varOf = (f: Frame<unknown> | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];
const code = (a: AnyAltRun, f: Frame<unknown>): string => (a.code[f.line] ?? '').trim();
const list = (s: string | undefined): number[] => (s && s !== '–' ? (JSON.parse(s) as number[]) : []);

test('all four walkthroughs offer a solution without recursion under the id iterative, loaded only on demand', () => {
  for (const slug of SLUGS) {
    const w = walkthroughOf(slug);
    assert.equal(w.alt?.id, 'iterative', slug);
    assert.deepEqual(w.alt?.label, { en: 'Iterative', ru: 'Без рекурсии' }, slug);
    assert.ok(altOf(slug).frames().every((f) => f.calls === undefined), `${slug}: a single loop, no call stack`);
  }
});

// The recursive N-Queens runs fold whole subtrees into one step (CONDENSED_CALLS); these must not. Between two steps
// the stack of queens changes by at most one push or one pop, so no placement or back-up is skipped.
for (const slug of ['n-queens', 'n-queens-ii']) {
  test(`${slug} iterative: every push and pop of the stack is a step of its own`, () => {
    const a = altOf(slug);
    const fs = a.frames();
    let prev: number[] = [];
    let pushes = 0;
    let pops = 0;
    fs.forEach((f, i) => {
      const q = list(varOf(f, 'queens'));
      if (i === fs.length - 1) return;
      const pushed = q.length === prev.length + 1 && prev.every((x, k) => q[k] === x);
      const popped = q.length === prev.length - 1 && q.every((x, k) => prev[k] === x);
      const same = q.length === prev.length && q.every((x, k) => prev[k] === x);
      assert.ok(pushed || popped || same, `step ${i + 1}: ${JSON.stringify(prev)} → ${JSON.stringify(q)}`);
      if (pushed) {
        pushes++;
        assert.match(code(a, f), /queens\.push\(c\)|\+= c/, `step ${i + 1}: a push on «${code(a, f)}»`);
      }
      if (popped) {
        pops++;
        assert.match(code(a, f), /queens\.pop\(\)|^c = c \+ 1/, `step ${i + 1}: a pop on «${code(a, f)}»`);
      }
      prev = q;
    });
    // n = 5: 53 queens are placed in all, and each one is taken off again; the last pop empties the stack.
    assert.equal(pushes, 53);
    assert.equal(pops, 53);
  });
}

// A back-up shown as one step lands on its last line, so c is already the column the row goes on from, as the caption
// says (MAR-290 review: it showed the popped column).
for (const slug of ['n-queens', 'n-queens-ii']) {
  test(`${slug} iterative: on every back-up step c is the popped column + 1, the column the caption names`, () => {
    const a = altOf(slug);
    const fs = a.frames();
    let checked = 0;
    fs.forEach((f, i) => {
      const line = code(a, f);
      if (!/^c = queens\.pop\(\) \+ 1|^c = c \+ 1/.test(line)) return;
      // The queens before the pop: the last step whose stack is one longer than this one's.
      const q = list(varOf(f, 'queens'));
      const before = fs.slice(0, i).reverse().find((x) => list(varOf(x, 'queens')).length === q.length + 1);
      const popped = list(varOf(before, 'queens')).at(-1);
      assert.ok(popped !== undefined, `step ${i + 1}: no queen popped`);
      assert.equal(varOf(f, 'c'), String(popped + 1), `step ${i + 1}: c`);
      assert.match(f.cap.en, new RegExp(`(from column|= \\d \\+ 1 =) ${popped + 1}\\b`), `step ${i + 1}: ${f.cap.en}`);
      checked++;
    });
    assert.equal(checked, 53, 'every pop');
  });
}

test('n-queens iterative: the arrangements are saved in the order the recursion finds them', () => {
  const a = altOf('n-queens');
  const fs = a.frames();
  const saved = fs.filter((f) => code(a, f).startsWith('results.add')).map((f) => list(varOf(f, 'queens')));
  assert.deepEqual(saved, bruteForce(5));
  assert.equal(code(a, fs.at(-1) as Frame<unknown>), 'return [board of q for q in results]  // Q at q[r]');
});

test('n-queens-ii iterative: the three sets always hold exactly the queens on the stack, and the undo is shown', () => {
  const a = altOf('n-queens-ii');
  const fs = a.frames();
  const set = (s: string | undefined): number[] => (s && s !== '–' ? s.slice(1, -1).split(', ').filter(Boolean).map(Number).sort((x, y) => x - y) : []);
  const sorted = (xs: number[]): number[] => [...xs].sort((x, y) => x - y);
  fs.forEach((f, i) => {
    if (varOf(f, 'cols') === '–') return;
    const line = code(a, f);
    // Right after the push the marks are not in yet, and right after the pop they are not out yet: the next line does it.
    if (/^queens\.push|^c = queens\.pop/.test(line)) return;
    const q = list(varOf(f, 'queens'));
    assert.deepEqual(set(varOf(f, 'cols')), sorted(q), `step ${i + 1}: cols`);
    assert.deepEqual(set(varOf(f, 'diag')), sorted(q.map((c, r) => r - c)), `step ${i + 1}: diag`);
    assert.deepEqual(set(varOf(f, 'anti')), sorted(q.map((c, r) => r + c)), `step ${i + 1}: anti`);
  });
  // The first pop is shown line by line: pop, take the marks out, move on one column.
  const first = fs.findIndex((f) => code(a, f).startsWith('c = queens.pop'));
  assert.deepEqual(
    fs.slice(first, first + 3).map((f) => code(a, f).split('  //')[0]),
    ['c = queens.pop(), r = len(queens)', 'cols -= c, diag -= r - c, anti -= r + c', 'c = c + 1'],
  );
  assert.deepEqual(
    fs.filter((f) => code(a, f).startsWith('count = count + 1')).map((f) => varOf(f, 'count')),
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  );
});

test('design-add-and-search-words iterative: the queue takes root, "p", "pi", "po", "pot"; "pi" adds nothing', () => {
  const a = altOf('design-add-and-search-words-data-structure');
  const fs = a.frames();
  assert.deepEqual(
    fs.filter((f) => code(a, f).startsWith('(node, i) = take')).map((f) => `${varOf(f, 'node')} ${varOf(f, 'i')}`),
    ['root 0', 'root→p 1', 'root→p→i 2', 'root→p→o 2', 'root→p→o→t 3'],
  );
  // The dot puts both children of "p" into the queue on two steps of their own.
  assert.ok(fs.some((f) => varOf(f, 'queue') === '[("i", 2), ("o", 2)]'));
  const last = fs.at(-1) as Frame<{ failed: string[]; matched: string[] }>;
  assert.deepEqual(last.view.failed, ['pi']);
  assert.deepEqual(last.view.matched, ['pot']);
  assert.equal(code(a, last), 'return true');
});

// The grid of 212, as its walkthrough has it.
const BOARD = ['tea', 'ons'];
type WordView = { stack: { node: string; k: number }[]; found: string[]; marked: [number, number][] };
const stackOf = (f: Frame<unknown>): [number, number, string, number][] => {
  const s = varOf(f, 'stack');
  return s && s !== '–' ? [...s.matchAll(/\((\d), (\d), "(\w+)", (\d)\)/g)].map((m) => [Number(m[1]), Number(m[2]), m[3] ?? '', Number(m[4])]) : [];
};
// The cells that must hold # on a step: every entry on the stack, except the top before it is marked (k = 0, up to
// the line that marks it) and after it is unmarked (the unmark line; the pop takes it off the stack).
const mustBeMarked = (code: readonly string[], f: Frame<unknown>): string[] => {
  const st = stackOf(f);
  const top = st.at(-1);
  const line = (code[f.line] ?? '').trim();
  const topOut = top !== undefined && ((top[3] === 0 && line !== "board[r][c] = '#'") || line.startsWith('board[r][c] = letter'));
  return (topOut ? st.slice(0, -1) : st).map(([r, c]) => `${r},${c}`).sort();
};
const markedOf = (f: Frame<WordView>): string[] => f.view.marked.map(([r, c]) => `${r},${c}`).sort();

test('word-search-ii iterative: the stack is always a path of distinct touching cells, each marked # exactly while on it', () => {
  const a = altOf('word-search-ii');
  const fs = a.frames() as Frame<WordView>[];
  let deepest = 0;
  let checkedTop = 0;
  fs.forEach((f, i) => {
    const st = stackOf(f);
    deepest = Math.max(deepest, st.length);
    assert.equal(new Set(st.map(([r, c]) => `${r},${c}`)).size, st.length, `step ${i + 1}: a cell is on the stack twice`);
    // Each entry's node is the word its path spells so far, letter by letter off the board (MAR-290 review).
    let spelled = '';
    st.forEach(([r, c, node], k) => {
      spelled += BOARD[r]?.[c] ?? '?';
      assert.equal(node, spelled, `step ${i + 1}: the node of entry ${k} is not the letters of its path`);
      const before = st[k - 1];
      if (before) assert.equal(Math.abs(before[0] - r) + Math.abs(before[1] - c), 1, `step ${i + 1}: entries ${k - 1} and ${k} do not touch`);
    });
    // The board's own # marks, not the drawing's colours: the top's colour hides whether it is marked.
    const want = mustBeMarked(a.code, f);
    assert.deepEqual(markedOf(f), want, `step ${i + 1}: marked cells`);
    const top = st.at(-1);
    if (top && want.includes(`${top[0]},${top[1]}`)) checkedTop++;
  });
  // Each of the five cells the walk steps on is checked marked while on top, the end of «ten» and «tea» among them.
  for (const cell of ['0,0', '1,0', '0,1', '1,1', '0,2'])
    assert.ok(fs.some((f) => stackOf(f).at(-1)?.slice(0, 2).join() === cell && markedOf(f).includes(cell)), `${cell} is never marked on top`);
  assert.ok(checkedTop > 0);
  assert.equal(deepest, 3);
  assert.deepEqual(fs.at(-1)?.view.found, ['ten', 'tea']);
  assert.deepEqual(fs.at(-1)?.view.marked, [], 'every mark is taken off by the end');
  // Each cell the walk steps on tries all four directions: off the board, a cell on the path, or a letter.
  const tries = fs.filter((f) => code(a, f).startsWith('if (nr, nc) is on board'));
  assert.equal(tries.length, 5 * 4, 'five cells on the walk, four directions each');
  assert.deepEqual(
    fs.filter((f) => code(a, f).startsWith('push (nr, nc')).map((f) => stackOf(f).at(-1)?.[2]),
    ['to', 'te', 'ten', 'tea'],
  );
});

// What the pseudocode reads: a neighbour off the board is turned away by the bounds check before board[nr][nc] is read
// (MAR-290 review), and the step for it lands on that check.
test('word-search-ii iterative: the bounds check comes before board[nr][nc], and off-board neighbours stop there', () => {
  const a = altOf('word-search-ii');
  const at = a.code.findIndex((ln) => ln.includes('board[nr][nc] in node.children'));
  assert.ok(at > 0);
  const check = a.code.slice(0, at + 1).join('\n').lastIndexOf('if (nr, nc) is on board and');
  assert.ok(check >= 0, 'no bounds check before board[nr][nc]');
  const off = a.frames().filter((f) => /off the board/.test(f.cap.en));
  assert.equal(off.length, 8);
  for (const f of off) assert.equal(code(a, f), 'if (nr, nc) is on board and');
});

test('word-search-ii iterative: the marking check catches a cell left unmarked on top', () => {
  const a = altOf('word-search-ii');
  const fs = a.frames() as Frame<WordView>[];
  // The step that marks the end of «ten», with its mark taken away: the check must see it.
  const f = fs.find((x) => code(a, x) === "board[r][c] = '#'" && stackOf(x).at(-1)?.[2] === 'ten');
  assert.ok(f);
  const unmarked: Frame<WordView> = { ...f, view: { ...f.view, marked: f.view.marked.filter(([r, c]) => !(r === 1 && c === 1)) } };
  assert.notDeepEqual(markedOf(unmarked), mustBeMarked(a.code, unmarked));
  assert.deepEqual(markedOf(f), mustBeMarked(a.code, f));
});
