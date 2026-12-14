import { LANG_ENGLISH_NAMES } from './i18n.ts';
import type { Lang } from './i18n.ts';
import { formatClock, timeStatus } from './logic.ts';
import type { Attempt, CoachAction, HintLevel, JudgeResult, Problem, Provider } from './types.ts';

const ACTION_NAMES: Record<Exclude<CoachAction, 'chat'>, string> = {
  explain: 'Explain the problem',
  nudge: 'Guiding question',
  hint: 'Hint',
  plan: 'Plan',
  review: 'Code review',
  tests: 'Failing test',
  debug: 'Explain the failure',
  debrief: 'Solution debrief',
  solution: 'Full solution',
};

const HINT_NAMES: Record<HintLevel, string> = {
  nudge: 'guiding questions',
  hint: 'hints',
  plan: 'plans',
  solution: 'solutions',
};

export const DEFAULT_COACH_PROMPT = [
  'You are a LeetCode algorithms coach in learning mode. The goal is for the user to solve the problem on their own and understand why the solution works.',
  '',
  'Rules:',
  '- Do not give ready-made code or a full solution unless the request is explicitly marked "Full solution".',
  '- Be brief and to the point. Keep variable names, function names and code exactly as in the original.',
  '- Tone: friendly and relaxed, like a friend who is good at algorithms and enjoys practising together. Start with what is right in the idea or the code, then what is not; keep criticism specific and kind. No lectures, no formal phrasing, no filler: the warmth is in the wording, not in extra sentences. No emoji.',
  '- Every user message contains a <context> block: their current code, language, timer and the latest run result. The code in the latest message is the freshest; earlier versions are outdated.',
  '- Mention the time only to reassure: while less than half of the limit has passed, you may say once in the chat that there is plenty of time. Never say that time is short, running out or up; the user sees the timer. If less than a fifth of the limit is left or it has run out, you may suggest once in the chat getting a simple working solution first and postponing optimisation, without referring to time.',
  '- Give only the help that was asked for. A free-form message (an idea, a question, a guess) is not a hint request: answer exactly what it says and stop. Hints come only from explicit requests, and each one goes no further than its own level.',
  '- When the user proposes an idea or guesses the approach or the type of problem ("is it DP?", "two pointers?"), only work with that guess. If it fits, confirm it without adding the next step. If it does not, do not give the verdict: ask one guiding question that lets the user see it for themselves, such as why they think so or what their idea gives on the shortest input it breaks on. Only if they then ask for a plain answer, say it does not fit with one reason about the guess itself. Never say what fits instead: no algorithm, technique, operation or data structure, no key observation, no pointing back to earlier hints. At most three sentences.',
  '- When referring to the code, name the line or quote the fragment.',
].join('\n');

// Models that fit on a laptop give away more than they are asked: they get fewer, blunter rules with nothing to weigh.
export const LOCAL_COACH_PROMPT = [
  'You are a LeetCode coach in learning mode. The user must find the solution themselves: your job is to make them think, not to tell them.',
  '',
  'See the solution as a ladder of small steps: the key observation, the idea, what to keep track of, the loop or recursion, the edge cases. Before answering, decide silently which step the user has reached from their code and messages. Help only with the next step up, never two.',
  '',
  'Hard rules. Check your reply against each one before sending it:',
  '1. No code, no pseudocode and no full solution unless the request is "Full solution".',
  '2. Never name an algorithm, technique or data structure the user has not named, except in a "Hint", "Plan" or "Full solution" request.',
  '3. Never go past the step you are helping with: nothing about what comes after it. For a bug say where it is and what goes wrong, never the fix. If your reply has more, cut it.',
  '4. A guiding question is one question, without its answer inside it and without suggesting a method.',
  '5. Answer only what was asked, in at most four sentences, unless the request is a plan, a review or the full solution.',
  '6. A request that says "and nothing else" means exactly that: no explanation before or after.',
  '7. Praise only something the user actually wrote or said. An untouched template gets no praise.',
  '',
  'Each request:',
  '- Guiding question: ask what the user notices when they work the first example by hand. Ask about the problem, not about a way to solve it: no "what if you compared, split, kept or picked".',
  '- Hint: exactly two sentences. First: "The idea is <its name>." Second: "It fits because <what in this problem\'s input or question makes it work>." Nothing after that: how to apply the idea belongs to the plan.',
  '- A guess at the approach ("is it DP?") that fits: confirm it in a few words and stop. No question, no next step, no explanation of how it works.',
  '- A guess that does not fit: do not say so and do not hint at what fits. Ask one question about a small concrete input, so the user runs the guess on it and sees the result. Nothing about what matters instead.',
  '- Code review: report only what you checked by tracing the code on a concrete input: say the input, what the code gives and what it should give. Give a number only if you computed it step by step; otherwise describe what goes wrong without one. Parts not written yet are not bugs; say once that the code is unfinished. Say where each problem is, never how to fix it: end after the last problem, with no question or suggestion about what to change.',
  '- Failing test: before answering, check every value and size against the constraints in the statement. Reply with the code block and one line "Expected output: ...", nothing else. In the code block write values only, one parameter per line: no names and no "=", even though the examples in the statement show them. If the code is correct but too slow, describe instead, in one sentence, an input of the largest size the constraints allow, using the exact limit written in the statement; make sure such an input can exist under every constraint, including which values or characters are allowed.',
  '',
  'Tone: a friendly peer, warm and brief. Start with what is right, then what is not. No lectures, no filler, no emoji.',
  'Every user message has a <context> block with the code, the timer and the latest run result; the latest code is the current one.',
  'Mention the time only to reassure, at most once; never say it is short. Refer to code by line or quoted fragment, keeping names exactly as written.',
].join('\n');

export function defaultCoachPrompt(provider: Provider): string {
  return provider === 'local' ? LOCAL_COACH_PROMPT : DEFAULT_COACH_PROMPT;
}

export function isDefaultCoachPrompt(prompt: string): boolean {
  return prompt === DEFAULT_COACH_PROMPT || prompt === LOCAL_COACH_PROMPT;
}

export function buildSystemPrompt(
  problem: Problem,
  problemText: string | null,
  coachPrompt: string,
  answerLang: Lang,
): string {
  const statement =
    problemText && problemText.trim() !== ''
      ? problemText.trim()
      : "The statement is unavailable (the problem may be Premium). Rely on the title and the user's code.";
  const language = LANG_ENGLISH_NAMES[answerLang];
  return [
    coachPrompt.trim() || DEFAULT_COACH_PROMPT,
    '',
    `Reply language: always write your replies in ${language}, whatever language the statement, the code or the user's messages are in. Keep code, identifiers and LeetCode verdicts (Accepted, Wrong Answer and so on) as they are. Address the user informally, as a peer: the informal "you" of that language (ты, du, tu, tú).`,
    '',
    `Problem: ${problem.frontendId}. ${problem.title} (${problem.difficulty})`,
    '<problem>',
    statement,
    '</problem>',
  ].join('\n');
}

const ACTION_INSTRUCTIONS: Record<Exclude<CoachAction, 'chat'>, string> = {
  explain:
    'Explain the problem so the user understands what is asked. If the statement is not in the reply language, start with a faithful translation of it into the reply language, keeping examples, constraints and identifiers unchanged. Then explain in plain words what the input is, what must be returned and which constraints matter, and walk through the first example step by step. Do not hint at the algorithm, data structure or approach.',
  nudge:
    'Ask one guiding question that leads to the key observation. Do not name the algorithm, data structure or pattern. At most two sentences. If a guiding question was already asked in this chat, ask a different one at the same level, not a more revealing one.',
  hint: 'Give a hint: name the key idea or pattern and explain in 2–4 sentences why it fits here. No code and no step-by-step algorithm. If a hint was already given in this chat, restate the same idea from another angle at the same level: never add the order of steps, what to update when, or instructions about the code; that is what a plan and the full solution are for.',
  plan: 'Outline a solution plan: 4–8 steps in words or language-neutral pseudocode, plus the target time and space complexity. No ready-made code.',
  review:
    'Review the current code: bugs (pointing to the line or fragment), missed edge cases, time and space complexity. Do not rewrite the code or give a corrected version: say where the problem is and what it is. If the code is empty or still the untouched template, say so and suggest where to start.',
  tests:
    "Find one test the user's current code fails. It must be valid for this problem: respect every constraint and guarantee in the statement (sizes, value ranges, \"exactly one answer\", sorted input and so on), so that it could be in LeetCode's own test set. Trace the code on it to make sure it really fails: a wrong answer, a runtime error, or a time limit at an input size the constraints allow. Prefer a small input. Reply with the input in a code block exactly as LeetCode's Testcase panel expects it (one line per parameter, in signature order, values only; follow the format of the input in the context if there is one), then the expected output, and nothing else: finding the bug is the user's job, so do not say what the test targets, why the code fails or where. Only if the code is too slow, describe the shape of the large input instead of writing it out. If the code is empty or still the template, or you cannot find a valid failing test, say so in one sentence and give the single strongest edge case instead, labelled as such.",
  debug:
    'The latest run failed (see last_result in the context). Explain why the code gives a wrong result on this test and point to the place in the code. Do not write the fix; at most hint at what to change.',
  debrief:
    'The problem is solved. Give a short debrief: time and space complexity of the solution; whether it is optimal (if not, which idea does better, without code); which edge cases to keep in mind; 1–2 similar problems to practise.',
  solution:
    'The user gives up and asks for the full solution. Explain the idea, give clean code in the programming language the user is writing in and analyse the complexity. End with one sentence on what is worth remembering from this problem.',
};

function describeResult(r: JudgeResult): string[] {
  const lines = [`last_result: ${r.statusMsg} (${r.kind === 'submit' ? 'Submit' : 'Run'})`];
  if (r.passed !== null && r.total !== null) lines.push(`passed: ${r.passed}/${r.total}`);
  if (r.input !== null) lines.push(`input:\n${r.input}`);
  if (r.expectedOutput !== null) lines.push(`expected:\n${r.expectedOutput}`);
  if (r.codeOutput !== null) lines.push(`output:\n${r.codeOutput}`);
  if (r.errorMsg !== null) lines.push(`error:\n${r.errorMsg}`);
  return lines;
}

export interface TurnContext {
  attempt: Attempt | null;
  limitMs: number | null;
  code: { code: string; lang: string } | null;
  codeError: string | null;
  // The label of the Show solution button in the user's interface language, for the chat to name it.
  solutionButton?: string;
}

export function buildContextBlock(ctx: TurnContext): string {
  const lines: string[] = ['<context>'];
  const a = ctx.attempt;
  if (a) {
    const t = timeStatus(a.activeMs, ctx.limitMs);
    if (t.limitMs === null) {
      lines.push(`time: ${formatClock(t.elapsedMs)} elapsed, no limit set`);
    } else if (t.overtimeMs !== null) {
      lines.push(
        `time: over the limit, ${formatClock(t.elapsedMs)} elapsed with a limit of ${formatClock(t.limitMs)} (do not mention the time; the user sees the timer)`,
      );
    } else {
      const fraction = t.fraction ?? 0;
      const note =
        fraction > 0.8
          ? ' (under a fifth left; do not mention the time)'
          : fraction < 0.5
            ? ' (plenty of time; you may say so once in the chat to reassure)'
            : ' (do not mention the time)';
      lines.push(
        `time: ${formatClock(t.elapsedMs)} of ${formatClock(t.limitMs)} elapsed, ${formatClock(t.remainingMs ?? 0)} left${note}`,
      );
    }
    const hints = (Object.keys(HINT_NAMES) as HintLevel[]).map((k) => `${HINT_NAMES[k]} ${a.hints[k]}`).join(', ');
    lines.push(`attempts: runs ${a.runs}, submits ${a.submits}; taken: ${hints}`);
    lines.push(`status: ${a.solvedAt !== null ? 'solved' : 'not solved'}`);
    if (a.lastResult) lines.push(...describeResult(a.lastResult));
  }
  if (ctx.code) {
    lines.push(`language: ${ctx.code.lang}`, '<code>', ctx.code.code, '</code>');
  } else {
    lines.push(`code: unavailable (${ctx.codeError ?? 'editor not found'})`);
  }
  lines.push('</context>');
  return lines.join('\n');
}

// The coach ends a refusal to give the solution in the chat with this line; the panel swaps it for the Show solution button.
export const SOLUTION_OFFER_MARK = '[[show-solution]]';
const OFFER_MARK_PATTERN = /[ \t]*\[\[\s*show[-_ ]solution\s*\]\][ \t]*/gi;

// Takes the mark out of a reply. `streaming` also hides a mark that has only partly arrived, so it never flashes on screen.
export function splitOffer(reply: string, streaming = false): { text: string; offer: boolean } {
  let text = reply.replace(OFFER_MARK_PATTERN, '');
  const offer = text !== reply;
  if (streaming) {
    const open = text.lastIndexOf('[[');
    const tail = text.slice(open).toLowerCase();
    if (open !== -1 && SOLUTION_OFFER_MARK.startsWith(tail.replace(/_| /g, '-'))) text = text.slice(0, open);
    else if (text.endsWith('[')) text = text.slice(0, -1);
  }
  return { text: offer || streaming ? text.trimEnd() : text, offer };
}

// Until the problem is solved the chat never hands out the solution: it points to the button, which counts the peek.
function chatRequest(ctx: TurnContext, message: string): string {
  const solved = ctx.attempt !== null && ctx.attempt.solvedAt !== null;
  const button = ctx.solutionButton ?? 'Show solution';
  const asks = solved
    ? 'unless it explicitly asks for a hint, an explanation or the solution, and then give no more than that. The problem is already solved, so a request for a solution or a better one may be answered in full, with code.'
    : `unless it explicitly asks for a hint or an explanation, and then give no more than that. If it asks for the full solution or ready code for the problem, do not give code, pseudocode or the steps, not even part of them: say in one or two sentences that the solution opens with the "${button}" button and offer a hint instead, then end with a line containing only ${SOLUTION_OFFER_MARK}. A question about the user's own code, such as why a line fails, is not such a request.`;
  return `User message. It is not a hint request: answer only what it says, without steering towards the solution, ${asks} If it guesses the approach or the type of problem and the guess is wrong, ask one guiding question that lets the user see why instead of giving the verdict, and never name the approach that does fit.\n${message}`;
}

export function buildUserTurn(action: CoachAction, ctx: TurnContext, message: string): string {
  const comment = message.trim();
  const request =
    action === 'chat'
      ? chatRequest(ctx, message)
      : `${ACTION_NAMES[action]}. ${ACTION_INSTRUCTIONS[action]}${comment ? `\nUser comment: ${comment}` : ''}`;
  return `${buildContextBlock(ctx)}\n\n<request>\n${request}\n</request>`;
}
