// The state history beside the pseudocode: one row per step already shown, with only the variables that step changed.
import type { Frame } from '../core.ts';

export type HistoryRow = { step: number; changed: [string, string][] };

// Rows for steps 0..upto. The first step lists every variable; a step that changed nothing has an empty list.
export function stateHistory(frames: readonly Frame<unknown>[], upto: number): HistoryRow[] {
  const rows: HistoryRow[] = [];
  let before = new Map<string, string>();
  const last = Math.min(upto, frames.length - 1);
  for (let step = 0; step <= last; step++) {
    const vars = frames[step]?.vars ?? [];
    rows.push({ step, changed: vars.filter(([k, v]) => before.get(k) !== v) });
    before = new Map(vars);
  }
  return rows;
}

// A step's pseudocode line, with the lines a long condition goes on to (MAR-336): `if i > 0 and dp[i - 1][j]` on one
// line and `and a[i - 1] == c[i + j - 1]:` under it are one condition, and its outcome is the outcome of both.
export function sourceLine(code: readonly string[], line: number): string {
  const strip = (s: string) => s.replace(/\s*\/\/.*$/, '');
  const first = code[line] ?? '';
  if (!/^\s*(?:else if|if|while)\b/.test(first) || /:(?:\s+\S.*)?$/.test(strip(first).trimEnd())) return first;
  const parts = [strip(first).trimEnd()];
  for (let i = line + 1; i < code.length; i++) {
    const next = strip(code[i]!).trim();
    parts.push(next);
    if (next.endsWith(':')) break;
  }
  return parts.join(' ');
}

// What a step that changed no variable did, read off its pseudocode line: a verb and the rest of the line.
export type ActionKind = 'compare' | 'check' | 'return' | 'call' | 'loop' | 'else' | 'assign' | 'swap' | 'break' | 'continue' | 'step';
export type LineAction = { kind: ActionKind; code: string };

// A condition with one of these is a comparison; any other one (in, is none, is land, a call) is a check.
const COMPARES = /[<>]=?|==|!=/;
// Functions the pseudocode uses as plain maths; any other call is the run's own function.
const BUILTINS = new Set(['max', 'min', 'len', 'abs', 'sum']);

export function lineAction(src: string): LineAction {
  const ln = src.replace(/\s*\/\/.*$/, '').trim();
  let m: RegExpMatchArray | null;
  // `if used[i]: continue` keeps only the condition.
  if ((m = ln.match(/^(?:else if|if|while)\s+(.*?)(?::\s.*|:)?$/))) return { kind: COMPARES.test(m[1]!) ? 'compare' : 'check', code: m[1]! };
  if (/^else:?$/.test(ln)) return { kind: 'else', code: '' };
  if ((m = ln.match(/^return\b\s*(.*)$/))) return { kind: 'return', code: m[1]! };
  if ((m = ln.match(/^(?:for|repeat)\s+(.*?):?$/))) return { kind: 'loop', code: m[1]! };
  if (ln === 'break' || ln === 'continue') return { kind: ln, code: '' };
  if ((m = ln.match(/^swap\s+(.*)$/))) return { kind: 'swap', code: m[1]! };
  if (/^[\w.]+\(.*\)$/.test(ln)) return { kind: 'call', code: ln };
  // `left = maxDepth(node.left)` changes nothing yet: the step goes down into the call, the value comes back later.
  if ((m = ln.match(/^[^=<>!]+?\s=\s(([\w.]+)\(.*\))$/)) && !BUILTINS.has(m[2]!)) return { kind: 'call', code: m[1]! };
  if (/^[^=<>!]+?\s=\s/.test(ln)) return { kind: 'assign', code: ln };
  return { kind: 'step', code: ln };
}

const indent = (s: string) => s.length - s.trimStart().length;

// Whether the condition on this step's line held, read off where the run went next: into the block under
// the line means true, anywhere else false. Unknown on the last step and when the condition calls one of the
// run's own functions (a `function name(` line of its pseudocode), because then the next step is inside that
// call. A helper the pseudocode only uses, such as `isLetterOrDigit(c)`, runs no steps of its own.
// An inline `if x: stmt` is read off its statement (inlineResult).
export function conditionResult(code: readonly string[], frames: readonly Frame<unknown>[], step: number): boolean | undefined {
  const at = frames[step]?.line;
  const next = frames[step + 1]?.line;
  const src = at === undefined ? undefined : code[at];
  if (at === undefined || next === undefined || src === undefined) return undefined;
  const a = lineAction(sourceLine(code, at));
  if (a.kind !== 'compare' && a.kind !== 'check') return undefined;
  const own = new Set(code.map((ln) => /^\s*function\s+(\w+)\(/.exec(ln)?.[1]).filter((n) => n !== undefined));
  for (const [, name] of a.code.matchAll(/([\w.]+)\(/g)) if (own.has(name!)) return undefined;
  const inline = /^\s*(?:else if|if|while)\b.*?:\s*(\S.*)$/.exec(src.replace(/\s*\/\/.*$/, ''))?.[1];
  if (inline !== undefined) return inlineResult(inline, frames, step);
  // A block that was skipped can end the call: the next step is then back in the caller, on a line of its own
  // that may sit under the same `if` in the caller's copy of the code (MAR-267).
  if (returned(frames, step + 1)) return false;
  let end = at;
  while (end + 1 < code.length && indent(code[end + 1]!) > indent(src)) end++;
  return next > at && next <= end;
}

// An inline `if x: stmt`. The runs draw its step whether or not the statement ran and often go on to the next line
// either way, so the next line alone says little (MAR-336):
// - a statement that sets variables the run shows (`if load + w > mid: need = need + 1; load = 0`) ran when one of
//   them changed on this step, or on the next one when the run draws the statement as a step of its own on the same
//   line; when none changed, the statement may still have run (adding a 0), so the outcome is unknown;
// - `return` ran when the call is over on the next step, and did not when the run goes on to the next line;
//   anywhere else (a run that keeps no call stack) is unknown;
// - `continue`/`break` ran when the run did not go on to the next line; when it did, the run may have skipped
//   the loop's own line, so the outcome is unknown;
// - any other statement (a call, a push) runs on the same line either way: unknown.
function inlineResult(stmt: string, frames: readonly Frame<unknown>[], step: number): boolean | undefined {
  const at = frames[step]!.line;
  const next = frames[step + 1]!.line;
  const parts = stmt.split(';').map((x) => x.trim());
  const shown = new Set(frames[step]!.vars.map(([k]) => k));
  const set = parts.flatMap((x) => /^([A-Za-z_]\w*)[\w.[\]]*\s*=(?!=)/.exec(x)?.[1] ?? []).filter((k) => shown.has(k));
  if (set.length) {
    const differ = (a: number, b: number) => {
      const was = new Map(frames[a]!.vars);
      const now = new Map(frames[b]!.vars);
      return set.some((k) => was.get(k) !== now.get(k));
    };
    // Unchanged says nothing: `sum = sum + a[i]` with a 0 in a[i] ran and left sum as it was.
    return (step > 0 && differ(step - 1, step)) || (next === at && differ(step, step + 1)) ? true : undefined;
  }
  const jump = parts.find((x) => /^(?:return|continue|break)\b/.test(x));
  if (jump?.startsWith('return')) return returned(frames, step + 1) ? true : next === at + 1 ? false : undefined;
  if (jump) return next !== at + 1 ? true : undefined;
  return undefined;
}

// Whether the call that ran the step before this one is gone from the stack: it has returned.
function returned(frames: readonly Frame<unknown>[], step: number): boolean {
  const left = frames[step - 1]?.calls?.stack.at(-1);
  const now = frames[step]?.calls?.stack;
  return left !== undefined && now !== undefined && !now.some((c) => c.id === left.id);
}

// How a step moves between the run's calls (MAR-267). enter: its line is the first one of a call that was not
// on the stack a step ago, or of the outermost call on the first step. back: the call that ran the step before
// has returned and the run is on the caller's line that made it. A condensed run that passes the call line by
// (N-Queens returns straight to its last line) is neither. A step that does both (a condensed run leaves one call
// and starts the next) counts as enter.
export type CallMove = 'enter' | 'back';

// Walkthroughs that pass a whole subtree of calls in one step, so a step can return and start the next call at once.
// The owner kept them as they are for now (MAR-267): the player marks no entry or return in them.
export const CONDENSED_CALLS: ReadonlySet<string> = new Set(['n-queens', 'n-queens-ii', 'construct-quad-tree']);

export function callMove(code: readonly string[], frames: readonly Frame<unknown>[], step: number): CallMove | undefined {
  const now = frames[step]?.calls?.stack;
  const top = now?.at(-1);
  if (!now || !top) return undefined;
  if (step === 0) return 'enter';
  const was = frames[step - 1]?.calls?.stack;
  if (!was) return undefined;
  if (!was.some((c) => c.id === top.id)) return 'enter';
  const fn = was.at(-1)?.fn;
  if (fn && returned(frames, step) && (code[frames[step]?.line ?? -1] ?? '').includes(`${fn}(`)) return 'back';
  return undefined;
}
