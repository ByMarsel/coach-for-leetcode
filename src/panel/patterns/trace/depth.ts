// How deep in its calls a recursive run is at each step (MAR-275), for the player to colour the code screen by level:
// the call running the step is the cursor, and each caller waiting for a call below it keeps its call line lit.
import type { Frame } from '../core.ts';

// level: how many calls deep the step runs, 0 for the outermost call. waits: the call lines where a caller waits for
// the call below it, each with the levels waiting there, outermost first (a recursion on one line has several).
export type Depth = { level: number; waits: ReadonlyMap<number, readonly number[]> };

// How many level colours the screen has; a deeper level takes them again from the first.
export const LEVEL_COLORS = 4;

// One entry per step; undefined where the run records no calls.
export function callDepths(frames: readonly Frame<unknown>[]): (Depth | undefined)[] {
  // The line each call was made from: the step right before its first one.
  const from = new Map<number, number>();
  return frames.map((f, k) => {
    const stack = f.calls?.stack;
    if (!stack?.length) return undefined;
    const was = frames[k - 1];
    for (const c of stack) if (was && !from.has(c.id) && !was.calls?.stack.some((w) => w.id === c.id)) from.set(c.id, was.line);
    const waits = new Map<number, number[]>();
    for (let d = 0; d + 1 < stack.length; d++) {
      const line = from.get(stack[d + 1]!.id);
      if (line !== undefined) waits.set(line, [...(waits.get(line) ?? []), d]);
    }
    return { level: stack.length - 1, waits };
  });
}

// The levels lit on one line of code: those waiting there, then the cursor's if the step runs this line.
export function lineLevels(depth: Depth | undefined, line: number, current: boolean): number[] {
  if (!depth) return [];
  const waits = depth.waits.get(line) ?? [];
  return current ? [...waits, depth.level] : [...waits];
}

// The class that gives an element its level colour as --lvl.
export const levelClass = (level: number): string => `lv-${level % LEVEL_COLORS}`;

// The most bars any line of the run has at once, so the code screen keeps a gutter that wide for them.
export function mostBars(frames: readonly Frame<unknown>[], depths: readonly (Depth | undefined)[]): number {
  let most = 0;
  depths.forEach((d, k) => {
    if (!d) return;
    const line = frames[k]?.line;
    for (const [l, v] of d.waits) most = Math.max(most, v.length + (l === line ? 1 : 0));
    most = Math.max(most, 1);
  });
  return most;
}
