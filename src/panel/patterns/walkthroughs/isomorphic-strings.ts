// 205. Isomorphic Strings, on our own example: two maps, s → t and t → s. The clash shows up only in the second one,
// which is why one map is not enough.
import { T, array, row, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const S = 'stone';
const TT = 'ladle';
const showMap = (m: Map<string, string> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

type View = {
  s: CellState[];
  t: CellState[];
  i: number | null;
  toT: [string, CellState][];
  toS: [string, CellState][];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let toT: Map<string, string> | null = null;
  let toS: Map<string, string> | null = null;
  let i: number | null = null;
  let a: string | null = null;
  let b: string | null = null;
  // The entry a step looks at ('ok' it agrees, 'clash' it does not) and the pair just stored.
  let look: { map: 'toT' | 'toS'; key: string; clash: boolean } | null = null;
  let stored = false;
  let clashAt: number | null = null;
  const vars = (): [string, string][] => [
    ['toT', showMap(toT)],
    ['toS', showMap(toS)],
    ['i', i === null ? '–' : String(i)],
    ['a', a ?? '–'],
    ['b', b ?? '–'],
  ];
  const entries = (m: Map<string, string> | null, name: 'toT' | 'toS'): [string, CellState][] =>
    [...(m ?? [])].map(([k, v]): [string, CellState] => [
      `${k}→${v}`,
      look?.map === name && look.key === k ? (look.clash ? 'alt' : 'cur') : stored && (name === 'toT' ? k === a : k === b) ? 'cur' : 'fr',
    ]);
  const view = (): View => {
    // The letter of s that already took b, once the clash is found.
    const owner = clashAt !== null ? S.indexOf(toS?.get(b ?? '') ?? '') : -1;
    const st = (k: number): CellState => {
      if (clashAt !== null && (k === clashAt || k === owner)) return 'alt';
      if (k === i) return 'cur';
      return i !== null && k < i ? 'fr' : 'new';
    };
    return { s: [...S].map((_, k) => st(k)), t: [...TT].map((_, k) => st(k)), i, toT: entries(toT, 'toT'), toS: entries(toS, 'toS') };
  };
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  toT = new Map();
  push(1, 'toT will say what each letter of s turns into', 'toT будет говорить, во что превращается каждая буква s');
  toS = new Map();
  push(2, 'toS will say which letter of s each letter of t came from', 'toS будет говорить, из какой буквы s получилась каждая буква t');
  for (i = 0; i < S.length; i++) {
    a = null;
    b = null;
    look = null;
    stored = false;
    push(3, `i = ${i}`, `i = ${i}`);
    a = S[i] ?? '';
    b = TT[i] ?? '';
    push(4, `${a} in s stands against ${b} in t`, `${a} в s стоит напротив ${b} в t`);
    const toB = toT.get(a);
    if (toB !== undefined) {
      look = { map: 'toT', key: a, clash: toB !== b };
      if (toB !== b) {
        push(5, `${a} already turns into ${toB}, not ${b}`, `${a} уже превращается в ${toB}, а не в ${b}`);
        clashAt = i;
        push(6, 'Return false', 'Возвращаем false');
        return f;
      }
      push(5, `${a} already turns into ${b}: it agrees`, `${a} уже превращается в ${b}: совпадает`);
    } else push(5, `${a} has no pair in toT yet`, `У ${a} ещё нет пары в toT`);
    const fromA = toS.get(b);
    look = fromA !== undefined ? { map: 'toS', key: b, clash: fromA !== a } : null;
    if (fromA !== undefined && fromA !== a) {
      push(
        7,
        `But ${b} is already taken: ${fromA} turns into ${b}. Two letters of s cannot both become ${b}`,
        `Но ${b} уже занята: в ${b} превращается ${fromA}. Две буквы s не могут обе стать ${b}`,
      );
      clashAt = i;
      push(8, 'Return false', 'Возвращаем false');
      return f;
    }
    if (fromA !== undefined) push(7, `${b} already comes from ${a}: it agrees`, `${b} уже получается из ${a}: совпадает`);
    else push(7, `No letter of s turns into ${b} yet`, `В ${b} ещё не превращается ни одна буква s`);
    toT.set(a, b);
    toS.set(b, a);
    look = null;
    stored = true;
    push(9, `Remember the pair: ${a} → ${b} and ${b} → ${a}`, `Запоминаем пару: ${a} → ${b} и ${b} → ${a}`);
  }
  i = null;
  look = null;
  stored = false;
  push(10, 'Every pair agreed in both maps: return true', 'Все пары совпали в обоих словарях: возвращаем true');
  return f;
}

const X0 = 104;
const CW = 36;
const GAP = 8;

const walkthrough: Walkthrough<View> = {
  slug: 'isomorphic-strings',
  pattern: 'hash-map',
  titleRu: 'Изоморфные строки',
  hook: T('Two maps, s to t and t to s, catch a clash in either direction in one pass: O(n).', 'Две карты, s → t и t → s, ловят конфликт в любую сторону за один проход — O(n).'),
  label: T('Two maps', 'Два словаря'),
  retold: T(
    `You get two strings of the same length, s and t. Find out whether the letters of s can be replaced to get t: one letter always turns into the same letter, and two different letters never turn into the same one. Our example: "${S}" and "${TT}" — no: both s and n would have to become l.`,
    `Даны две строки одной длины, s и t. Нужно понять, можно ли заменить буквы s так, чтобы получилась t: одна и та же буква всегда меняется на одну и ту же, а две разные не могут стать одной. Наш пример: «${S}» и «${TT}» — нет: в l пришлось бы превратить и s, и n.`,
  ),
  example: T(
    `s = "${S}", t = "${TT}". Under them are both maps: what each letter of s turns into, and where each letter of t came from.`,
    `s = «${S}», t = «${TT}». Под ними оба словаря: во что превращается каждая буква s и откуда взялась каждая буква t.`,
  ),
  why: {
    en: [
      'The replacement is a rule letter → letter. A letter of s must always turn into the same letter of t: toT remembers what each one turned into.',
      'Two different letters of s must not turn into the same letter of t: toS remembers where each letter of t came from. With toT alone, "stone" → "ladle" would pass, since n is new there.',
      'One clash in either map means false. If the strings end with no clash, the rule works both ways: true.',
    ],
    ru: [
      'Замена — это правило «буква → буква». Буква s всегда должна превращаться в одну и ту же букву t: toT помнит, во что превратилась каждая.',
      'Две разные буквы s не должны превращаться в одну букву t: toS помнит, откуда взялась каждая буква t. С одним toT пара «stone» → «ladle» прошла бы: n там новая.',
      'Один конфликт в любом словаре — ответ false. Если строки кончились без конфликтов, правило работает в обе стороны: true.',
    ],
  },
  complexity: T(
    'Time O(n): one pass, map lookups are O(1). Memory O(1): each map has at most one entry per letter of the alphabet, however long the strings.',
    'Время O(n): один проход, поиск в словаре O(1). Память O(1): в каждом словаре не больше одной записи на букву алфавита, какой бы длины ни были строки.',
  ),
  code: [
    'function isIsomorphic(s, t):',
    '    toT = empty map',
    '    toS = empty map',
    '    for i from 0 to len(s) - 1:',
    '        a = s[i]; b = t[i]',
    '        if a in toT and toT[a] != b:',
    '            return false',
    '        if b in toS and toS[b] != a:',
    '            return false',
    '        toT[a] = b; toS[b] = a',
    '    return true',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current pair', 'текущая пара')],
    ['fr', T('checked', 'проверено')],
    ['alt', T('the clash', 'конфликт')],
  ],
  frames,
  render(view) {
    const top = array({ values: [...S], states: view.s, y: 22, w: CW, gap: GAP, x0: X0 });
    const bottom = array({ values: [...TT], states: view.t, y: 66, w: CW, gap: GAP, x0: X0, index: false, ptrs: [[view.i, 'i']] });
    let s = text(8, 42, 's', 'th', 'start') + text(8, 86, 't', 'th', 'start') + top.svg + bottom.svg;
    s += row('toT', view.toT, 152, { w: 44, sub: 's → t' });
    s += row('toS', view.toS, 192, { w: 44, sub: 't → s' });
    return svg(232, s, `${S}, ${TT}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.line === 10 ? true : last.line === 6 || last.line === 8 ? false : null;
    // Brute force: two places hold the same letter in s exactly when they do in t.
    let want = S.length === TT.length;
    for (let x = 0; x < S.length; x++) for (let y = 0; y < S.length; y++) if ((S[x] === S[y]) !== (TT[x] === TT[y])) want = false;
    return got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
