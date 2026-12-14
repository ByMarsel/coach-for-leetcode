// 990. Satisfiability of Equality Equations, on our own four equations: the first pass merges the letters of every
// «==», the second checks every «!=» against the groups. c != a comes before b == c in the list, so checking it
// on the spot would pass it; once all the equalities are in, c and a share the root a and the answer is false.
import { T, row, svg } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { findLines, forest, traceFind } from './union-find-forest.ts';
import type { Forest } from './union-find-forest.ts';

const EQUATIONS = ['a==b', 'd!=b', 'c!=a', 'b==c'];
const LETTERS = [...new Set(EQUATIONS.flatMap((e) => [e[0] ?? '', e[3] ?? '']))].sort();
const at = (ch: string): number => LETTERS.indexOf(ch);
const CODE = [
  'function equationsPossible(equations):',
  '    parent = {a: a, b: b, ..., z: z}',
  '    for (u, op, v) in equations:',
  '        if op is "==":',
  '            rootU = find(u)',
  '            rootV = find(v)',
  '            if rootU is not rootV:',
  '                parent[rootV] = rootU',
  '    for (u, op, v) in equations:',
  '        if op is "!=":',
  '            rootU = find(u)',
  '            rootV = find(v)',
  '            if rootU == rootV:',
  '                return false',
  '    return true',
  '',
  'function find(x):',
  '    while parent[x] is not x:',
  '        x = parent[x]',
  '    return x',
];
const FIND = findLines(CODE);
const quoted = EQUATIONS.map((e) => `"${e}"`).join(', ');

// Brute force: try every way to give the letters values 0..k-1 and see whether one satisfies every equation.
function satisfiable(): boolean {
  const k = LETTERS.length;
  const value = new Array<number>(k).fill(0);
  const ok = (): boolean =>
    EQUATIONS.every((e) => (value[at(e[0] ?? '')] === value[at(e[3] ?? '')]) === (e.slice(1, 3) === '=='));
  const go = (i: number): boolean => {
    if (i === k) return ok();
    for (let v = 0; v < k; v++) {
      value[i] = v;
      if (go(i + 1)) return true;
    }
    return false;
  };
  return go(0);
}
const WANT = satisfiable();

// Which pass is on, the equation looked at now, and how each equation came out: a merged or checked one, the failed one.
type View = Forest & { pass: 1 | 2; eq: number | null; seen: number; failed: number | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: number[] = LETTERS.map((_, i) => i);
  let u: string | null = null;
  let op: string | null = null;
  let v: string | null = null;
  let rootU: number | null = null;
  let rootV: number | null = null;
  let x: number | null = null;
  let pass: 1 | 2 = 1;
  let eq: number | null = null;
  let seen = 0;
  let failed: number | null = null;
  const letter = (i: number | null): string => (i === null ? '–' : (LETTERS[i] ?? '–'));
  const push = (line: number, cur: number[], hot: number[], en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['parent', `{${parent.map((p, k) => `${letter(k)}: ${letter(p)}`).join(', ')}}`],
        ['u', u ?? '–'],
        ['op', op ?? '–'],
        ['v', v ?? '–'],
        ['rootU', letter(rootU)],
        ['rootV', letter(rootV)],
        ['x', letter(x)],
      ],
      cap: T(en, ru),
      view: { parent: [...parent], cur: [...cur], hot: [...hot], pass, eq, seen, failed },
    });
  };
  const call = (line: number, ch: string): number => {
    push(line, [at(ch)], [], `Find the root of ${ch}`, `Ищем корень буквы ${ch}`);
    const root = traceFind(parent, at(ch), FIND, LETTERS, (ln, i, hot, en, ru) => {
      x = i;
      push(ln, [i], hot, en, ru);
    });
    x = null;
    return root;
  };
  const read = (k: number, line: number): [number, number] => {
    const e = EQUATIONS[k] ?? '';
    eq = k;
    u = e[0] ?? '';
    op = e.slice(1, 3);
    v = e[3] ?? '';
    rootU = null;
    rootV = null;
    push(line, [at(u), at(v)], [], `"${e}": u = ${u}, op = ${op}, v = ${v}`, `"${e}": u = ${u}, op = ${op}, v = ${v}`);
    return [at(u), at(v)];
  };

  push(
    1,
    [],
    [],
    `Each letter is its own root: ${LETTERS.join(', ')}. First pass: only the equalities`,
    `Каждая буква — сама себе корень: ${LETTERS.join(', ')}. Первый проход: только равенства`,
  );
  for (let k = 0; k < EQUATIONS.length; k++) {
    read(k, 2);
    if (op !== '==') {
      push(
        3,
        [],
        [],
        `op is ${op}: not an equality, it waits for the second pass`,
        `op = ${op}: это не равенство, оно ждёт второго прохода`,
      );
      seen = k + 1;
      continue;
    }
    push(3, [], [], `op is ==: ${u} and ${v} go into one group`, `op = ==: ${u} и ${v} идут в одну группу`);
    rootU = call(4, u ?? '');
    push(4, [rootU], [], `rootU = ${letter(rootU)}`, `rootU = ${letter(rootU)}`);
    rootV = call(5, v ?? '');
    push(5, [rootV], [], `rootV = ${letter(rootV)}`, `rootV = ${letter(rootV)}`);
    if (rootU === rootV) push(6, [rootU], [], `Both roots are ${letter(rootU)}: one group already`, `Оба корня — ${letter(rootU)}: группа уже одна`);
    else {
      push(6, [rootU, rootV], [], `Roots ${letter(rootU)} and ${letter(rootV)} differ`, `Корни ${letter(rootU)} и ${letter(rootV)} разные`);
      parent[rootV] = rootU;
      push(7, [rootV], [rootV], `Hang root ${letter(rootV)} under root ${letter(rootU)}`, `Подвешиваем корень ${letter(rootV)} под корень ${letter(rootU)}`);
    }
    seen = k + 1;
  }
  pass = 2;
  seen = 0;
  eq = null;
  for (let k = 0; k < EQUATIONS.length; k++) {
    if (k === 0) {
      u = null;
      op = null;
      v = null;
      rootU = null;
      rootV = null;
    }
    read(k, 8);
    if (op !== '!=') {
      push(9, [], [], `op is ==: merged in the first pass, nothing to check`, `op = ==: слили в первом проходе, проверять нечего`);
      seen = k + 1;
      continue;
    }
    push(9, [], [], `op is !=: ${u} and ${v} must be in different groups`, `op = !=: ${u} и ${v} должны быть в разных группах`);
    rootU = call(10, u ?? '');
    push(10, [rootU], [], `rootU = ${letter(rootU)}`, `rootU = ${letter(rootU)}`);
    rootV = call(11, v ?? '');
    push(11, [rootV], [], `rootV = ${letter(rootV)}`, `rootV = ${letter(rootV)}`);
    if (rootU === rootV) {
      push(
        12,
        [at(u ?? ''), at(v ?? '')],
        [],
        `Both roots are ${letter(rootU)}: the equalities make ${u} equal to ${v}, and "${EQUATIONS[k]}" says they differ`,
        `Оба корня — ${letter(rootU)}: равенства делают ${u} равной ${v}, а "${EQUATIONS[k]}" требует, чтобы они различались`,
      );
      failed = k;
      // Equalities after it in the list: had it been checked when read, they would not have been in yet.
      const later = EQUATIONS.slice(k + 1)
        .filter((e) => e.slice(1, 3) === '==')
        .map((e) => `"${e}"`)
        .join(', ');
      push(
        13,
        [at(u ?? ''), at(v ?? '')],
        [],
        later
          ? `Return false. Checked on the spot, before ${later}, it would have passed: that is why the equalities go first`
          : 'Return false',
        later ? `Возвращаем false. Если проверить его сразу, до ${later}, оно бы прошло: поэтому равенства идут первыми` : 'Возвращаем false',
      );
      return f;
    }
    push(
      12,
      [rootU, rootV],
      [],
      `Roots ${letter(rootU)} and ${letter(rootV)} differ: ${u} and ${v} can take different values`,
      `Корни ${letter(rootU)} и ${letter(rootV)} разные: ${u} и ${v} могут быть разными`,
    );
    seen = k + 1;
  }
  eq = null;
  u = null;
  op = null;
  v = null;
  push(14, [], [], 'No inequality breaks the groups: return true', 'Ни одно неравенство не спорит с группами: возвращаем true');
  return f;
}

const LAYOUT = { names: LETTERS, x0: 104, step: 56, r: 15, cellW: 40, top: 26, dy: 48, levels: 1, title: 'left' } as const;

function render(view: View): string {
  const { svg: s, bottom } = forest(view, LAYOUT);
  const mine = (k: number): boolean => (EQUATIONS[k]?.slice(1, 3) === '==') === (view.pass === 1);
  const state = (k: number): CellState => {
    if (k === view.failed) return 'alt';
    if (k === view.eq) return 'cur';
    if (view.pass === 2 && EQUATIONS[k]?.slice(1, 3) === '==') return 'out';
    return k < view.seen && mine(k) ? 'fr' : 'new';
  };
  const ry = bottom + 16;
  const items = EQUATIONS.map((e, k): [string, CellState] => [e, state(k)]);
  return svg(ry + 40, s + row(`pass ${view.pass}`, items, ry, { x0: 80, w: 52, gap: 8 }), `equations ${quoted}`);
}

const walkthrough: Walkthrough<View> = {
  slug: 'satisfiability-of-equality-equations',
  pattern: 'union-find',
  titleRu: 'Выполнимость уравнений равенства',
  hook: T('Merge the letters of every == first, then check that no != has both letters in one group: O(m).', 'Сначала объединяем буквы всех ==, затем проверяем, что ни одно != не внутри группы, O(m).'),
  retold: T(
    `You get equations of the form "p==q" or "p!=q", where p and q are lowercase letters standing for variables. Say whether the letters can be given values so that every equation holds. Our example: ${quoted} → ${WANT}.`,
    `Даны равенства вида "p==q" и неравенства вида "p!=q", где p и q — строчные буквы-переменные. Нужно сказать, можно ли дать буквам значения так, чтобы выполнялись все уравнения. Наш пример: ${quoted} → ${WANT}.`,
  ),
  example: T(
    `${quoted}. "c!=a" comes before "b==c": at that point c is still alone, and only the later equality ties c to a through b.`,
    `${quoted}. "c!=a" стоит раньше "b==c": в этот момент c ещё одна, и только следующее равенство связывает c с a через b.`,
  ),
  why: {
    en: [
      'Equal is catching: a == b and b == c make a == c. So the letters tied by equalities form groups, and every letter of a group has to get the same value.',
      'Different groups can always get different values, so the equations hold exactly when no inequality has both letters in one group, which is one comparison of roots.',
      'An inequality can be checked only once every equality is in: a later equality may still pull its letters into one group, as "b==c" does here.',
    ],
    ru: [
      'Равенство заразно: a == b и b == c дают a == c. Поэтому буквы, связанные равенствами, образуют группы, и все буквы группы получают одно значение.',
      'Разным группам всегда можно дать разные значения, поэтому уравнения выполнимы ровно тогда, когда ни у одного неравенства обе буквы не в одной группе, — это сравнение корней.',
      'Неравенство можно проверять, только когда учтены все равенства: следующее равенство ещё может свести его буквы в одну группу, как "b==c" здесь.',
    ],
  },
  complexity: T(
    'Time O(m · h) for m equations: two passes, two finds per equation, and a tree over at most 26 letters is at most 26 high, so this is O(m). Memory O(1): parent has one slot per letter of the alphabet.',
    'Время O(m · h) для m уравнений: два прохода и два find на уравнение, а дерево из не более чем 26 букв высотой не больше 26, так что это O(m). Память O(1): в parent по ячейке на букву алфавита.',
  ),
  code: CODE,
  legend: [
    ['cur', T('looking at now', 'смотрим сейчас')],
    ['done', T('root of a group', 'корень группы')],
    ['fr', T('done in this pass', 'уже прошли в этом проходе')],
    ['out', T('an equality: nothing to check in pass 2', 'равенство: во втором проходе проверять нечего')],
    ['alt', T('the inequality that fails', 'неравенство, которое не выполняется')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    const got = last?.line === 13 ? false : last?.line === 14 ? true : undefined;
    return got === WANT ? { ok: true } : { ok: false, msg: `got ${got}, brute force ${WANT}` };
  },
};

export default walkthrough;
