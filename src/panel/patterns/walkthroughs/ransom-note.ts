// 383. Ransom Note, on our own example: count the magazine's letters, then let the note spend them; none may go below 0.
import { T, cell, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const NOTE = 'hello';
const MAGAZINE = 'shelfloor';
const CW = 26;
const GAP = 3;
const X0 = 84;
const X = (k: number): number => X0 + k * (CW + GAP);
const MAG_Y = 8;
const NOTE_Y = 50;
const COUNT_Y = 112;
const showCount = (m: Map<string, number> | null): string => (m ? `{${[...m].map(([k, v]) => `${k}: ${v}`).join(', ')}}` : '–');

// result is what the run returned, null before a return.
type View = { magazine: CellState[]; note: CellState[]; count: [string, number, CellState][]; result: boolean | null };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let count: Map<string, number> | null = null;
  let c: string | null = null;
  // How far each pass has gone; the cell at the index is the current one.
  let mi = -1;
  let ni = -1;
  let changed: string | null = null;
  let result: boolean | null = null;
  const noteStates: CellState[] = [...NOTE].map(() => 'new');
  const vars = (): [string, string][] => [
    ['count', showCount(count)],
    ['c', c ?? '–'],
  ];
  const view = (): View => ({
    magazine: [...MAGAZINE].map((_, k): CellState => (k < mi || ni >= 0 || result !== null ? 'fr' : k === mi ? 'cur' : 'new')),
    note: noteStates.map((st, k): CellState => (result ? 'done' : k === ni ? 'cur' : st)),
    count: [...(count ?? [])].map(([key, v]): [string, number, CellState] => [
      key,
      v,
      v < 0 ? 'alt' : key === changed ? 'cur' : v === 0 ? 'out' : 'fr',
    ]),
    result,
  });
  const push = (line: number, en: string, ru: string): void => {
    f.push({ line, vars: vars(), cap: T(en, ru), view: view() });
  };

  count = new Map();
  push(1, 'Start with an empty map: every letter counts 0', 'Начинаем с пустого словаря: у каждой буквы счётчик 0');
  for (mi = 0; mi < MAGAZINE.length; mi++) {
    c = MAGAZINE[mi] ?? '';
    changed = null;
    push(2, `Next letter of the magazine: ${c}`, `Следующая буква журнала: ${c}`);
    count.set(c, (count.get(c) ?? 0) + 1);
    changed = c;
    const n = count.get(c) ?? 0;
    push(3, n === 1 ? `First ${c}: count[${c}] = 1` : `One more ${c}: count[${c}] = ${n}`, n === 1 ? `Первая ${c}: count[${c}] = 1` : `Ещё одна ${c}: count[${c}] = ${n}`);
  }
  mi = MAGAZINE.length;
  for (ni = 0; ni < NOTE.length; ni++) {
    c = NOTE[ni] ?? '';
    changed = null;
    push(4, `The note needs ${c}`, `Записке нужна ${c}`);
    const n = (count.get(c) ?? 0) - 1;
    count.set(c, n);
    changed = c;
    noteStates[ni] = n < 0 ? 'alt' : 'fr';
    push(
      5,
      n > 0 ? `Spend one ${c}: count[${c}] = ${n}, ${n} more left` : n === 0 ? `Spend one ${c}: count[${c}] = 0, that was the last one` : `Spend one ${c}: count[${c}] = ${n}`,
      n > 0 ? `Тратим одну ${c}: count[${c}] = ${n}, ещё есть` : n === 0 ? `Тратим одну ${c}: count[${c}] = 0, это была последняя` : `Тратим одну ${c}: count[${c}] = ${n}`,
    );
    if (n < 0) {
      push(6, `count[${c}] is below 0: the magazine has run out of ${c}`, `count[${c}] ниже 0: буквы ${c} в журнале больше нет`);
      result = false;
      push(7, 'Return false', 'Возвращаем false');
      return f;
    }
    push(6, `count[${c}] = ${n}, not below 0: the letter was there`, `count[${c}] = ${n}, не ниже 0: буква нашлась`);
  }
  ni = -1;
  changed = null;
  result = true;
  push(8, 'The note is spent and no count went below 0: return true', 'Записка собрана, и ни один счётчик не ушёл ниже 0: возвращаем true');
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'ransom-note',
  pattern: 'hash-map',
  titleRu: 'Записка с требованием выкупа',
  hook: T('Count the magazine letters, then let the note spend them; a count below 0 means no: O(m + n).', 'Считаем буквы журнала, затем записка их тратит; счётчик ниже нуля — ответ false, O(m + n).'),
  retold: T(
    `You get a note and a magazine. Find out whether the note can be put together from letters cut out of the magazine, if each letter of the magazine can be used only once. Our example: the note "${NOTE}" and the magazine "${MAGAZINE}" — yes, and s, f, r and one o are left over.`,
    `Даны записка и журнал. Нужно понять, можно ли сложить записку из букв, вырезанных из журнала, если каждую букву журнала можно взять только один раз. Наш пример: записка «${NOTE}» и журнал «${MAGAZINE}» — да, и ещё останутся s, f, r и одна o.`,
  ),
  example: T(
    `the note "${NOTE}", the magazine "${MAGAZINE}". Under them is the map: letter and how many of it the magazine still has.`,
    `записка «${NOTE}», журнал «${MAGAZINE}». Под ними — словарь: буква и сколько таких ещё осталось в журнале.`,
  ),
  why: {
    en: [
      'Every letter of the magazine can be used once, and where it stands does not matter. So all we need is how many of each letter the magazine has: count them first.',
      'The note spends letters: one off the count for each of its letters. A count below 0 means the note wants a letter the magazine has run out of: false at once.',
      'If the whole note is spent and nothing went below 0, every letter was there: true. Letters left in the magazine do not matter.',
    ],
    ru: [
      'Каждую букву журнала можно взять один раз, а где она стоит, неважно. Значит, нужно знать только, сколько каких букв в журнале: сначала их считаем.',
      'Записка тратит буквы: минус единица за каждую свою букву. Счётчик ниже 0 — записке нужна буква, которой в журнале уже нет: сразу false.',
      'Если вся записка потрачена и ничего не ушло ниже 0, все буквы нашлись: true. Лишние буквы журнала не мешают.',
    ],
  },
  complexity: T(
    'Time O(m + n): one pass over the magazine and one over the note. Memory O(1): at most 26 counts for lowercase letters.',
    'Время O(m + n): один проход по журналу и один по записке. Память O(1): для строчных букв не больше 26 счётчиков.',
  ),
  code: [
    'function canConstruct(note, magazine):',
    '    count = empty map  // missing keys: 0',
    '    for each c in magazine:',
    '        count[c] = count[c] + 1',
    '    for each c in note:',
    '        count[c] = count[c] - 1',
    '        if count[c] < 0:',
    '            return false',
    '    return true',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('current letter', 'текущая буква')],
    ['fr', T('counted, still left', 'посчитано, ещё есть')],
    ['out', T('used up', 'кончилась')],
    ['alt', T('not enough', 'не хватает')],
    ['done', T('the note is made', 'записка собрана')],
  ],
  frames,
  render(view) {
    let s = text(8, MAG_Y + 16, 'magazine', 'th', 'start') + text(8, NOTE_Y + 16, 'note', 'th', 'start');
    view.magazine.forEach((st, k) => (s += cell(X(k), MAG_Y, CW, 32, st, MAGAZINE[k])));
    view.note.forEach((st, k) => (s += cell(X(k), NOTE_Y, CW, 32, st, NOTE[k])));
    s += text(8, COUNT_Y + 16, 'count', 'th', 'start');
    if (!view.count.length) s += text(X0, COUNT_Y + 16, '—', 'ts', 'start');
    view.count.forEach(([key, v, st], k) => (s += text(X(k) + CW / 2, COUNT_Y - 10, key, 'ts') + cell(X(k), COUNT_Y, CW, 32, st, v)));
    return svg(152, s, `${NOTE}, ${MAGAZINE}`);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.result;
    const left = [...MAGAZINE];
    let want = true;
    for (const ch of NOTE) {
      const k = left.indexOf(ch);
      if (k < 0) want = false;
      else left.splice(k, 1);
    }
    return (last.line === 8 || last.line === 7) && got === want ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${want}` };
  },
};

export default walkthrough;
