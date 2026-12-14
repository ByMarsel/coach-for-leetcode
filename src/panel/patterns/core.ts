// Drawing helpers and the shape every pattern card follows.

export type Text = { en: string; ru: string };
export type ContentLang = keyof Text;
export type CellState = 'new' | 'fr' | 'cur' | 'done' | 'out' | 'alt';
export type EdgeKind = 'new' | 'tree' | 'cur' | 'out' | 'alt';
export type PatternGroup = 'arrays' | 'lists' | 'graphs' | 'choices' | 'math';

export type Frame<V> = {
  // The single pseudocode line this step runs, 0-based.
  line: number;
  vars: [string, string][];
  cap: Text;
  view: V;
  // The call stack at this step, in runs whose pseudocode calls its own functions (the site draws it as a call tree).
  calls?: Calls;
};

// One call of a pseudocode function.
export type Call = {
  // Unique within the run, so two calls with the same arguments stay apart.
  id: number;
  fn: string;
  // As written in the tree: '4', 'none', '0, 6'. Arguments every call passes on unchanged (out, word, nums) are left out.
  args: string;
  // What tells calls apart when the arguments do not, such as the path a backtracking call starts from: ['path', '[1, 2]'].
  note?: [string, string];
  // What the call returns, from the step that runs its return line.
  ret?: string;
  // A call that returns nothing but saved an answer, such as a backtracking leaf.
  saved?: boolean;
};

export type Calls = {
  // Outermost call first; the last one runs this step's line.
  stack: Call[];
  // At the step where a returned value lands in the caller: what it became there, such as 'left = 1' or 'true'.
  back?: string;
};

export type CallStack = {
  enter(fn: string, args: string, note?: [string, string]): Call;
  leave(): void;
  // Set what lands in the caller; it goes to the next snapshot only.
  back(text: string): void;
  snapshot(): Calls;
};

// Keeps a run's call stack while its frames() runs; each frame takes a snapshot.
export const callStack = (): CallStack => {
  const now: Call[] = [];
  let ids = 0;
  let landed: string | undefined;
  return {
    enter(fn, args, note) {
      const call: Call = { id: ids++, fn, args };
      if (note) call.note = note;
      now.push(call);
      return call;
    },
    leave() {
      now.pop();
    },
    back(text) {
      landed = text;
    },
    snapshot() {
      const s: Calls = { stack: now.map((c) => ({ ...c })) };
      if (landed !== undefined) s.back = landed;
      landed = undefined;
      return s;
    },
  };
};

export type Steps = { en: string[]; ru: string[] };

// A real program that relies on the pattern: its name, then a sentence or two on how it uses it.
export type Use = { name: Text; text: Text };

// One worked example: the problem, its pseudocode and the run drawn step by step.
export interface Run<V> {
  example: Text;
  code: string[];
  legend: [CellState, Text][];
  frames(): Frame<V>[];
  render(view: V, lang: ContentLang): string;
  // Compares the run's answer with a brute force; used by the tests only.
  check(frames: Frame<V>[]): { ok: boolean; msg?: string };
}

// The same pattern on another shape of input, such as tree nodes instead of a grid.
export interface Variant<V> extends Run<V> {
  // Unique within its card; problems name the run they practise by it.
  id: string;
  label: Text;
  // How it differs from the card's own run, and why.
  idea?: Text;
  how?: Steps;
}

export interface Pattern<V = never> extends Run<V> {
  id: string;
  group: PatternGroup;
  order: number;
  name: Text;
  short: Text;
  recognise: Text;
  // What the trick is and why it beats brute force, in plain words: no variable names, steps or O-notation.
  idea: Text;
  how: Steps;
  uses: Use[];
  thumb(): string;
  // Names the card's own run on the switch; required once there are variants.
  label?: Text;
  variants?: AnyVariant[];
}

// One LeetCode problem run step by step on our own example, for its own page on the site.
// Only our words, our example and our pseudocode: never LeetCode's statement, examples or solutions.
export interface Walkthrough<V> extends Run<V> {
  // The problem's slug in problems.ts, which also gives its number, title, difficulty and the card's variant.
  slug: string;
  // The card the problem is practised on in problems.ts.
  pattern: string;
  // The run's name when no run on the card matches it, such as «From the centre outwards» on the two pointers card,
  // whose own run walks towards each other.
  label?: Text;
  // The problem retold in our own words, ending with our example and its answer.
  retold: Text;
  // The problem's name in Russian, for the Russian page's title next to LeetCode's own (MAR-194): «Сложение двух чисел».
  titleRu: string;
  // The trick and its cost in one sentence, for the snippet in search results (MAR-194): the site adds
  // «Step-by-step animation, code and why it works» after it. Up to 108 characters in each language (HOOK_MAX in site/lib/seo.ts).
  hook: Text;
  // Why the approach gives the right answer: two or three short points.
  why: Steps;
  // Time and memory, each with its reason.
  complexity: Text;
  // Another solution of the same problem, such as one without recursion beside a recursive one (MAR-274).
  alt?: Alt;
}

// A walkthrough's other solution: the same problem and example solved another way, with its own run, why it works and
// its cost. Its file stays out of the page's bundle: the site loads it only when the reader switches to it.
export interface AltRun<V> extends Run<V> {
  why: Steps;
  complexity: Text;
  // What a solution that is one function, with no call stack, returns, written as the walkthrough's outermost call
  // returns it ('node(0)'), for the test that both solutions give the same answer (MAR-285). A solution with calls has
  // it on its outermost call instead.
  answer?(frames: Frame<V>[]): string;
  // The answer is a list LeetCode takes in any order, and this solution builds it in another order than the
  // walkthrough's own, such as subsets round by round instead of depth first: the same-answer test compares the two
  // lists as sets (MAR-289).
  anyOrder?: boolean;
}

export type Alt = {
  // The page's address opens straight on it with #<id>: /problems/sort-list/#iterative.
  id: string;
  // Its name on the switch, beside the walkthrough's own solution.
  label: Text;
  load(): Promise<{ default: AltRun<any> }>;
};

// Cards and variants whose view type is private to their own file.
export type AnyPattern = Pattern<any>;
export type AnyVariant = Variant<any>;
export type AnyRun = Run<any>;
export type AnyWalkthrough = Walkthrough<any>;
export type AnyAltRun = AltRun<any>;

export const W = 360;
export const T = (en: string, ru: string): Text => ({ en, ru });
export const esc = (t: unknown): string => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const EDGE_KINDS: EdgeKind[] = ['new', 'tree', 'cur', 'out', 'alt'];
const defs = `<defs>${EDGE_KINDS.map(
  (k) =>
    `<marker id="arr-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path class="mk-${k}" d="M1 1L9 5L1 9z"/></marker>`,
).join('')}</defs>`;

export const svg = (h: number, body: string, label = ''): string =>
  `<svg class="anim" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}">${defs}${body}</svg>`;

// cls: 't' plain, 'ts' small secondary, 'th' bold.
export const text = (x: number, y: number, s: unknown, cls = 't', anchor = 'middle'): string =>
  `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central">${esc(s)}</text>`;

export const cell = (x: number, y: number, w: number, h: number, state: CellState, label?: unknown): string =>
  `<g class="st-${state}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>${
    label === undefined || label === null
      ? ''
      : `<text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text>`
  }</g>`;

export const node = (x: number, y: number, r: number, state: CellState, label: unknown): string =>
  `<g class="st-${state}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text></g>`;

// A line from (x1,y1) to (x2,y2) that stops r1 and r2 short of the two ends.
export const edge = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: EdgeKind = 'new',
  { r1 = 0, r2 = 0, arrow = false, curve = 0 }: { r1?: number; r2?: number; arrow?: boolean; curve?: number } = {},
): string => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const ax = x1 + ux * r1;
  const ay = y1 + uy * r1;
  const bx = x2 - ux * (r2 + (arrow ? 1 : 0));
  const by = y2 - uy * (r2 + (arrow ? 1 : 0));
  const mark = arrow ? ` marker-end="url(#arr-${kind})"` : '';
  if (!curve)
    return `<line class="ed-${kind}" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"${mark}/>`;
  const mx = (ax + bx) / 2 - uy * curve;
  const my = (ay + by) / 2 + ux * curve;
  return `<path class="ed-${kind}" fill="none" d="M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}"${mark}/>`;
};

// The label is nudged inwards near the edges so a long one like "left, right" stays inside the drawing.
export const pointer = (x: number, y: number, label: unknown): string => {
  const half = String(label).length * 3.3;
  const lx = Math.min(Math.max(x, half + 2), W - half - 2);
  return `<path class="ptr" d="M${x} ${y} l-6 9 h12z"/>${text(lx, y + 20, label, 'th sm')}`;
};

type Ptr = [number | null | undefined, string];

// A centred row of cells. Pointer names that land on one index are joined.
export const array = ({
  values,
  states = [],
  y = 28,
  w,
  gap = 6,
  h = 40,
  index = true,
  ptrs = [],
  x0,
}: {
  values: readonly unknown[];
  states?: readonly (CellState | undefined)[];
  y?: number;
  w?: number;
  gap?: number;
  h?: number;
  index?: boolean;
  ptrs?: readonly Ptr[];
  x0?: number;
}): { svg: string; X: (i: number) => number; w: number; bottom: number } => {
  const n = values.length;
  const cw = w ?? Math.min(40, Math.floor((W - 20 - (n - 1) * gap) / n));
  const total = n * cw + (n - 1) * gap;
  const start = x0 ?? (W - total) / 2;
  const X = (i: number): number => start + i * (cw + gap);
  let s = '';
  values.forEach((v, i) => {
    if (index) s += text(X(i) + cw / 2, y - 12, i, 'ts');
    s += cell(X(i), y, cw, h, states[i] ?? 'new', v);
  });
  const by = new Map<number, string[]>();
  for (const [i, name] of ptrs) {
    if (i === null || i === undefined || i < 0 || i >= n) continue;
    by.set(i, [...(by.get(i) ?? []), name]);
  }
  for (const i of [...by.keys()].sort((a, b) => a - b)) s += pointer(X(i) + cw / 2, y + h + 6, (by.get(i) ?? []).join(', '));
  return { svg: s, X, w: cw, bottom: y + h + (by.size ? 36 : 0) };
};

// A labelled row of small boxes: a queue, a stack, a result list. Items are values or [value, state].
export const row = (
  label: string,
  items: readonly (unknown | [unknown, CellState])[],
  y: number,
  { sub = '', x0 = 104, w = 30, gap = 6, state = 'fr' as CellState }: { sub?: string; x0?: number; w?: number; gap?: number; state?: CellState } = {},
): string => {
  let s = text(8, sub ? y + 8 : y + 15, label, 'th', 'start');
  if (sub) s += text(8, y + 24, sub, 'ts', 'start');
  if (!items.length) s += text(x0, y + 15, '—', 'ts', 'start');
  items.forEach((it, i) => {
    const [v, st] = Array.isArray(it) ? (it as [unknown, CellState]) : [it, state];
    s += cell(x0 + i * (w + gap), y, w, 30, st, v);
  });
  return s;
};

const KEYWORDS =
  'function|for|each|from|to|down|while|in|if|else|not|is|return|empty|set|map|add|remove|and|or|true|false|none|break|continue|of|repeat|times';
export const highlight = (line: string): string => {
  const re = new RegExp(`(//.*$)|([A-Za-z_]\\w*)(?=\\()|\\b(${KEYWORDS})\\b|\\b(\\d+)\\b`, 'g');
  let out = '';
  let last = 0;
  for (const m of line.matchAll(re)) {
    const cls = m[1] ? 'cm' : m[2] ? 'fn' : m[3] ? 'kw' : 'num';
    out += esc(line.slice(last, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
};

// '–' marks a variable the pseudocode has not assigned yet.
export const show = (v: unknown): string =>
  v === undefined || v === null
    ? '–'
    : Array.isArray(v)
      ? `[${v.join(', ')}]`
      : v instanceof Set
        ? `{${[...v].join(', ')}}`
        : String(v);

// Pointers under a row of narrow cells, where neighbours' labels would run into each other: names on one cell are
// joined, and a label that would touch the one before it drops to a second line. marks are [x of the cell's centre, name].
export const stackedPointers = (marks: readonly [number, string][], y: number): { svg: string; bottom: number } => {
  const byX = new Map<number, string[]>();
  for (const [x, name] of marks) byX.set(x, [...(byX.get(x) ?? []), name]);
  let end = -Infinity;
  let lines = 0;
  let s = '';
  for (const x of [...byX.keys()].sort((a, b) => a - b)) {
    const label = (byX.get(x) ?? []).join(', ');
    const half = label.length * 3.3;
    const lx = Math.min(Math.max(x, half + 2), W - half - 2);
    // The first line unless the label would come closer than a space to the last one there.
    const line = lx - half >= end + 10 ? 0 : 1;
    if (line === 0) end = lx + half;
    lines = Math.max(lines, line + 1);
    s += `<path class="ptr" d="M${x} ${y} l-6 9 h12z"/>${text(lx, y + 20 + line * 14, label, 'th sm')}`;
  }
  return { svg: s, bottom: y + (lines ? 36 + (lines - 1) * 14 : 0) };
};
