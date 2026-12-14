// 71. Simplify Path, on our own example: split the path on "/", keep the folders on a stack, and let ".." pop
// the newest one. The first ".." comes at the root with an empty stack and changes nothing; the second one
// takes back "tmp", the folder entered just before it.
import { T, array, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';

const PATH = '/../srv//www/./tmp/../app/';
const PARTS = PATH.split('/');
const X0 = 80;
const FW = 36;
const FGAP = 4;
const STACK_Y = 100;
const OUT_Y = 146;

type View = {
  states: CellState[];
  i: number | null;
  // Each folder with the index of its part, so the parts row can show which ones made it.
  folders: [string, CellState][];
  result: string | null;
};

const quoted = (p: string): string => `"${p}"`;
const simplify = (folders: string[]): string => `/${folders.join('/')}`;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let folders: [string, number][] | null = null;
  let part: string | null = null;
  let i: number | null = null;
  const vars = (): [string, string][] => [
    ['path', quoted(PATH)],
    ['folders', folders === null ? show(folders) : show(folders.map(([n]) => quoted(n)))],
    ['part', part === null ? show(part) : quoted(part)],
  ];
  const push = (
    line: number,
    en: string,
    ru: string,
    { pushed = false, popped = null as [string, number] | null, result = null as string | null } = {},
  ): void => {
    const kept = new Set((folders ?? []).map(([, k]) => k));
    const states = PARTS.map((_, k): CellState => {
      if (result !== null) return kept.has(k) ? 'done' : 'out';
      if (k === i) return 'cur';
      if (popped && k === popped[1]) return 'alt';
      if (kept.has(k)) return 'fr';
      return i !== null && k < i ? 'out' : 'new';
    });
    const shown = (folders ?? []).map(([n], k, all): [string, CellState] => [
      n,
      result !== null ? 'done' : pushed && k === all.length - 1 ? 'cur' : 'fr',
    ]);
    if (popped) shown.push([popped[0], 'alt']);
    f.push({ line, vars: vars(), cap: T(en, ru), view: { states, i: result !== null ? null : i, folders: shown, result } });
  };

  folders = [];
  push(1, 'Start at the root: no folders on the stack', 'Начинаем с корня: в стеке ни одной папки');
  for (let k = 0; k < PARTS.length; k++) {
    i = k;
    part = PARTS[k] ?? '';
    const p = part;
    push(
      2,
      k === 0 ? `Split on "/" into ${PARTS.length} parts. Take part ${k}: ${quoted(p)}` : `Take part ${k}: ${quoted(p)}`,
      k === 0 ? `Режем по "/" на ${PARTS.length} частей. Берём часть ${k}: ${quoted(p)}` : `Берём часть ${k}: ${quoted(p)}`,
    );
    if (p === '' || p === '.') {
      const why =
        p === '.'
          ? ['"." is the folder we are already in', '"." — та папка, где мы и так стоим']
          : k === 0
            ? ['the path starts with "/", so the part before it is empty', 'путь начинается с "/", поэтому часть перед ним пустая']
            : k === PARTS.length - 1
              ? ['the slash at the end leaves an empty part', 'слеш в конце оставляет пустую часть']
              : ['two slashes in a row leave an empty part between them', 'два слеша подряд оставляют между собой пустую часть'];
      push(4, `Skip it: ${why[0]}`, `Пропускаем: ${why[1]}`);
      continue;
    }
    if (p === '..') {
      push(5, '".." means one folder up', '".." — это на папку выше');
      if (folders.length === 0) {
        push(
          6,
          '".." at the root: the stack is empty, there is no folder to go up from, so nothing changes',
          '".." в корне: стек пуст, выше подниматься некуда, поэтому ничего не меняется',
        );
        continue;
      }
      push(6, `There are ${folders.length} folders on the stack, so there is one to leave`, `В стеке папок: ${folders.length}, значит, есть из какой выйти`);
      const top = folders.pop() as [string, number];
      push(
        7,
        `Pop "${top[0]}": the folder entered last is the one ".." leaves`,
        `Снимаем "${top[0]}": ".." выходит из той папки, в которую зашли последней`,
        { popped: top },
      );
      continue;
    }
    folders.push([p, k]);
    push(9, `${quoted(p)} is a folder name: go into it, push it`, `${quoted(p)} — имя папки: заходим в неё, кладём в стек`, { pushed: true });
  }
  i = null;
  part = null;
  const result = simplify((folders ?? []).map(([n]) => n));
  push(10, `The parts are over: join what is left with "/" and return "${result}"`, `Части кончились: склеиваем то, что осталось, через "/" и возвращаем "${result}"`, {
    result,
  });
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'simplify-path',
  pattern: 'stack',
  titleRu: 'Упрощение пути',
  hook: T('Split on "/" and keep a stack of folders: ".." pops, "." and empty parts are skipped, O(n).', 'Делим путь по «/» и ведём стек папок: «..» снимает верхнюю, «.» и пустое пропускаем; O(n).'),
  label: T('One step back', 'Шаг назад'),
  retold: T(
    `You get an absolute Unix-style path. Write it the shortest way: one "/" between folders, none at the end, no "." (the current folder) and no ".." (the folder above, which at the root stays at the root). Our example: "${PATH}" becomes "${simplify(['srv', 'www', 'app'])}".`,
    `Дан абсолютный путь в стиле Unix. Нужно записать его кратко: один "/" между папками, без "/" в конце, без "." (текущая папка) и без ".." (папка выше; в корне остаёмся в корне). Наш пример: "${PATH}" превращается в "${simplify(['srv', 'www', 'app'])}".`,
  ),
  example: T(
    `"${PATH}", split on "/" into ${PARTS.length} parts; "" is an empty part. Below them is the stack of folders we are in, the newest on the right.`,
    `"${PATH}", разрезанный по "/" на ${PARTS.length} частей; "" — пустая часть. Под ними — стек папок, в которых мы стоим, самая новая справа.`,
  ),
  why: {
    en: [
      'The stack is the path so far: the folders from the root down to where we stand. Going into a folder pushes it, and ".." leaves the folder entered last, which is the top.',
      'Empty parts and "." do not move us, so they are skipped. ".." at the root has nothing to pop and is skipped too: above the root is still the root.',
      'Only folder names reach the stack, so joining it with "/" gives the shortest path, with no doubled slash and none at the end.',
    ],
    ru: [
      'Стек — это путь на сейчас: папки от корня до того места, где мы стоим. Зашли в папку — кладём её, а ".." выходит из папки, в которую зашли последней, то есть с верха.',
      'Пустые части и "." никуда не ведут, поэтому их пропускаем. ".." в корне снимать нечего, его тоже пропускаем: выше корня — снова корень.',
      'В стек попадают только имена папок, поэтому, склеив его через "/", получим кратчайший путь, без двойных слешей и без слеша в конце.',
    ],
  },
  complexity: T(
    'Time O(n) for a path of n characters: the split and the join each read it once, and each part is pushed or popped at most once. Memory O(n) for the parts and the stack.',
    'Время O(n) для пути из n символов: разрезание и склейка читают его по разу, а каждую часть кладём или снимаем не больше одного раза. Память O(n) на части и стек.',
  ),
  code: [
    'function simplifyPath(path):',
    '    folders = empty stack',
    '    for each part in split(path, "/"):',
    '        if part is "" or part is ".":',
    '            continue',
    '        if part is "..":',
    '            if folders is not empty:',
    '                pop from folders',
    '        else:',
    '            push part onto folders',
    '    return "/" + join(folders, "/")',
  ],
  legend: [
    ['new', T('not read yet', 'ещё не прочитана')],
    ['cur', T('part, read now; a folder just pushed', 'part, читаем сейчас; только что положенная папка')],
    ['out', T('read, nothing to keep', 'прочитана, хранить нечего')],
    ['fr', T('a folder on the stack', 'папка в стеке')],
    ['alt', T('popped by ".."', 'снята из-за ".."')],
    ['done', T('in the answer', 'в ответе')],
  ],
  frames,
  render(view, lang) {
    const ru = lang === 'ru';
    const a = array({ values: PARTS.map((p) => (p === '' ? '""' : p)), states: view.states, y: 22, w: 32, gap: 2, h: 34, ptrs: [[view.i, 'part']] });
    let s = a.svg;
    s += text(8, STACK_Y + 15, 'folders', 'th', 'start');
    if (!view.folders.length) s += text(X0, STACK_Y + 15, '—', 'ts', 'start');
    view.folders.forEach(([n, st], k) => (s += cell(X0 + k * (FW + FGAP), STACK_Y, FW, 30, st, n)));
    if (view.folders.length) s += text(X0 + view.folders.length * (FW + FGAP) + 2, STACK_Y + 15, ru ? '← верх' : '← top', 'ts', 'start');
    if (view.result !== null) s += text(8, OUT_Y + 15, 'return', 'th', 'start') + text(X0, OUT_Y + 15, `"${view.result}"`, 'th', 'start');
    return svg(OUT_Y + 36, s, `"${PATH}"`);
  },
  check(fs) {
    // Brute force: resolve the path with a plain list of names, one character at a time, never with split.
    const names: string[] = [];
    let name = '';
    for (const c of `${PATH}/`) {
      if (c !== '/') {
        name += c;
        continue;
      }
      if (name === '..') names.length = Math.max(0, names.length - 1);
      else if (name !== '' && name !== '.') names.push(name);
      name = '';
    }
    const want = `/${names.join('/')}`;
    const got = fs.at(-1)?.view.result;
    return got === want ? { ok: true } : { ok: false, msg: `answer ${show(got)}, brute force ${want}` };
  },
};

export default walkthrough;
