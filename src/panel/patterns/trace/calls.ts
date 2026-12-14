// The call tree beside the pseudocode: one row per call made so far, nested under its caller,
// and one row for each returned value at the step it lands back in the caller.
import type { Call, Frame } from '../core.ts';

// run: the call running this step's line; wait: a caller waiting for a call below it; done: returned.
export type CallRow = { kind: 'call'; step: number; depth: number; call: Call; state: 'run' | 'wait' | 'done' };
// Sits at the depth of the call that returned, right after its subtree.
export type BackRow = { kind: 'back'; step: number; depth: number; text: string };
export type TreeRow = CallRow | BackRow;

// rows for steps 0..upto; current: the row of step upto (the call running it, or the value landing in it).
export type CallTree = { rows: TreeRow[]; current: number | null };

// Only runs whose pseudocode calls its own functions record their calls, and then on every step.
export const hasCalls = (frames: readonly Frame<unknown>[]): boolean => frames.length > 0 && frames.every((f) => f.calls);

export function callTree(frames: readonly Frame<unknown>[], upto: number): CallTree {
  const rows: TreeRow[] = [];
  const open: CallRow[] = [];
  let current: TreeRow | null = null;
  const last = Math.min(upto, frames.length - 1);
  for (let step = 0; step <= last; step++) {
    const calls = frames[step]?.calls;
    const stack = calls?.stack ?? [];
    let same = 0;
    while (same < stack.length && same < open.length && open[same]?.call.id === stack[same]?.id) same++;
    for (const row of open.splice(same)) row.state = 'done';
    // A call still on the stack may have set its return value since.
    open.forEach((row, d) => (row.call = stack[d] ?? row.call));
    current = null;
    if (calls?.back !== undefined) {
      current = { kind: 'back', step, depth: stack.length, text: calls.back };
      rows.push(current);
    }
    for (let d = same; d < stack.length; d++) {
      const row: CallRow = { kind: 'call', step, depth: d, call: stack[d] as Call, state: 'run' };
      rows.push(row);
      open.push(row);
    }
    open.forEach((row, d) => (row.state = d === open.length - 1 ? 'run' : 'wait'));
    current ??= open.at(-1) ?? null;
  }
  return { rows, current: current ? rows.indexOf(current) : null };
}
