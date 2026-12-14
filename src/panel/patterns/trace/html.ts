// The extension's Patterns tab draws a run's trace as HTML strings: the pseudocode with its levels of calls, the
// state, and the history as steps or as the call tree. The same rules as the site's player (site/app/Player.tsx),
// on the same shared helpers, so the tab shows what the site shows (MAR-319).
import { esc, highlight } from '../core.ts';
import type { ContentLang, Frame } from '../core.ts';
import { hasCalls } from './calls.ts';
import type { TreeRow } from './calls.ts';
import { callDepths, levelClass, lineLevels, mostBars } from './depth.ts';
import type { Depth } from './depth.ts';
import { callMove, conditionResult, lineAction, sourceLine } from './history.ts';
import type { HistoryRow } from './history.ts';
import { ACTIONS, TRACE } from './texts.ts';

type Frames = readonly Frame<unknown>[];
type Code = readonly string[];

// What a run's trace needs besides the step: whether it records calls, each step's level, and the widest bar gutter.
export type Trace = { recursive: boolean; depths: readonly (Depth | undefined)[]; bars: number };

// The pattern cards have no condensed runs (those are walkthroughs only), so every recursive card gets its levels.
export function traceOf(frames: Frames): Trace {
  const recursive = hasCalls(frames);
  const depths = recursive ? callDepths(frames) : [];
  return { recursive, depths, bars: mostBars(frames, depths) };
}

export const pad2 = (n: number): string => String(n).padStart(2, '0');

// One line of the pseudocode at a step: its classes and what is inside it.
export type Line = { cls: string; html: string };

export function codeLine(code: Code, frames: Frames, trace: Trace, step: number, n: number, lang: ContentLang): Line {
  const fr = frames[step];
  const depth = trace.depths[step];
  const cur = fr?.line === n;
  const levels = lineLevels(depth, n, cur);
  const top = levels.at(-1);
  const waiting = cur ? levels.slice(0, -1) : levels;
  // The step a call returned to its caller has ↩ for its line number (MAR-267), in the colour of its level.
  const back = cur && trace.recursive && callMove(code, frames, step) === 'back';
  let cls = 'pt-ln';
  if (cur) cls += ' pt-hl';
  if (top !== undefined) cls += ` pt-lv ${levelClass(top)}${cur ? '' : ' pt-wait'}`;
  let html = '';
  // the cursor's own bar moves with the cursor
  if (waiting.length) html += `<span class="pt-bars" aria-hidden="true">${waiting.map((l) => `<i class="${levelClass(l)}"></i>`).join('')}</span>`;
  html += `<span class="pt-no">${back ? `<i aria-label="${esc(TRACE.backTo[lang])}">↩</i>` : n + 1}</span>`;
  html += highlight(code[n] ?? '');
  if (top !== undefined && !cur)
    html += `<span class="pt-depth${top === 0 ? ' pt-top' : ''}" title="${esc(`${TRACE.depth[lang]} ${top}`)}">${top === 0 ? esc(TRACE.top[lang]) : top}</span>`;
  return { cls, html };
}

// The box that glides to the lit line, carrying its level's colour, bar and number.
export function cursor(frames: Frames, trace: Trace, step: number): Line {
  const depth = trace.depths[step];
  if (!depth) return { cls: 'pt-cursor', html: '' };
  // its bar stands after those of the levels waiting on the same line
  const at = depth.waits.get(frames[step]?.line ?? -1)?.length ?? 0;
  let html = `<i class="pt-cursor-bar" style="--at: ${at}"></i>`;
  if (depth.level > 0) html += `<span class="pt-depth">${depth.level}</span>`;
  return { cls: `pt-cursor ${levelClass(depth.level)}`, html };
}

// Whether a step's line tests a condition, such as `if i == len(digits):`.
const checks = (code: Code, frames: Frames, step: number): boolean => {
  const kind = lineAction(sourceLine(code, frames[step]?.line ?? -1)).kind;
  return kind === 'compare' || kind === 'check';
};

// What a step's line did, such as «compare lo <= hi → true» or «return best».
function action(code: Code, frames: Frames, step: number, lang: ContentLang): string {
  const a = lineAction(sourceLine(code, frames[step]?.line ?? -1));
  const result = conditionResult(code, frames, step);
  let s = '<span class="pt-act">';
  if (a.kind !== 'step') s += `<b>${esc(ACTIONS[a.kind][lang])}</b>`;
  if (a.code) s += `<span>${esc(a.code)}</span>`;
  if (result !== undefined) s += `<i>→ ${result}</i>`;
  return `${s}</span>`;
}

// The step a call returned to its caller (MAR-267): «↩ back to pickLetter("38", 1, path, results)».
function backTo(frames: Frames, step: number, lang: ContentLang): string {
  const to = frames[step]?.calls?.stack.at(-1);
  return `<span class="pt-act pt-act-back"><b><i aria-hidden="true">↩</i> ${esc(TRACE.backTo[lang])}</b>${to ? `<span>${esc(`${to.fn}(${to.args})`)}</span>` : ''}</span>`;
}

// One row of the history: the step's number, the variables it changed, and what its line did when that says more.
// A row stays the same once shown, so the tab only adds and drops rows as the run moves.
export function historyRow(code: Code, frames: Frames, trace: Trace, r: HistoryRow, lang: ContentLang): Line {
  const move = trace.recursive ? callMove(code, frames, r.step) : undefined;
  const lv = trace.depths[r.step]?.level;
  let diff = move === 'back' ? backTo(frames, r.step, lang) : '';
  diff += r.changed.map(([k, v]) => `<span>${esc(k)} = ${esc(v)}</span>`).join('');
  if (move !== 'back' && (!r.changed.length || (move === 'enter' && checks(code, frames, r.step)))) diff += action(code, frames, r.step, lang);
  return {
    cls: lv === undefined ? '' : `pt-lv ${levelClass(lv)}`,
    html: `<button type="button" data-step="${r.step}"><span class="pt-no">${pad2(r.step + 1)}</span><span class="pt-diff">${diff}</span></button>`,
  };
}

// One row of the call tree: a call with what came of it, or a returned value landing in the caller.
export function treeRow(r: TreeRow, lang: ContentLang): string {
  let text: string;
  if (r.kind === 'back') text = `<span class="pt-back"><i aria-hidden="true">↩</i> ${esc(r.text)}</span>`;
  else {
    const { call, state } = r;
    text = `<span class="pt-call"><b>${esc(call.fn)}</b>(${esc(call.args)})</span>`;
    if (call.note) text += `<span class="pt-note"><span class="pt-note-key">${esc(call.note[0])}=</span>${esc(call.note[1])}</span>`;
    if (call.ret !== undefined) text += `<span class="pt-ret">→ ${esc(call.ret)}</span>`;
    else if (call.saved) text += `<span class="pt-ret pt-saved">${esc(TRACE.callSaved[lang])}</span>`;
    else if (state !== 'run') text += `<span class="pt-ret pt-quiet">${esc((state === 'wait' ? TRACE.callWaits : TRACE.callDone)[lang])}</span>`;
  }
  const done = r.kind === 'call' && r.state === 'done';
  const levels = '<span class="pt-lvl" aria-hidden="true"></span>'.repeat(r.depth);
  return `<button type="button" data-step="${r.step}"${done ? ' class="pt-done"' : ''}>${levels}${text}<span class="pt-at"><span class="pt-at-word">${esc(TRACE.step[lang])} </span>${pad2(r.step + 1)}</span></button>`;
}
