import { T, svg, text, node, edge, pointer, show } from './core.ts';
import type { CellState, EdgeKind, Frame, Pattern } from './core.ts';
import dummy from './linked-list-dummy.ts';

const VALS = [5, 1, 8, 3, 6];
const N = VALS.length;
// The list has one none, drawn twice: on the left, where the reversed list ends,
// and on the right, where the original list ends.
const NONE_L = -1;
const NONE_R = N;
const R = 15;
const Y = 44;
const X = (i: number): number => (i === NONE_L ? 24 : i === NONE_R ? 336 : 76 + i * 52);
const BOX = 18;

type View = { next: number[]; prev: number | null; cur: number | null; nxt: number | null; done: number; hot: [number, EdgeKind] | null; head: boolean; end: boolean };

const name = (i: number | null): string => (i === null ? show(i) : i === NONE_L || i === NONE_R ? 'none' : String(VALS[i]));

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const next = VALS.map((_, i) => i + 1);
  let prev: number | null = null;
  let cur: number | null = null;
  let nxt: number | null = null;
  let done = 0;
  const push = (line: number, en: string, ru: string, hot: [number, EdgeKind] | null = null, end = false): void => {
    f.push({
      line,
      vars: [['prev', name(prev)], ['cur', name(cur)], ['next', name(nxt)]],
      cap: T(en, ru),
      view: { next: [...next], prev, cur, nxt, done, hot, head: line <= 2, end },
    });
  };

  prev = NONE_L;
  push(1, 'prev = none: the reversed part is empty, so it ends in none', 'prev = none: развёрнутая часть пуста и заканчивается на none');
  cur = 0;
  push(2, `cur = head, node ${name(cur)}`, `cur = head, узел ${name(cur)}`);
  for (;;) {
    if (cur === NONE_R) {
      push(3, 'cur is none: every node is turned around', 'cur стал none: все узлы развёрнуты');
      break;
    }
    push(3, `cur is ${name(cur)}, not none: turn it around`, `cur — ${name(cur)}, не none: разворачиваем его`);
    const c: number = cur;
    nxt = next[c] ?? NONE_R;
    push(
      4,
      `Save next = ${name(nxt)} first: the next line overwrites cur.next, and the rest of the list would be lost`,
      `Сначала запоминаем next = ${name(nxt)}: следующая строка затрёт cur.next, и остаток списка потеряется`,
      [c, 'alt'],
    );
    next[c] = prev;
    push(
      5,
      `cur.next = prev: ${name(c)} now points back to ${name(prev)}`,
      `cur.next = prev: теперь ${name(c)} указывает назад, на ${name(prev)}`,
      [c, 'cur'],
    );
    prev = c;
    done = c + 1;
    push(6, `prev = ${name(prev)}: the reversed part now starts at ${name(prev)}`, `prev = ${name(prev)}: развёрнутая часть теперь начинается с ${name(prev)}`);
    cur = nxt;
    push(7, `cur = next: move on to ${name(cur)}`, `cur = next: переходим к ${name(cur)}`);
  }
  const order: string[] = [];
  for (let i: number | null = prev; i !== null && i >= 0 && i < N; i = next[i] ?? null) order.push(name(i));
  push(8, `Return prev: the list now reads ${order.join(' → ')}`, `Возвращаем prev: теперь список читается как ${order.join(' → ')}`, null, true);
  return f;
}

const pattern: Pattern<View> = {
  id: 'linked-list',
  group: 'lists',
  order: 1,
  name: T('Linked list pointers', 'Указатели в связном списке'),
  short: T('Reversing, merging and inserting in a list', 'Разворот, слияние и вставка в списке'),
  label: T('Reverse', 'Разворот'),
  variants: [dummy],
  example: T(
    `reverse the linked list ${VALS.join(' → ')} in place: rewire the arrows without making new nodes. Answer: 6 → 3 → 8 → 1 → 5.`,
    `развернуть связный список ${VALS.join(' → ')} на месте: перецепить стрелки, не создавая новых узлов. Ответ: 6 → 3 → 8 → 1 → 5.`,
  ),
  recognise: T(
    'a linked list that must be reversed (whole, a part, or in groups of k), merged, split, reordered or cleaned of some nodes, in place; or a cache that moves items to the front, like LRU (a hash map plus a doubly linked list).',
    'связный список, который нужно развернуть (целиком, на отрезке или группами по k), слить, разделить, переставить или очистить от части узлов на месте; или кэш, который переносит элементы в начало, как LRU (хеш-таблица плюс двусвязный список).',
  ),
  idea: T(
    'List nodes are joined by links, so you change a list by re-linking, not by moving data: adding or removing a node is one action. The key is not to lose the rest of the list when you overwrite a link.',
    'Узлы списка соединены ссылками, поэтому список меняют, перецепляя ссылки, а не перекладывая данные: вставить или убрать узел — одно действие. Главное — не потерять остаток списка, когда перезаписываешь ссылку.',
  ),
  how: {
    en: [
      'Draw the nodes and arrows before and after. Name every pointer you must keep so nothing gets lost.',
      'Before you overwrite a .next, save the node it points to.',
      'Rewire in a fixed order, then move each pointer one step. Check the first node, the last node and an empty list.',
      'To reverse only a part (positions left..right, or each group of k), stop at the node before it, reverse the part with the same loop, then connect both ends back.',
    ],
    ru: [
      'Нарисуй узлы и стрелки до и после. Назови каждый указатель, который нужно сохранить, чтобы ничего не потерять.',
      'Прежде чем перезаписать .next, запомни узел, на который он указывает.',
      'Перецепляй в одном и том же порядке, потом сдвигай каждый указатель на шаг. Проверь первый узел, последний и пустой список.',
      'Чтобы развернуть только часть (позиции left..right или каждую группу из k), остановись на узле перед ней, разверни её тем же циклом и пришей оба конца обратно.',
    ],
  },
  code: [
    'function reverse(head):',
    '    prev = none',
    '    cur = head',
    '    while cur is not none:',
    '        next = cur.next',
    '        cur.next = prev',
    '        prev = cur',
    '        cur = next',
    '    return prev',
  ],
  legend: [
    ['new', T('not reached yet', 'ещё не дошли')],
    ['cur', T('cur', 'cur')],
    ['alt', T('next, saved', 'next, запомнили')],
    ['done', T('reversed, starts at prev', 'развёрнуты, начало в prev')],
  ],
  frames,
  render(view) {
    let s = '';
    const box = (i: number, st: CellState): string =>
      `<g class="st-${st} nil"><rect x="${X(i) - BOX}" y="${Y - 9}" width="${BOX * 2}" height="18" rx="5"/><text x="${X(i)}" y="${Y}" text-anchor="middle" dominant-baseline="central">none</text></g>`;
    view.next.forEach((j, i) => {
      const kind: EdgeKind = view.hot?.[0] === i ? view.hot[1] : j < i ? 'tree' : 'new';
      const toBox = j === NONE_L || j === NONE_R;
      s += edge(X(i), Y, j === NONE_L ? X(j) + BOX : j === NONE_R ? X(j) - BOX : X(j), Y, kind, { r1: R, r2: toBox ? 0 : R, arrow: true });
    });
    s += box(NONE_L, 'new') + box(NONE_R, 'new');
    VALS.forEach((v, i) => {
      const st: CellState = view.end || i < view.done ? 'done' : i === view.cur ? 'cur' : i === view.nxt ? 'alt' : 'new';
      s += node(X(i), Y, R, st, v);
    });
    if (view.head) s += text(X(0), Y - R - 11, 'head', 'ts');
    const names = new Map<number, string[]>();
    const add = (i: number | null, n: string): void => {
      if (i !== null) names.set(i, [...(names.get(i) ?? []), n]);
    };
    add(view.prev, 'prev');
    if (!view.end) {
      add(view.cur, 'cur');
      if (view.nxt !== view.cur) add(view.nxt, 'next');
    }
    for (const [i, list] of names) s += pointer(X(i), Y + R + 5, list.join(', '));
    return svg(Y + R + 46, s);
  },
  uses: [
    {
      name: T('The Linux kernel', 'Ядро Linux'),
      text: T(
        'The kernel keeps processes, open files and much more in linked lists (struct list_head). Taking a process off a queue means re-linking two links, with nothing moved.',
        'Процессы, открытые файлы и многое другое ядро держит в связных списках (struct list_head). Убрать процесс из очереди — значит перецепить две ссылки, ничего не сдвигая.',
      ),
    },
    {
      name: T('memcached', 'memcached'),
      text: T(
        'Entries sit in a doubly linked list from recently used to long unused. A used entry is moved to the front, and when memory runs out, the tail is dropped.',
        'Записи лежат в двусвязном списке от недавно использованных к давним. Использованную запись перецепляют в начало, а когда память кончается, выкидывают хвост.',
      ),
    },
    {
      name: T('Memory allocation', 'Выделение памяти'),
      text: T(
        'malloc in glibc keeps free chunks of memory in linked lists. Freeing a chunk links it into a list; allocating one unlinks it.',
        'malloc в glibc хранит свободные куски памяти в связных списках. Освободить кусок — прицепить его к списку, выделить — отцепить.',
      ),
    },
  ],
  thumb() {
    const xs = [7, 24, 41];
    let s = edge(xs[1] ?? 0, 16, xs[0] ?? 0, 16, 'tree', { r1: 5.5, r2: 5.5 }) + edge(xs[1] ?? 0, 16, xs[2] ?? 0, 16, 'new', { r1: 5.5, r2: 5.5 });
    s += node(xs[0] ?? 0, 16, 5.5, 'done', '') + node(xs[1] ?? 0, 16, 5.5, 'cur', '') + node(xs[2] ?? 0, 16, 5.5, 'new', '');
    return `<svg viewBox="0 0 48 32">${s}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const got: number[] = [];
    for (let i = last.view.prev; i !== null && i >= 0 && i < N && got.length <= N; i = last.view.next[i] ?? null) got.push(VALS[i] ?? NaN);
    const want = [...VALS].reverse();
    return last.line === 8 && show(got) === show(want) ? { ok: true } : { ok: false, msg: `list ${show(got)}, brute force ${show(want)}` };
  },
};

export default pattern;
