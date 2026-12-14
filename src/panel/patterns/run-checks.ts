// The checks every run shares: a pattern card, its variants and the problem walkthroughs. Test files call defineRunTests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnyRun, Call, CellState, Steps } from './core.ts';

const STATES: CellState[] = ['new', 'fr', 'cur', 'done', 'out', 'alt'];
const LEAK = /undefined|NaN|\[object/;
export const bilingual = (t: { en?: unknown; ru?: unknown } | undefined): boolean =>
  typeof t?.en === 'string' && t.en.trim() !== '' && typeof t?.ru === 'string' && t.ru.trim() !== '';

export const howOk = (how: Steps): boolean => how.en.length > 0 && how.en.length === how.ru.length && [...how.en, ...how.ru].every((x) => x.trim() !== '');

// A variable name as a whole word of the pseudocode; names like `s[left]` hold brackets, so \b alone does not do.
const escape = (s: string): string => s.replace(/[.*+?^$|()[\]{}\\]/g, '\\$&');
const named = (k: string): RegExp => new RegExp(`(?<!\\w)${escape(k)}(?!\\w)`);

export type RunTestOptions = {
  // A card's example is picked to run every line of its pseudocode. A walkthrough's example is picked for the problem,
  // so a branch it never takes (`return false` for a palindrome, a skip on one side) may stay dark.
  allLinesRun?: boolean;
};

export function defineRunTests(title: string, p: AnyRun, { allLinesRun = true }: RunTestOptions = {}): void {
  test(`${title}: example and legend in English and Russian`, () => {
    assert.ok(bilingual(p.example), 'example');
    assert.ok(p.legend.length > 0, 'legend');
    for (const [state, label] of p.legend) {
      assert.ok(STATES.includes(state), state);
      assert.ok(bilingual(label), 'legend label');
    }
  });

  test(`${title}: every step shows one real line and every pseudocode variable`, () => {
    const frames = p.frames();
    assert.ok(frames.length > 0);
    const code = p.code.join('\n');
    const names = frames[0]?.vars.map(([k]) => k).join();
    frames.forEach((fr, i) => {
      const at = `step ${i + 1}`;
      assert.ok(Number.isInteger(fr.line) && fr.line >= 0 && fr.line < p.code.length, `${at}: line ${fr.line}`);
      assert.ok(bilingual(fr.cap), `${at}: caption`);
      assert.equal(fr.vars.map(([k]) => k).join(), names, `${at}: variables differ from step 1`);
      for (const [k, v] of fr.vars) {
        assert.match(code, named(k), `${at}: ${k} is not in the pseudocode`);
        assert.ok(typeof v === 'string' && !LEAK.test(v), `${at}: ${k} = ${v}`);
      }
    });
    const lines = new Set(frames.map((fr) => fr.line));
    // A call starts on the first line of its body (MAR-267), so a `function` line runs no step of its own.
    p.code.forEach((ln, i) => {
      if (allLinesRun && i > 0 && ln.trim() && !/^\s*function\s/.test(ln)) assert.ok(lines.has(i), `line ${i + 1} never runs: ${ln.trim()}`);
    });
  });

  test(`${title}: every step draws in both languages`, () => {
    for (const fr of p.frames())
      for (const lang of ['en', 'ru'] as const) {
        const out = p.render(fr.view, lang);
        assert.ok(out.startsWith('<svg'), lang);
        assert.doesNotMatch(out, LEAK, lang);
        for (const m of out.matchAll(/class="st-(\w+)/g)) assert.ok(STATES.includes(m[1] as CellState), `state ${m[1]}`);
      }
  });

  test(`${title}: the run's answer matches a brute force`, () => {
    const r = p.check(p.frames());
    assert.ok(r.ok, r.msg ?? 'the answer differs from the brute force');
  });

  test(`${title}: the call stack follows the pseudocode`, () => checkCalls(p));
}

// The pseudocode function each line belongs to: the nearest «function name(» at or above it.
const owners = (code: readonly string[]): (string | null)[] => {
  let fn: string | null = null;
  return code.map((ln) => (fn = /^function (\w+)\(/.exec(ln)?.[1] ?? fn));
};

// A run whose pseudocode calls one of its own functions records the call stack on every step, and that stack
// has to agree with the code: the running call owns the step's line, a new call starts inside a function that
// calls it, a value comes back to the caller exactly when the call that returned had one, and only on a return line.
function checkCalls(p: AnyRun): void {
  const fns = new Set(owners(p.code).filter((f): f is string => f !== null));
  const recursive = p.code.some((ln) => !ln.startsWith('function') && [...fns].some((fn) => new RegExp(`\\b${fn}\\(`).test(ln)));
  const frames = p.frames();
  // union-find calls find in a loop, not in itself: no tree there.
  const loopOnly = p.code.includes('function find(x):');
  if (!recursive || loopOnly) {
    assert.ok(frames.every((fr) => fr.calls === undefined), 'calls on a run without its own calls');
    return;
  }
  const own = owners(p.code);
  const seen = new Set<number>();
  let prev: Call[] = [];
  frames.forEach((fr, i) => {
    const at = `step ${i + 1}`;
    const stack = fr.calls?.stack;
    assert.ok(stack && stack.length > 0, `${at}: no call stack`);
    const top = stack.at(-1) as Call;
    assert.equal(top.fn, own[fr.line], `${at}: line ${fr.line + 1} is not in ${top.fn}()`);
    for (const c of stack) {
      assert.ok(fns.has(c.fn), `${at}: ${c.fn} is not a pseudocode function`);
      assert.doesNotMatch(`${c.args} ${c.ret ?? ''} ${c.note?.join(' ') ?? ''}`, LEAK, `${at}: ${c.fn}`);
    }
    let same = 0;
    while (same < stack.length && same < prev.length && stack[same]?.id === prev[same]?.id) same++;
    const started = stack.slice(same);
    const ended = prev.slice(same);
    if (i === 0) assert.equal(stack.length, 1, 'the run starts inside one call');
    else if (started.length) {
      assert.equal(started.length, 1, `${at}: two calls start at once`);
      const fn = started[0]?.fn ?? '';
      const callsIt = (ln: string): boolean => new RegExp(`\\b${fn}\\(`).test(ln);
      if (same === 0) {
        // A class driven by a sequence of calls from outside (addWord, then search): the next outside call starts
        // once the last one is over, and only a function the pseudocode never calls itself is called from outside.
        assert.ok(
          !p.code.some((ln) => !ln.startsWith('function') && callsIt(ln)),
          `${at}: ${fn}() starts as a new outermost call, but the pseudocode calls it itself`,
        );
      } else {
        const caller = stack[same - 1]?.fn;
        const body = p.code.filter((ln, n) => own[n] === caller && !ln.startsWith('function'));
        assert.ok(body.some(callsIt), `${at}: ${fn}() starts inside ${caller ?? 'nothing'}(), which never calls it`);
      }
    }
    for (const c of started) {
      assert.ok(!seen.has(c.id), `${at}: call id ${c.id} is used twice`);
      seen.add(c.id);
    }
    // An outermost call that returned has no caller in the pseudocode for its value to land in.
    const returned = same > 0 ? ended[0] : undefined;
    assert.equal(fr.calls?.back !== undefined, returned?.ret !== undefined, `${at}: a value lands in the caller only when the call returned one`);
    stack.forEach((c, d) => {
      const before = prev[d]?.id === c.id ? prev[d] : undefined;
      if (c.ret !== undefined && before?.ret === undefined)
        assert.match(p.code[fr.line] ?? '', /\breturn\b/, `${at}: ${c.fn}() returns ${c.ret} on a line without return`);
    });
    prev = stack;
  });
}
