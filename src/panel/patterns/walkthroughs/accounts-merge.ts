// 721. Accounts Merge, on our own four accounts, all of them named Ann: an email seen a second time joins its account
// with the one that had it first. Account 2 shares no email with account 0 but still joins it, through account 1;
// account 3 has the same name and stays apart, since a name says nothing about who is who.
import { T, cell, show, svg, text } from '../core.ts';
import type { CellState, Frame, Walkthrough } from '../core.ts';
import { findLines, forest, rootOf, traceFind } from './union-find-forest.ts';
import type { Forest } from './union-find-forest.ts';

const ACCOUNTS: string[][] = [
  ['Ann', 'ann@home', 'ann@work'],
  ['Ann', 'a.k@uni', 'ann@work'],
  ['Ann', 'ak@mail', 'a.k@uni'],
  ['Ann', 'ann@x'],
];
const N = ACCOUNTS.length;
const NAMES = Array.from({ length: N }, (_, i) => String(i));
const CODE = [
  'function accountsMerge(accounts):',
  '    parent = [0, 1, ..., n - 1]',
  '    owner = empty map  // email → first account with it',
  '    for each account i and each email of it:',
  '        if email not in owner:',
  '            owner[email] = i',
  '        else:',
  '            rootO = find(owner[email])',
  '            rootI = find(i)',
  '            if rootO is not rootI:',
  '                parent[rootI] = rootO',
  '    groups = empty map  // root → set of emails',
  '    for i from 0 to n - 1:',
  '        root = find(i)',
  '        add emails of accounts[i] to groups[root]',
  '    return [name, sorted emails] for each group',
  '',
  'function find(x):',
  '    while parent[x] is not x:',
  '        x = parent[x]',
  '    return x',
];
const FIND = findLines(CODE);
const emailsOf = (i: number): string[] => ACCOUNTS[i]?.slice(1) ?? [];
const nameOf = (i: number): string => ACCOUNTS[i]?.[0] ?? '';
const quote = (a: readonly string[]): string => `[${a.map((s) => `"${s}"`).join(', ')}]`;
const input = ACCOUNTS.map(quote).join(', ');
// Plain string order, as sorted() gives: '.' comes before the letters.
const sorted = (a: Iterable<string>): string[] => [...a].sort((p, q) => (p < q ? -1 : p > q ? 1 : 0));

// Brute force: emails of one account are linked; a person is a connected set of emails, walked from each unseen one.
function mergeBrute(): string[][] {
  const seen = new Set<string>();
  const out: string[][] = [];
  for (let s = 0; s < N; s++)
    for (const start of emailsOf(s)) {
      if (seen.has(start)) continue;
      const found = new Set([start]);
      const todo = [start];
      for (let e = todo.pop(); e !== undefined; e = todo.pop())
        for (let i = 0; i < N; i++)
          if (emailsOf(i).includes(e))
            for (const o of emailsOf(i))
              if (!found.has(o)) {
                found.add(o);
                todo.push(o);
              }
      for (const e of found) seen.add(e);
      out.push([nameOf(s), ...sorted(found)]);
    }
  return out;
}
const canon = (xs: readonly string[][]): string => JSON.stringify(xs.map((x) => x.join(' ')).sort());
const WANT = mergeBrute();
const ANSWER = WANT.map(quote).join(', ');

type View = Forest & {
  // Emails in owner so far, in the order they came, with their account.
  owner: [string, number][];
  email: string | null;
  // The emails gathered under each root, in the order they came.
  groups: [number, string[]][];
  finished: boolean;
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: number[] = [];
  const owner = new Map<string, number>();
  let groups: Map<number, Set<string>> | null = null;
  let i: number | null = null;
  let email: string | null = null;
  let rootO: number | null = null;
  let rootI: number | null = null;
  let root: number | null = null;
  let x: number | null = null;
  let finished = false;
  const push = (line: number, cur: number[], hot: number[], en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['parent', show(parent)],
        ['i', show(i)],
        ['email', show(email)],
        ['rootO', show(rootO)],
        ['rootI', show(rootI)],
        ['root', show(root)],
        ['x', show(x)],
      ],
      cap: T(en, ru),
      view: {
        parent: [...parent],
        cur: [...cur],
        hot: [...hot],
        owner: [...owner.entries()],
        email,
        groups: groups ? [...groups.entries()].map(([r, s]): [number, string[]] => [r, [...s]]) : [],
        finished,
      },
    });
  };
  const call = (line: number, v: number, en: string, ru: string): number => {
    push(line, [v], [], en, ru);
    const r = traceFind(parent, v, FIND, NAMES, (ln, at, hot, en, ru) => {
      x = at;
      push(ln, [at], hot, en, ru);
    });
    x = null;
    return r;
  };

  for (let k = 0; k < N; k++) parent.push(k);
  push(1, [], [], `Each of the ${N} accounts is its own root`, `Каждый из ${N} аккаунтов — сам себе корень`);
  push(2, [], [], 'owner will say which account had an email first', 'owner будет помнить, у какого аккаунта email встретился первым');
  for (let a = 0; a < N; a++)
    for (const e of emailsOf(a)) {
      i = a;
      email = e;
      rootO = null;
      rootI = null;
      push(3, [a], [], `Account ${a} (${nameOf(a)}), email ${e}`, `Аккаунт ${a} (${nameOf(a)}), email ${e}`);
      const first = owner.get(e);
      if (first === undefined) {
        push(4, [a], [], `${e} is not in owner yet`, `${e} в owner ещё нет`);
        owner.set(e, a);
        push(5, [a], [], `owner[${e}] = ${a}`, `owner[${e}] = ${a}`);
        continue;
      }
      push(4, [a, first], [], `${e} is in owner already: account ${first} had it first`, `${e} уже есть в owner: он был первым у аккаунта ${first}`);
      push(6, [a, first], [], `So accounts ${first} and ${a} belong to one person`, `Значит, аккаунты ${first} и ${a} — один человек`);
      rootO = call(7, first, `Find the root of account ${first}, which had ${e} first`, `Ищем корень аккаунта ${first}, у которого ${e} был первым`);
      push(7, [rootO], [], `rootO = ${rootO}`, `rootO = ${rootO}`);
      rootI = call(8, a, `Find the root of account ${a}`, `Ищем корень аккаунта ${a}`);
      push(8, [rootI], [], `rootI = ${rootI}`, `rootI = ${rootI}`);
      if (rootO === rootI) {
        push(9, [rootO], [], `Both roots are ${rootO}: one person already`, `Оба корня — ${rootO}: это уже один человек`);
        continue;
      }
      const via = first !== rootO;
      push(
        9,
        [rootO, rootI],
        [],
        via
          ? `Roots ${rootO} and ${rootI} differ. Account ${a} shares no email with account ${rootO}, but reaches it through account ${first}`
          : `Roots ${rootO} and ${rootI} differ`,
        via
          ? `Корни ${rootO} и ${rootI} разные. У аккаунта ${a} нет общих email с аккаунтом ${rootO}, но он связан с ним через аккаунт ${first}`
          : `Корни ${rootO} и ${rootI} разные`,
      );
      parent[rootI] = rootO;
      push(10, [rootI], [rootI], `Hang root ${rootI} under root ${rootO}`, `Подвешиваем корень ${rootI} под корень ${rootO}`);
    }
  i = null;
  email = null;
  rootO = null;
  rootI = null;
  groups = new Map();
  const people = new Set(parent.map((_, k) => rootOf(parent, k))).size;
  push(
    11,
    [],
    [],
    `All emails are in: ${people} groups of accounts. Now gather the emails of each group under its root`,
    `Все email учтены: групп аккаунтов — ${people}. Теперь собираем email каждой группы под её корнем`,
  );
  for (let a = 0; a < N; a++) {
    i = a;
    root = null;
    push(12, [a], [], `Account ${a}: ${emailsOf(a).join(', ')}`, `Аккаунт ${a}: ${emailsOf(a).join(', ')}`);
    root = call(13, a, `Find the root of account ${a}`, `Ищем корень аккаунта ${a}`);
    push(13, [root], [], `root = ${root}`, `root = ${root}`);
    const set = groups.get(root) ?? new Set<string>();
    const fresh = emailsOf(a).filter((e) => !set.has(e));
    for (const e of emailsOf(a)) set.add(e);
    groups.set(root, set);
    const same = emailsOf(a).filter((e) => !fresh.includes(e));
    push(
      14,
      [root],
      [],
      `groups[${root}] = {${[...set].join(', ')}}${same.length ? `: ${same.join(', ')} is there already, a set keeps it once` : ''}`,
      `groups[${root}] = {${[...set].join(', ')}}${same.length ? `: ${same.join(', ')} там уже есть, множество хранит его один раз` : ''}`,
    );
  }
  i = null;
  root = null;
  finished = true;
  const n = groups.size;
  push(
    15,
    [],
    [],
    `Return ${n} people: ${ANSWER}. Account 3 is a different Ann: none of its emails is shared`,
    `Возвращаем ${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'человека' : 'человек'}: ${ANSWER}. Аккаунт 3 — другая Ann: ни одного общего email у него нет`,
  );
  return f;
}

// The forest of accounts on the left, owner on the right, the groups of emails below.
const LAYOUT = { names: NAMES, x0: 80, step: 44, r: 15, cellW: 34, top: 26, dy: 48, levels: 1, title: 'left' } as const;
const OX = 248;
const OY = 30;
const ROW = 23;

function render(view: View): string {
  const fo = forest(view, LAYOUT);
  let s = fo.svg + text(OX, OY - 16, 'owner', 'th', 'start');
  view.owner.forEach(([e, a], k) => {
    const y = OY + k * ROW;
    const st: CellState = e === view.email ? 'cur' : 'new';
    s += text(OX, y + 10, e, e === view.email ? 'th' : 't', 'start');
    s += cell(332, y, 24, 20, st, a);
  });
  const gy = fo.bottom + 22;
  s += text(8, gy, 'groups', 'th', 'start');
  if (!view.groups.length) s += text(80, gy, '—', 'ts', 'start');
  view.groups.forEach(([r, emails], k) => {
    const shown = view.finished ? sorted(emails) : emails;
    s += text(80, gy + k * 18, `${r}: {${shown.join(', ')}}`, 'ts', 'start');
  });
  // As many lines as there are people at the end: groups only grow while the run gathers them.
  return svg(gy + 18 * (WANT.length - 1) + 12, s, input);
}

const walkthrough: Walkthrough<View> = {
  slug: 'accounts-merge',
  pattern: 'union-find',
  titleRu: 'Объединение аккаунтов',
  hook: T('Union-find joins accounts that share an email, then groups emails by root: O(E·h + E log E).', 'Union-find склеивает аккаунты с общим email, потом письма группируются по корню — O(E·h + E log E).'),
  retold: T(
    `You get a list of accounts: each is a name followed by emails. Two accounts belong to one person when they share an email, also through other accounts; one name does not make one person. Merge the accounts of each person and return each person as the name followed by all their emails, sorted. Our example: ${input} → ${ANSWER}.`,
    `Дан список аккаунтов: в каждом имя, а за ним email. Два аккаунта принадлежат одному человеку, если у них есть общий email, в том числе через другие аккаунты; одно имя ещё не значит один человек. Нужно слить аккаунты каждого человека и вернуть его как имя и все его email по порядку. Наш пример: ${input} → ${ANSWER}.`,
  ),
  example: T(
    `${input}. All four are called Ann. Account 2 shares a.k@uni with account 1, and account 1 shares ann@work with account 0, so the three are one person; account 3 shares nothing.`,
    `${input}. Все четыре — Ann. Аккаунт 2 делит a.k@uni с аккаунтом 1, а аккаунт 1 делит ann@work с аккаунтом 0, поэтому все трое — один человек; у аккаунта 3 общего ничего нет.`,
  ),
  why: {
    en: [
      'Accounts are the items of the union-find. owner keeps the first account of every email, so an email seen again links the account to that first one, and links never break.',
      'Joining is catching: account 2 meets account 1, which is already under account 0, so all three end up under one root without account 2 ever meeting account 0.',
      'Grouping by the root of each account puts every email of a person in one place; the set drops the repeats, and only the name is taken from the account.',
    ],
    ru: [
      'Элементы Union-Find — аккаунты. owner хранит первый аккаунт каждого email, поэтому повторный email связывает аккаунт с тем первым, а связи не рвутся.',
      'Связь переходит дальше: аккаунт 2 встречает аккаунт 1, который уже под аккаунтом 0, и все трое оказываются под одним корнем, хотя аккаунт 2 с аккаунтом 0 не встречался.',
      'Группировка по корню аккаунта собирает все email человека в одном месте; множество убирает повторы, а из аккаунта берём только имя.',
    ],
  },
  complexity: T(
    'Time O(E · h + E log E) for E emails in all: up to two finds per email, as deep as the trees (up to the number of accounts here, almost a constant with re-hanging on the root and the smaller tree under the bigger), and the sort. Memory O(E) for owner and groups.',
    'Время O(E · h + E log E) для E email всего: до двух find на email глубиной с дерево (здесь до числа аккаунтов, почти константа, если перевешивать на корень и подвешивать меньшее дерево под большее), плюс сортировка. Память O(E) на owner и groups.',
  ),
  code: CODE,
  legend: [
    ['cur', T('looking at now', 'смотрим сейчас')],
    ['done', T('root of a group of accounts', 'корень группы аккаунтов')],
  ],
  frames,
  render,
  check(fs) {
    const last = fs.at(-1);
    if (last?.line !== 15 || !last.view.finished) return { ok: false, msg: 'the run does not end on the return' };
    const got = last.view.groups.map(([r, emails]: [number, string[]]) => [nameOf(r), ...sorted(emails)]);
    return canon(got) === canon(WANT) ? { ok: true } : { ok: false, msg: `got ${canon(got)}, brute force ${canon(WANT)}` };
  },
};

export default walkthrough;
