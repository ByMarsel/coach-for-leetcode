// The other solutions of walkthroughs (MAR-274): each runs through the same checks as a walkthrough, and stays out of
// the page's bundle, loaded only by the walkthrough's alt.load().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AnyAltRun, AnyWalkthrough } from '../../core.ts';
import { bilingual, defineRunTests, howOk } from '../../run-checks.ts';
import { WALKTHROUGHS } from '../index.ts';
import { chainOf } from './sort-list.ts';

// The items of a list as a run shows it, [[2, 5], [8]] or [dt, du], sorted: the top level only, so the order inside an
// item, such as a permutation's, still counts.
const listItems = (s: string): string[] => {
  const inner = s.trim().replace(/^\[/, '').replace(/\]$/, '');
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of inner) {
    if (ch === '[' || ch === '(') depth++;
    if (ch === ']' || ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.sort();
};

const DIR = dirname(fileURLToPath(import.meta.url));
const WITH_ALT = WALKTHROUGHS.filter((w): w is AnyWalkthrough & { alt: NonNullable<AnyWalkthrough['alt']> } => w.alt !== undefined);
// Loaded up front: node:test defines its tests synchronously from here.
const ALTS: [AnyWalkthrough, AnyAltRun][] = await Promise.all(WITH_ALT.map(async (w) => [w, (await w.alt.load()).default] as [AnyWalkthrough, AnyAltRun]));

test('the walkthroughs moved off recursion (MAR-274 and its batches) have a solution without recursion', () => {
  assert.deepEqual(
    WITH_ALT.map((w) => [w.slug, w.alt.id]).sort(),
    [
      ['binary-tree-maximum-path-sum', 'iterative'],
      ['clone-graph', 'iterative'],
      ['combination-sum', 'iterative'],
      ['combinations', 'iterative'],
      ['construct-binary-tree-from-inorder-and-postorder-traversal', 'iterative'],
      ['construct-binary-tree-from-preorder-and-inorder-traversal', 'iterative'],
      ['construct-quad-tree', 'iterative'],
      ['convert-sorted-array-to-binary-search-tree', 'iterative'],
      ['count-complete-tree-nodes', 'iterative'],
      ['design-add-and-search-words-data-structure', 'iterative'],
      ['evaluate-division', 'iterative'],
      ['generate-parentheses', 'iterative'],
      ['invert-binary-tree', 'iterative'],
      ['letter-combinations-of-a-phone-number', 'iterative'],
      ['lowest-common-ancestor-of-a-binary-tree', 'iterative'],
      ['max-area-of-island', 'iterative'],
      ['maximum-depth-of-binary-tree', 'iterative'],
      ['minimum-absolute-difference-in-bst', 'iterative'],
      ['n-queens', 'iterative'],
      ['n-queens-ii', 'iterative'],
      ['number-of-islands', 'iterative'],
      ['pacific-atlantic-water-flow', 'iterative'],
      ['path-sum', 'iterative'],
      ['permutations', 'iterative'],
      ['powx-n', 'iterative'],
      ['same-tree', 'iterative'],
      ['sort-list', 'iterative'],
      ['subsets', 'iterative'],
      ['subsets-ii', 'iterative'],
      ['sum-root-to-leaf-numbers', 'iterative'],
      ['surrounded-regions', 'iterative'],
      ['symmetric-tree', 'iterative'],
      ['validate-binary-search-tree', 'iterative'],
      ['word-search', 'iterative'],
      ['word-search-ii', 'iterative'],
    ],
  );
});

test('every file here is the other solution of exactly one walkthrough', async () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  const loaded = ALTS.map(([, a]) => a);
  for (const f of files) {
    const a: AnyAltRun = (await import(join(DIR, f))).default;
    assert.equal(loaded.filter((x) => x === a).length, 1, `${f} is not loaded by any walkthrough's alt`);
  }
});

// A static import anywhere the site or the extension compiles would put the file into the page's first bundle. This
// checks the sources (.ts, .tsx and scripts) in both quote styles: `import … from`, `export … from` and a bare
// `import '…'`. A dynamic import('…') inside a function stays allowed: only the walkthrough's alt.load() names these files.
const STATIC = /^\s*(?:import|export)\b[^;'"]*?['"][^'"]*\/iterative\/[^'"]*['"]/m;

test('the pattern catches every form of a static import, and lets a dynamic one through', () => {
  for (const s of [
    "import alt from './iterative/sort-list.ts';",
    'import alt from "./walkthroughs/iterative/sort-list.ts";',
    "import type { X } from '../iterative/sort-list.ts';",
    "export { default } from './iterative/sort-list.ts';",
    "import './iterative/sort-list.ts';",
    "import {\n  a,\n} from './iterative/sort-list.ts';",
  ])
    assert.match(s, STATIC, s);
  assert.doesNotMatch("  alt: { load: () => import('./iterative/sort-list.ts') },", STATIC);
});

// A dynamic import outside alt.load() would start loading the file as soon as its module runs: only `load: () => import(…)`
// may name one.
const DYNAMIC = /import\(\s*['"][^'"]*\/iterative\/[^'"]*['"]\s*\)/g;
const eager = (src: string): string[] =>
  src.split('\n').filter((ln) => ln.match(DYNAMIC) && !/\bload:\s*\(\)\s*=>\s*import\(\s*['"][^'"]*\/iterative\//.test(ln));

test('a dynamic import of another solution is only the body of alt.load()', () => {
  assert.deepEqual(eager("  alt: { id: 'iterative', load: () => import('./iterative/sort-list.ts') },"), []);
  for (const s of [
    "const alt = import('./iterative/sort-list.ts');",
    "void import(\"./walkthroughs/iterative/sort-list.ts\");",
    "useEffect(() => { import('../iterative/sort-list.ts'); }, []);",
  ])
    assert.equal(eager(s).length, 1, s);
});

test('no source imports another solution statically, so it stays out of the first bundle until it is picked', () => {
  const ROOT = join(DIR, '..', '..', '..', '..', '..');
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.name === 'node_modules' || e.name.startsWith('.')
        ? []
        : e.isDirectory()
          ? sources(join(dir, e.name))
          : /\.(ts|tsx|mts|js|mjs)$/.test(e.name) && !/\.(test|spec)\./.test(e.name)
            ? [join(dir, e.name)]
            : [],
    );
  // The site (site/app, site/lib) lives in the private monorepo; this public mirror has only the extension.
  const site = [join(ROOT, 'site', 'app'), join(ROOT, 'site', 'lib')].filter((d) => existsSync(d));
  const files = [...sources(join(ROOT, 'src')), ...site.flatMap(sources)];
  if (site.length) assert.ok(files.some((f) => f.endsWith('Player.tsx')), 'the player is among the sources checked');
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    assert.doesNotMatch(src, STATIC, file);
    assert.deepEqual(eager(src), [], `${file} loads another solution outside alt.load()`);
  }
});

for (const [w, a] of ALTS) {
  const title = `${w.slug} ${w.alt?.id}`;

  test(`${title}: a label, why it works and its cost, in English and Russian`, () => {
    assert.ok(bilingual(w.alt?.label), 'label');
    assert.match(w.alt?.id ?? '', /^[a-z-]+$/, 'id');
    assert.ok(bilingual(a.complexity));
    assert.ok(howOk(a.why), 'why');
    assert.ok(a.why.en.length >= 2 && a.why.en.length <= 3, `${a.why.en.length} points on why it works`);
    for (const s of [a.complexity.en, a.complexity.ru]) assert.match(s, /O\(/, 'complexity in O-notation');
  });

  defineRunTests(title, a, { allLinesRun: false });

  test(`${title}: the run ends on a return`, () => {
    const last = a.frames().at(-1);
    assert.match(a.code[last?.line ?? -1] ?? '', /^\s*return\b/);
  });

  // A solution with calls of its own has its answer on the outermost call; one that is a single function, with no
  // call stack, says it through answer() (MAR-285).
  test(`${title}: the same answer as the walkthrough's own solution`, () => {
    const fs = a.frames();
    const got = fs.some((f) => f.calls) ? fs.at(-1)?.calls?.stack[0]?.ret : a.answer?.(fs);
    assert.ok(got !== undefined, 'no answer');
    const want = w.frames().at(-1)?.calls?.stack[0]?.ret;
    // A list LeetCode takes in any order may come in another order, never with an item more, less or changed (MAR-289).
    if (a.anyOrder) assert.deepEqual(listItems(got), listItems(want ?? ''));
    else assert.equal(got, want);
  });

  // The player keeps the caller's line lit while it waits, taking it from the step right before the call (MAR-275).
  test(`${title}: each call is made on a step of the line that calls it`, () => {
    const fs = a.frames();
    fs.forEach((f, i) => {
      const was = fs[i - 1];
      const top = f.calls?.stack.at(-1);
      if (!was || !top || was.calls?.stack.some((c) => c.id === top.id)) return;
      assert.match(a.code[was.line] ?? '', new RegExp(`\\b${top.fn}\\(`), `step ${i + 1}: ${top.fn}() starts after line ${was.line + 1}`);
    });
  });

  test(`${title}: a helper that takes a list checks it for none first`, () => {
    const split = a.code.findIndex((ln) => ln.startsWith('function split('));
    if (split >= 0) assert.match(a.code[split + 1] ?? '', /if head is none/);
  });

  test(`${title}: no function calls itself`, () => {
    let fn = '';
    for (const ln of a.code) {
      fn = /^function (\w+)\(/.exec(ln)?.[1] ?? fn;
      // A line above the first function (211's «root = new node  // WordDictionary() …») belongs to none.
      if (fn && !ln.startsWith('function')) assert.doesNotMatch(ln, new RegExp(`\\b${fn}\\(`), `${fn} calls itself: ${ln.trim()}`);
    }
  });
}

test('a list in any order: the same items in another order pass, an item more, less or reordered inside does not', () => {
  assert.deepEqual(listItems('[[], [2], [2, 5], [5]]'), listItems('[[], [2], [5], [2, 5]]'));
  assert.deepEqual(listItems('[]'), []);
  assert.notDeepEqual(listItems('[[], [2], [5]]'), listItems('[[], [2], [5], [2, 5]]'));
  assert.notDeepEqual(listItems('[[4, 5], [5, 4]]'), listItems('[[4, 5], [4, 5]]'));
  assert.notDeepEqual(listItems('[[4, 5, 6]]'), listItems('[[4, 6, 5]]'));
  assert.deepEqual(listItems('[dt, du]'), ['dt', 'du']);
});

test('chainOf follows the links from the head and marks where a chain is broken', () => {
  assert.deepEqual(chainOf([1, 3, 5, 8], [true, true, true, false]), [1, 3, 5, 8]);
  assert.deepEqual(chainOf([1, 3, 5, 8], [true, false, true, false]), [1, 3]);
  assert.deepEqual(chainOf([1, 3, 5, 8], [true, true, true, true]), [1, 3, 5, 8, 'none']);
  assert.deepEqual(chainOf([1, 3, null, 8], [true, true, true, false]), [1, 3, 'none']);
  assert.deepEqual(chainOf([], []), []);
});

test('sort-list iterative: passes of size 1 and 2 over 8 → 3 → 5 → 1, memory O(1)', () => {
  const found = ALTS.find(([w]) => w.slug === 'sort-list');
  assert.ok(found);
  const [, a] = found;
  const fs = a.frames();
  const v = (i: number, k: string) => fs[i]?.vars.find(([n]) => n === k)?.[1];
  const sizes = [...new Set(fs.map((_, i) => v(i, 'size')).filter((s) => s !== '–'))];
  assert.deepEqual(sizes, ['1', '2', '4']);
  // The first pass merges [8] with [3] and [5] with [1]; the second [3, 8] with [1, 5].
  const merges = fs.filter((f) => a.code[f.line]?.trim() === 'tail = prev' && f.calls?.stack.at(-1)?.fn === 'mergeAfter').map((f) => f.calls?.stack.at(-1)?.args);
  assert.deepEqual(merges, ['dummy, [8], [3]', '8, [5], [1]', 'dummy, [3, 8], [1, 5]']);
  // tail.next = whichever is left only links the rest: a and b keep their nodes, and the one left is not none.
  const joins = fs.map((f, i) => [f, i] as const).filter(([f]) => a.code[f.line]?.includes('tail.next = whichever'));
  assert.equal(joins.length, 3);
  for (const [f, i] of joins) {
    for (const k of ['a', 'b']) assert.equal(v(i, k), v(i - 1, k), `step ${i + 1}: ${k} changed on tail.next = …`);
    assert.ok(v(i, 'a') !== 'none' || v(i, 'b') !== 'none', `step ${i + 1}: a and b are both none`);
    assert.ok(f.view.tags.some((t: { name: string }) => t.name === 'a' || t.name === 'b'), `step ${i + 1}: the pointer to the rest is gone`);
  }
  assert.match(a.complexity.en, /Memory O\(1\)/);
  // The check follows the links of the drawn result: a cut chain or an unfilled slot fails it, even with the right values.
  const last = fs.at(-1);
  assert.ok(last);
  const broken = (change: (links: boolean[][], vals: (number | null)[][]) => void) => {
    const view = structuredClone(last.view);
    change(view.links, view.vals);
    return a.check([...fs.slice(0, -1), { ...last, view }]);
  };
  assert.deepEqual(a.check(fs), { ok: true });
  assert.equal(broken((links) => (links.at(-1)![1] = false)).ok, false, '1 → 3 | 5 → 8 passed');
  assert.equal(broken((links) => (links.at(-1)![0] = false)).ok, false, '1 | 3 → 5 → 8 passed');
  assert.equal(broken((links) => (links.at(-1)![3] = true)).ok, false, 'a link past the last node passed');
  assert.equal(broken((_, vals) => (vals.at(-1)![2] = null)).ok, false, 'an empty slot passed');
  assert.deepEqual(fs.at(-1)?.view.vals.at(-1), [1, 3, 5, 8]);
  // Every drawing stays inside the width.
  for (const fr of fs) for (const m of a.render(fr.view, 'en').matchAll(/\b(?:x|x1|x2)="(-?[\d.]+)"/g)) assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= 360, m[0]);
});

// The divide and conquer batch (MAR-285): what each solution without recursion has to show on its run.
const altOf = (slug: string): AnyAltRun => {
  const found = ALTS.find(([w]) => w.slug === slug);
  assert.ok(found, slug);
  return found[1];
};
const varOf = (f: { vars: [string, string][] } | undefined, k: string): string | undefined => f?.vars.find(([n]) => n === k)?.[1];

test('108 iterative: the nodes come in the recursion\'s order, the stack never holds more than two ranges, and no empty range is pushed', () => {
  const a = altOf('convert-sorted-array-to-binary-search-tree');
  const fs = a.frames();
  assert.deepEqual(fs.filter((f) => f.line === 6).map((f) => varOf(f, 'node')), ['0', '-7', '-2', '8', '3', '11']);
  assert.ok(Math.max(...fs.map((f) => f.view.stack.length)) <= 2);
  for (const f of fs) for (const e of f.view.stack) assert.ok(e.lo <= e.hi, `an empty range ${e.lo}..${e.hi} on the stack`);
  assert.equal(a.answer?.(fs), 'node(0)');
  assert.ok(fs.every((f) => f.calls === undefined), 'one function: no call stack');
});

test('105 iterative: 4 hangs as 7.right after 3 and 7 are popped, 5 as 1.right once the stack is empty; j only moves forward', () => {
  const a = altOf('construct-binary-tree-from-preorder-and-inorder-traversal');
  const fs = a.frames();
  const hangs = fs.filter((f) => /^\s*parent\.(left|right) = node/.test(a.code[f.line] ?? '')).map((f) => f.cap.en.split(':')[0]);
  assert.deepEqual(hangs, ['1.left = 7', '7.left = 3', '7.right = 4', '1.right = 5', '5.right = 6']);
  const pops = fs.filter((f) => f.line === 11).map((f) => varOf(f, 'parent'));
  assert.deepEqual(pops, ['3', '7', '4', '1', '5']);
  const js = fs.map((f) => Number(varOf(f, 'j'))).filter((j) => !Number.isNaN(j));
  assert.ok(js.every((j, i) => i === 0 || j >= (js[i - 1] ?? 0)), 'j moved back');
  assert.match(a.code.join('\n'), /^(?![\s\S]*\bpos\b)/, 'no map of indices');
});

test('106 iterative: postorder and inorder are read from the end; 7 hangs as 2.left after 5 and 2 are popped, 9 as 4.left', () => {
  const a = altOf('construct-binary-tree-from-inorder-and-postorder-traversal');
  const fs = a.frames();
  const hangs = fs.filter((f) => /^\s*parent\.(left|right) = node/.test(a.code[f.line] ?? '')).map((f) => f.cap.en.split(':')[0]);
  assert.deepEqual(hangs, ['4.right = 2', '2.right = 5', '2.left = 7', '4.left = 9', '9.right = 8']);
  const js = fs.map((f) => Number(varOf(f, 'j'))).filter((j) => !Number.isNaN(j));
  assert.ok(js.every((j, i) => i === 0 || j <= (js[i - 1] ?? 0)), 'j moved forward');
  assert.deepEqual(fs.filter((f) => f.line === 5).map((f) => varOf(f, 'node')), ['2', '5', '7', '9', '8']);
});

test('427 iterative: 16 leaves, then 4 squares, then the root; five joins, the first four leaves 1 become one leaf', () => {
  const a = altOf('construct-quad-tree');
  const fs = a.frames();
  const levels = [...new Set(fs.map((f) => f.view.level.length))];
  assert.deepEqual(levels.filter((n) => n === 16 || n === 4 || n === 1), [16, 4, 1]);
  const joins = fs.filter((f) => f.calls?.stack.at(-1)?.fn === 'join' && f.calls?.stack.at(-1)?.ret !== undefined && /return/.test(a.code[f.line] ?? ''));
  assert.deepEqual(
    joins.map((f) => f.calls?.stack.at(-1)?.ret),
    ['leaf 1', 'node', 'leaf 0', 'leaf 0', 'node'],
  );
  assert.equal(joins[0]?.view.dropping.length, 4);
  assert.match(fs.at(-1)?.cap.en ?? '', /9 tree nodes instead of 16 cells/);
});

test('50 iterative: one turn per bit of 13 = 1101, x squares to 2, 4, 16, 256, and result takes 2, 16 and 256', () => {
  const a = altOf('powx-n');
  const fs = a.frames();
  assert.deepEqual(fs.filter((f) => f.line === 9).map((f) => varOf(f, 'result')), ['2', '32', '8192']);
  assert.deepEqual(fs.filter((f) => f.line === 10).map((f) => varOf(f, 'x')), ['4', '16', '256', '65536']);
  assert.equal(fs.filter((f) => f.line === 8).length, 4, 'four bits');
  assert.match(a.complexity.en, /Memory O\(1\)/);
  assert.equal(fs.at(-1)?.calls?.stack[0]?.ret, String(2 ** -13));
});

// The answer labels above are only the root (node(1)) or the word node: the trees themselves are compared here, node by
// node, with each node's place and children, between the last steps of the two runs (MAR-285 review).
type BinaryNodes = Record<number, { parent: number | null; left?: number | null; right?: number | null }>;
// The drawing takes each edge from a node's parent, so a child whose parent is not the node it hangs under is marked,
// and so is a node the tree never reaches.
const binaryTree = (nodes: BinaryNodes): string => {
  const keys = Object.keys(nodes).map(Number);
  const root = keys.find((k) => nodes[k]?.parent === null);
  const seen = new Set<number>();
  const go = (k: number | null | undefined, p: number | null): string => {
    if (k === null || k === undefined) return '-';
    seen.add(k);
    const mark = nodes[k]?.parent === p ? '' : `!parent ${nodes[k]?.parent}`;
    return `(${k}${mark} ${go(nodes[k]?.left, k)} ${go(nodes[k]?.right, k)})`;
  };
  const out = go(root, null);
  const lost = keys.filter((k) => !seen.has(k));
  return lost.length ? `${out} !unreached ${lost.join(', ')}` : out;
};
type QuadNodes = { id: number; r: number; c: number; size: number; kind: string; val: number | null; kids: number[]; parent?: number | null }[];
const quadTree = (nodes: QuadNodes, root: number | undefined): string => {
  const go = (id: number | undefined): string => {
    const n = nodes.find((x) => x.id === id);
    if (!n) return '?';
    return `${n.r},${n.c},${n.size}:${n.kind === 'leaf' ? n.val : `(${n.kids.map(go).join(' ')})`}`;
  };
  return go(root);
};

test('108, 105, 106 iterative: the same tree as the recursive run, node by node', () => {
  for (const slug of [
    'convert-sorted-array-to-binary-search-tree',
    'construct-binary-tree-from-preorder-and-inorder-traversal',
    'construct-binary-tree-from-inorder-and-postorder-traversal',
  ]) {
    const w = WALKTHROUGHS.find((x) => x.slug === slug);
    assert.ok(w, slug);
    const mine = binaryTree(altOf(slug).frames().at(-1)?.view.nodes ?? {});
    assert.equal(mine, binaryTree(w.frames().at(-1)?.view.nodes ?? {}), slug);
    assert.match(mine, /^\(\d+ \(/, `${slug}: ${mine}`);
    assert.doesNotMatch(mine, /!/, `${slug}: ${mine}`);
  }
});

test('427 iterative: the same quad tree as the recursive run, with every square and leaf value', () => {
  const w = WALKTHROUGHS.find((x) => x.slug === 'construct-quad-tree');
  assert.ok(w);
  const rec: QuadNodes = w.frames().at(-1)?.view.nodes ?? [];
  const last = altOf('construct-quad-tree').frames().at(-1);
  const mine = quadTree(last?.view.nodes ?? [], last?.view.level[0]);
  assert.equal(mine, quadTree(rec, rec.find((n) => n.parent === null)?.id));
  assert.equal(mine, '0,0,4:(0,0,2:1 0,2,2:(0,2,1:0 0,3,1:1 1,2,1:1 1,3,1:1) 2,0,2:0 2,2,2:0)');
});

test('the tree comparison catches a lost child', () => {
  const nodes: BinaryNodes = { 3: { parent: null, left: 1, right: 4 }, 1: { parent: 3, left: 0, right: 2 }, 0: { parent: 1 }, 2: { parent: 1 }, 4: { parent: 3 } };
  const cut: BinaryNodes = { ...nodes, 1: { parent: 3, left: 0 } };
  assert.notEqual(binaryTree(cut), binaryTree(nodes));
});

test('the tree comparison catches a parent link that disagrees with the child links', () => {
  const nodes: BinaryNodes = { 3: { parent: null, left: 1, right: 4 }, 1: { parent: 3, left: 0, right: 2 }, 0: { parent: 1 }, 2: { parent: 1 }, 4: { parent: 3 } };
  // 2 still hangs as 1.right, but the drawing would take its edge from 3.
  const moved: BinaryNodes = { ...nodes, 2: { parent: 3 } };
  assert.match(binaryTree(moved), /!parent 3/);
  assert.notEqual(binaryTree(moved), binaryTree(nodes));
  assert.doesNotMatch(binaryTree(nodes), /!/);
  // A node no link reaches is drawn hanging nowhere.
  assert.match(binaryTree({ ...nodes, 5: { parent: 4 } }), /!unreached 5/);
});
