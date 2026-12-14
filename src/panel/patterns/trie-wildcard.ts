import { T, callStack, svg, node, edge, array, pointer, row, text, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Variant } from './core.ts';

const WORDS = ['bad', 'bag', 'cot'];
const PATTERN = '..t';

// A node is named by the letters on the way to it; the root is ''.
const R = 14;
const POS: Record<string, [number, number]> = {
  '': [250, 20],
  b: [200, 64],
  c: [305, 64],
  ba: [200, 108],
  co: [305, 108],
  bad: [170, 152],
  bag: [230, 152],
  cot: [305, 152],
};
const NODES = Object.keys(POS);
const ENDS = new Set(WORDS);
const children = (p: string): string[] => NODES.filter((c) => c.length === p.length + 1 && c.startsWith(p)).sort();

type View = { stack: string[]; failed: string[]; matched: string[]; going: string | null };

const q = (s: string): string => `"${s}"`;
const qr = (s: string): string => `«${s}»`;
const nodeVar = (p: string): string => ['root', ...p].join('→');
const short = (p: string): string => p || 'root';
const nameEn = (p: string): string => (p ? q(p.slice(-1)) : 'the root');
const nameRu = (p: string): string => (p ? qr(p.slice(-1)) : 'корень');
const ofRu = (p: string): string => (p ? `У ${qr(p.slice(-1))}` : 'У корня');
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const callEn = (p: string): string => `match(${p ? q(p.slice(-1)) : 'root'}, ${p.length})`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const stack: { at: string; ch: string | null }[] = [];
  const failed: string[] = [];
  const matched: string[] = [];
  let going: string | null = null;
  const calls = callStack();
  const push = (line: number, en: string, ru: string): void => {
    const top = stack[stack.length - 1];
    f.push({
      line,
      vars: [['word', `"${PATTERN}"`], ['node', top ? nodeVar(top.at) : show(null)], ['i', show(top?.at.length)], ['ch', top?.ch ? q(top.ch) : show(null)]],
      cap: T(en, ru),
      view: { stack: stack.map((c) => c.at), failed: [...failed], matched: [...matched], going },
      calls: calls.snapshot(),
    });
  };

  const match = (at: string): boolean => {
    const me = { at, ch: null as string | null };
    stack.push(me);
    const record = calls.enter('match', `${at ? q(at.slice(-1)) : 'root'}, ${at.length}`);
    going = null;
    const i = at.length;
    // Colours the node by its answer, shows the return line, then leaves the call.
    const ret = (ok: boolean, line: number, en: string, ru: string): boolean => {
      (ok ? matched : failed).push(at);
      record.ret = String(ok);
      push(line, en, ru);
      stack.pop();
      calls.leave();
      return ok;
    };
    if (i === PATTERN.length) {
      push(1, `i = ${i}: every letter of ${q(PATTERN)} is matched`, `i = ${i}: все буквы ${qr(PATTERN)} совпали`);
      const end = ENDS.has(at);
      return ret(
        end,
        2,
        end ? `${cap(nameEn(at))} ends the word ${q(at)}: return true` : `${cap(nameEn(at))} is not an end of a word: return false`,
        end ? `${cap(nameRu(at))} — конец слова ${qr(at)}: возвращаем true` : `${cap(nameRu(at))} — не конец слова: возвращаем false`,
      );
    }
    push(1, `i = ${i}: letters are left to match`, `i = ${i}: ещё есть буквы для сравнения`);
    const ch = PATTERN[i] ?? '';
    me.ch = ch;
    push(3, `ch = word[${i}] = ${q(ch)}`, `ch = word[${i}] = ${qr(ch)}`);
    if (ch === '.') {
      push(4, `"." matches any letter: try every child of ${nameEn(at)}`, `«.» подходит к любой букве: пробуем всех потомков ${at ? qr(at.slice(-1)) : 'корня'}`);
      for (const c of children(at)) {
        going = c;
        push(5, `Try the child ${q(c.slice(-1))}`, `Пробуем потомка ${qr(c.slice(-1))}`);
        push(6, `Call ${callEn(c)}`, `Вызываем ${callEn(c)}`);
        const ok = match(c);
        going = null;
        calls.back(String(ok));
        push(6, `Back in ${callEn(at)}: the branch ${q(c.slice(-1))} gave ${ok}`, `Снова в ${callEn(at)}: ветка ${qr(c.slice(-1))} дала ${ok}`);
        if (ok) {
          return ret(true, 7, 'One matching child is enough: return true', 'Хватает одного подходящего потомка: возвращаем true');
        }
      }
      push(5, `${cap(nameEn(at))} has no children left to try`, `${ofRu(at)} больше нет потомков для проверки`);
      return ret(false, 8, 'No branch matched: return false', 'Ни одна ветка не подошла: возвращаем false');
    }
    push(4, `${q(ch)} is a plain letter: only one child can match`, `${qr(ch)} — обычная буква: подойти может только один потомок`);
    const c = at + ch;
    if (!NODES.includes(c)) {
      push(9, `${cap(nameEn(at))} has no child ${q(ch)}`, `${ofRu(at)} нет потомка ${qr(ch)}`);
      return ret(false, 10, 'Dead end: return false', 'Тупик: возвращаем false');
    }
    push(9, `${cap(nameEn(at))} has the child ${q(ch)}`, `${ofRu(at)} есть потомок ${qr(ch)}`);
    going = c;
    push(11, `Go down: call ${callEn(c)}`, `Спускаемся: вызываем ${callEn(c)}`);
    const ok = match(c);
    going = null;
    calls.back(String(ok));
    return ret(ok, 11, `Back in ${callEn(at)}: pass on what ${q(ch)} returned, ${ok}`, `Снова в ${callEn(at)}: передаём выше то, что вернул ${qr(ch)}, ${ok}`);
  };

  match('');
  return f;
}

const brute = (): boolean => WORDS.some((w) => w.length === PATTERN.length && [...PATTERN].every((c, k) => c === '.' || c === w[k]));

const variant: Variant<View> = {
  id: 'wildcard',
  label: T('Search with .', 'Поиск с «.»'),
  example: T(
    `the dictionary holds ${WORDS.map(q).join(', ')}. Is there a word that fits ${q(PATTERN)}, where "." stands for any one letter? Answer: yes, "cot".`,
    `в словаре ${WORDS.map(qr).join(', ')}. Есть ли слово под шаблон ${qr(PATTERN)}, где «.» — любая одна буква? Ответ: да, «cot».`,
  ),
  idea: T(
    'The same, but the pattern has a "." that stands for any letter. A normal letter leads down one branch, a dot down all of them, so at a dot each branch is tried in turn.',
    'То же, но в шаблоне есть «.», которая означает любую букву. Обычная буква ведёт в одну ветку, а точка — во все, поэтому на точке пробуем каждую ветку по очереди.',
  ),
  how: {
    en: [
      'Write match(node, i): does the rest of the pattern from i fit below this node?',
      'Base case: at the end of the pattern, the node must carry the end mark.',
      'A plain letter: go to that one child, or return false if it is missing.',
      'A wildcard: call match on every child and return true as soon as one of them does.',
    ],
    ru: [
      'Напиши match(node, i): подходит ли остаток шаблона начиная с i к чему-то под этим узлом?',
      'База: когда шаблон кончился, на узле должна стоять отметка конца слова.',
      'Обычная буква: иди в этого потомка или верни false, если его нет.',
      'Джокер: вызови match для каждого потомка и верни true, как только кто-то из них вернёт true.',
    ],
  },
  code: [
    'function match(node, word, i):',
    '    if i == len(word):',
    '        return node.end',
    '    ch = word[i]',
    "    if ch is '.':",
    '        for each child in node.children:',
    '            if match(child, word, i + 1):',
    '                return true',
    '        return false',
    '    if ch not in node.children:',
    '        return false',
    '    return match(node.children[ch], word, i + 1)',
  ],
  legend: [
    ['new', T('not tried yet; a double ring ends a word', 'ещё не пробовали; двойное кольцо — конец слова')],
    ['fr', T('waiting on the call stack', 'ждёт в стеке вызовов')],
    ['cur', T('current call', 'текущий вызов')],
    ['out', T('dead branch: returned false', 'тупик: вернул false')],
    ['done', T('returned true', 'вернул true')],
  ],
  frames,
  render(view, lang) {
    const top = view.stack[view.stack.length - 1];
    const stateOf = (p: string): CellState =>
      view.matched.includes(p) ? 'done' : view.failed.includes(p) ? 'out' : p === top ? 'cur' : view.stack.includes(p) ? 'fr' : 'new';
    const kindOf = (p: string): EdgeKind =>
      p === view.going ? 'cur' : view.failed.includes(p) ? 'out' : view.stack.includes(p) || view.matched.includes(p) ? 'tree' : 'new';
    const pos = (p: string): [number, number] => POS[p] ?? [0, 0];
    let s = '';
    for (const p of NODES) if (p) s += edge(...pos(p.slice(0, -1)), ...pos(p), kindOf(p), { r1: R, r2: R });
    for (const p of NODES) {
      const [x, y] = pos(p);
      const st = stateOf(p);
      if (ENDS.has(p)) s += `<g class="st-${st}"><circle cx="${x}" cy="${y}" r="${R + 4}"/></g>`;
      s += node(x, y, R, st, p.slice(-1));
    }
    const [rx, ry] = pos('');
    s += text(rx - R - 6, ry, 'root', 'ts', 'end');

    // The pattern, with i on the letter the current call compares.
    const i = top === undefined ? null : top.length;
    s += text(8, 12, `word = ${q(PATTERN)}`, 'th', 'start');
    const a = array({
      values: [...PATTERN],
      states: [...PATTERN].map((_, k): CellState => (i === null ? 'new' : k < i ? 'fr' : k === i ? 'cur' : 'new')),
      y: 42,
      w: 28,
      h: 30,
      x0: 8,
      ptrs: [[i, 'i']],
    });
    s += a.svg;
    if (i === PATTERN.length) s += pointer(a.X(i) + a.w / 2, 42 + 30 + 6, 'i');
    s += row(
      lang === 'ru' ? 'стек вызовов' : 'call stack',
      view.stack.map((p, k): [string, CellState] => [short(p), k === view.stack.length - 1 ? 'cur' : 'fr']),
      178,
      { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 112, w: 44 },
    );
    return svg(214, s);
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got = last.view.matched.includes('') ? true : last.view.failed.includes('') ? false : null;
    return got === brute() ? { ok: true } : { ok: false, msg: `returned ${got}, brute force ${brute()}` };
  },
};

export default variant;
