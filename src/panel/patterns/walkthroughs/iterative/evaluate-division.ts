// 399. Evaluate Division without recursion (MAR-288), on the same equations and queries as the recursive walkthrough.
// A query searches for a path with a stack of pairs (variable, product): the product is start / variable, the weights
// multiplied along the way. For p / s the stack takes s off before u, as s was pushed last; for s / p it takes the dead
// end u first, which simply pushes nothing, and p comes next. No -1 has to come back from a dead end.
import { T, W, edge, node, row, show, svg, text } from '../../core.ts';
import type { AltRun, CellState, ContentLang, EdgeKind, Frame } from '../../core.ts';

const VARS = ['p', 'r', 's', 'u'] as const;
type V = (typeof VARS)[number];
const EQUATIONS: [V, V, number][] = [
  ['p', 'r', 5],
  ['r', 'u', 0.5],
  ['r', 's', 4],
];
const QUERIES: [string, string][] = [
  ['p', 's'],
  ['s', 'p'],
  ['p', 'q'],
];

type Arrow = { from: V; to: V; w: number };
const ARROWS: Arrow[] = EQUATIONS.flatMap(([x, y, k]): Arrow[] => [
  { from: x, to: y, w: k },
  { from: y, to: x, w: 1 / k },
]);
const key = (from: V, to: V): string => `${from}>${to}`;
const eqText = ([x, y, k]: [V, V, number]): string => `${x} / ${y} = ${k}`;
const fmt = (n: number): string => String(n);

type Entry = { v: V; product: number };
type View = {
  arrows: string[];
  fresh: string | null;
  // Arrows along which this query pushed a variable.
  pushedBy: string[];
  stack: Entry[];
  cur: V | null;
  // Variables whose arrows this query has looked along; dead: looked along them and pushed nothing. The end, once
  // found, is not among them: the search stops on it.
  scanned: V[];
  dead: V[];
  // start / v for each variable pushed in this query.
  products: Partial<Record<V, number>>;
  start: string | null;
  end: string | null;
  query: number | null;
  answers: number[];
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const graph = new Map<V, Arrow[]>();
  const added: string[] = [];
  let fresh: string | null = null;
  let pushedBy: string[] = [];
  const stack: Entry[] = [];
  let stackOn = false;
  let cur: Entry | null = null;
  let nextArrow: Arrow | null = null;
  let visited: Set<V> | null = null;
  let scanned: V[] = [];
  let dead: V[] = [];
  let products: Partial<Record<V, number>> = {};
  let start: string | null = null;
  let end: string | null = null;
  let answer: number | null = null;
  let query: number | null = null;
  let answers: number[] | null = null;

  const push = (line: number, en: string, ru: string): void => {
    f.push({
      line,
      vars: [
        ['equations', `[${EQUATIONS.map(([x, y]) => `${x}/${y}`).join(', ')}]`],
        ['values', `[${EQUATIONS.map(([, , k]) => k).join(', ')}]`],
        ['queries', `[${QUERIES.map(([x, y]) => `${x}/${y}`).join(', ')}]`],
        ['start', show(start)],
        ['end', show(end)],
        ['answer', answer === null ? '–' : fmt(answer)],
        ['visited', visited ? show(visited) : '–'],
        ['stack', stackOn ? `[${stack.map((e) => `(${e.v}, ${fmt(e.product)})`).join(', ')}]` : '–'],
        ['node', cur ? cur.v : '–'],
        ['product', cur ? fmt(cur.product) : '–'],
        ['next', nextArrow ? nextArrow.to : '–'],
        ['weight', nextArrow ? fmt(nextArrow.w) : '–'],
        ['answers', answers ? show(answers) : '–'],
      ],
      cap: T(en, ru),
      view: {
        arrows: [...added],
        fresh,
        pushedBy: [...pushedBy],
        stack: stack.map((e) => ({ ...e })),
        cur: cur?.v ?? null,
        scanned: [...scanned],
        dead: [...dead],
        products: { ...products },
        start,
        end,
        query,
        answers: answers ? [...answers] : [],
      },
    });
  };

  push(1, 'graph = empty map: for each variable, its arrows', 'graph = пустой словарь: для каждой переменной — её стрелки');
  for (const [x, y, k] of EQUATIONS) {
    const add = (from: V, to: V, w: number): void => {
      graph.set(from, [...(graph.get(from) ?? []), { from, to, w }]);
      added.push(key(from, to));
      fresh = key(from, to);
    };
    add(x, y, k);
    push(3, `${x} / ${y} = ${k}: an arrow ${x} → ${y} with weight ${k}`, `${x} / ${y} = ${k}: стрелка ${x} → ${y} с весом ${k}`);
    add(y, x, 1 / k);
    push(
      4,
      `And back: ${y} / ${x} = 1 / ${k} = ${fmt(1 / k)}, an arrow ${y} → ${x} with weight ${fmt(1 / k)}`,
      `И обратно: ${y} / ${x} = 1 / ${k} = ${fmt(1 / k)}, стрелка ${y} → ${x} с весом ${fmt(1 / k)}`,
    );
  }
  fresh = null;
  answers = [];
  push(5, 'The graph is ready. answers = []', 'Граф готов. answers = []');
  for (const [i, [s, t]] of QUERIES.entries()) {
    query = i;
    start = s;
    end = t;
    answer = null;
    visited = null;
    stackOn = false;
    stack.length = 0;
    cur = null;
    nextArrow = null;
    scanned = [];
    dead = [];
    pushedBy = [];
    products = {};
    fresh = null;
    push(6, `Query ${s} / ${t}`, `Запрос ${s} / ${t}`);
    const known = (v: string): v is V => graph.has(v as V);
    if (!known(s) || !known(t)) {
      const missing = known(s) ? t : s;
      push(7, `${missing} is not in the graph: no equation names it`, `${missing} нет в графе: ни одно уравнение её не называет`);
      answers.push(-1);
      push(8, `answers.add(-1): ${s} / ${t} cannot be found`, `answers.add(-1): ${s} / ${t} не найти`);
      push(9, 'On to the next query', 'К следующему запросу');
      continue;
    }
    push(7, `${s} and ${t} are both in the graph`, `${s} и ${t} обе есть в графе`);
    answer = -1;
    push(10, `answer = -1 until a path from ${s} to ${t} is found`, `answer = -1, пока не найден путь из ${s} в ${t}`);
    visited = new Set([s]);
    push(11, `visited = {${s}}: a variable goes in when it is pushed, so it is pushed once`, `visited = {${s}}: переменная попадает сюда, когда её кладут в стек, поэтому её кладут один раз`);
    stackOn = true;
    stack.push({ v: s, product: 1 });
    products[s] = 1;
    push(12, `stack = [(${s}, 1)]: ${s} / ${s} = 1`, `stack = [(${s}, 1)]: ${s} / ${s} = 1`);
    for (;;) {
      cur = null;
      nextArrow = null;
      fresh = null;
      if (!stack.length) {
        push(13, `The stack is empty: no path from ${s} to ${t}`, `Стек пуст: пути из ${s} в ${t} нет`);
        break;
      }
      push(13, `The stack holds ${stack.length === 1 ? 'one pair' : `${stack.length} pairs`}: go on`, `В стеке ${stack.length === 1 ? 'одна пара' : `${stack.length} пары`}: продолжаем`);
      const e = stack.pop() as Entry;
      cur = e;
      push(
        14,
        `Take (${e.v}, ${fmt(e.product)}) off the top: ${s} / ${e.v} = ${fmt(e.product)}`,
        `Снимаем (${e.v}, ${fmt(e.product)}) с вершины: ${s} / ${e.v} = ${fmt(e.product)}`,
      );
      if (e.v === t) {
        push(15, `${e.v} is the end: the path from ${s} to ${t} is found`, `${e.v} — это end: путь из ${s} в ${t} найден`);
        answer = e.product;
        push(16, `answer = ${fmt(e.product)}: ${s} / ${t} = ${fmt(e.product)}`, `answer = ${fmt(e.product)}: ${s} / ${t} = ${fmt(e.product)}`);
        const left = stack.map((x) => x.v);
        push(
          17,
          left.length ? `Stop the search: ${left.join(', ')} ${left.length === 1 ? 'stays' : 'stay'} on the stack, never looked at` : 'Stop the search',
          left.length ? `Останавливаем поиск: ${left.join(', ')} так и ${left.length === 1 ? 'остаётся' : 'остаются'} в стеке` : 'Останавливаем поиск',
        );
        break;
      }
      scanned.push(e.v);
      push(15, `${e.v} is not ${t}: look along its arrows`, `${e.v} — не ${t}: смотрим её стрелки`);
      let any = false;
      for (const a of graph.get(e.v) ?? []) {
        nextArrow = a;
        fresh = key(e.v, a.to);
        push(18, `Arrow ${e.v} → ${a.to}, weight ${fmt(a.w)}: ${e.v} / ${a.to} = ${fmt(a.w)}`, `Стрелка ${e.v} → ${a.to}, вес ${fmt(a.w)}: ${e.v} / ${a.to} = ${fmt(a.w)}`);
        if (visited.has(a.to)) {
          push(19, `${a.to} is visited already: skip it`, `${a.to} уже посещена: пропускаем`);
          continue;
        }
        push(19, `${a.to} is not visited`, `${a.to} ещё не посещена`);
        visited.add(a.to);
        push(20, `Add ${a.to} to visited`, `Добавляем ${a.to} в visited`);
        const p = e.product * a.w;
        stack.push({ v: a.to, product: p });
        products[a.to] = p;
        pushedBy.push(key(e.v, a.to));
        any = true;
        push(
          21,
          `Push (${a.to}, ${fmt(e.product)} × ${fmt(a.w)} = ${fmt(p)}): ${s} / ${a.to} = (${s} / ${e.v}) × (${e.v} / ${a.to})`,
          `Кладём (${a.to}, ${fmt(e.product)} × ${fmt(a.w)} = ${fmt(p)}): ${s} / ${a.to} = (${s} / ${e.v}) × (${e.v} / ${a.to})`,
        );
      }
      nextArrow = null;
      fresh = null;
      if (!any) {
        dead.push(e.v);
        push(
          18,
          `Every arrow of ${e.v} leads to a visited variable: a dead end. It pushes nothing, and the next pair on the stack is the other branch`,
          `Все стрелки из ${e.v} ведут в посещённые переменные: тупик. Она ничего не кладёт, а следующая пара в стеке — другая ветка`,
        );
      } else push(18, `Every arrow of ${e.v} is checked`, `Все стрелки из ${e.v} проверены`);
    }
    cur = null;
    answers.push(answer ?? -1);
    push(22, `answers.add(${fmt(answer ?? -1)})`, `answers.add(${fmt(answer ?? -1)})`);
  }
  query = null;
  start = null;
  end = null;
  answer = null;
  visited = null;
  stackOn = false;
  stack.length = 0;
  scanned = [];
  dead = [];
  pushedBy = [];
  products = {};
  push(23, `Return ${show(answers)}: the same answers as with recursion`, `Возвращаем ${show(answers)}: те же ответы, что и с рекурсией`);
  return f;
}

const R = 15;
const POS: Record<V, [number, number]> = { p: [50, 60], r: [180, 60], s: [310, 60], u: [180, 146] };
const CURVE = -12;
const ROWS_Y = 182;

function render(v: View, lang: ContentLang): string {
  let s = text(8, 14, EQUATIONS.map(eqText).join(', '), 'ts', 'start');
  for (const a of ARROWS) {
    const k = key(a.from, a.to);
    if (!v.arrows.includes(k)) continue;
    const kind: EdgeKind = k === v.fresh ? 'cur' : v.pushedBy.includes(k) ? 'tree' : 'new';
    const [x1, y1] = POS[a.from];
    const [x2, y2] = POS[a.to];
    s += edge(x1, y1, x2, y2, kind, { r1: R, r2: R, arrow: true, curve: CURVE });
    const d = Math.hypot(x2 - x1, y2 - y1);
    const nx = (-(y2 - y1) / d) * Math.sign(CURVE);
    const ny = ((x2 - x1) / d) * Math.sign(CURVE);
    const off = Math.abs(CURVE) / 2 + 8 + Math.abs(nx) * fmt(a.w).length * 3.3;
    s += text((x1 + x2) / 2 + nx * off, (y1 + y2) / 2 + ny * off, fmt(a.w), kind === 'cur' || kind === 'tree' ? 'th sm' : 'ts');
  }
  const onStack = new Set(v.stack.map((e) => e.v));
  for (const x of VARS) {
    const st: CellState =
      x === v.cur ? 'cur' : onStack.has(x) ? 'fr' : v.dead.includes(x) ? 'out' : v.scanned.includes(x) ? 'done' : x === v.end ? 'alt' : 'new';
    s += node(...POS[x], R, st, x);
    const p = v.products[x];
    // start / x where no weight sits: under p and s, over r, right of u.
    if (p !== undefined && v.start !== null) {
      const label = `${v.start}/${x}=${fmt(p)}`;
      const [nx, ny] = POS[x];
      s +=
        x === 'u'
          ? text(nx + R + 6, ny, label, 'th sm', 'start')
          : text(Math.min(Math.max(nx, 36), W - 36), x === 'r' ? ny - R - 12 : ny + R + 12, label, 'th sm');
    }
  }
  const q = v.query;
  s += row(
    'queries',
    QUERIES.map(([a, b], i): [string, CellState] => [`${a}/${b}`, q === i ? 'cur' : i < v.answers.length ? 'done' : 'new']),
    ROWS_Y,
    { x0: 124, w: 52 },
  );
  s += row('answers', v.answers.map((x): [string, CellState] => [fmt(x), 'done']), ROWS_Y + 38, { x0: 124, w: 52 });
  s += row(
    lang === 'ru' ? 'стек' : 'stack',
    v.stack.map((e, i): [string, CellState] => [`${e.v}, ${fmt(e.product)}`, i === v.stack.length - 1 ? 'alt' : 'fr']),
    ROWS_Y + 76,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 62 },
  );
  return svg(ROWS_Y + 114, s, EQUATIONS.map(eqText).join(', '));
}

// Brute force: give every variable a value that satisfies its equations (the first one in a group gets 1),
// then x / y is a ratio of two values, or -1 when no equation links the two.
const brute = (): number[] => {
  const val = new Map<string, number>();
  const group = new Map<string, number>();
  let groups = 0;
  for (const [x] of EQUATIONS) {
    if (val.has(x)) continue;
    val.set(x, 1);
    group.set(x, groups);
    for (let changed = true; changed; ) {
      changed = false;
      for (const [p, q, k] of EQUATIONS) {
        if (val.has(p) && !val.has(q)) val.set(q, (val.get(p) as number) / k);
        else if (val.has(q) && !val.has(p)) val.set(p, (val.get(q) as number) * k);
        else continue;
        group.set(p, groups);
        group.set(q, groups);
        changed = true;
      }
    }
    groups++;
  }
  return QUERIES.map(([s, t]) => (val.has(s) && val.has(t) && group.get(s) === group.get(t) ? (val.get(s) as number) / (val.get(t) as number) : -1));
};

const alt: AltRun<View> = {
  example: T(
    `the same equations ${EQUATIONS.map(eqText).join(', ')} and queries p / s, s / p, p / q, without recursion: each query searches for a path with a stack of (variable, product so far).`,
    `те же уравнения ${EQUATIONS.map(eqText).join(', ')} и запросы p / s, s / p, p / q, без рекурсии: каждый запрос ищет путь со стеком пар (переменная, произведение на сейчас).`,
  ),
  why: {
    en: [
      'Each pair on the stack carries start / variable, the product of the weights on the way to it, so the pair for end holds the answer: (p / r) × (r / s) = p / s.',
      'A dead end like u pushes nothing, and the next pair on the stack is the other branch: no -1 has to come back from it, as it does with recursion.',
      'A variable goes into visited when it is pushed, so each one is pushed once per query and the search never goes round in circles.',
    ],
    ru: [
      'Каждая пара в стеке несёт start / переменная — произведение весов на пути к ней, поэтому в паре для end лежит ответ: (p / r) × (r / s) = p / s.',
      'Тупик вроде u ничего не кладёт, и следующая пара в стеке — другая ветка: возвращать из него -1, как в рекурсии, не нужно.',
      'Переменная попадает в visited, когда её кладут в стек, поэтому за запрос её кладут один раз, и поиск не ходит по кругу.',
    ],
  },
  complexity: T(
    'Time O(q × (n + m)), where n is the number of variables, m the number of equations and q the number of queries: each query pushes a variable at most once. Memory O(n + m) for the graph, visited and the stack, and no call stack.',
    'Время O(q × (n + m)), где n — число переменных, m — уравнений, q — запросов: за запрос каждая переменная попадает в стек не больше одного раза. Память O(n + m) на граф, visited и стек, а стека вызовов нет.',
  ),
  code: [
    'function calcEquation(equations, values, queries):',
    '    graph = empty map  // variable → its (next, weight)',
    '    for each equation x / y = k:',
    '        graph[x].add((y, k))',
    '        graph[y].add((x, 1 / k))',
    '    answers = []',
    '    for each query start / end:',
    '        if start not in graph or end not in graph:',
    '            answers.add(-1)',
    '            continue',
    '        answer = -1',
    '        visited = {start}',
    '        stack = [(start, 1)]  // (variable, start / it)',
    '        while stack is not empty:',
    '            node, product = stack.pop()',
    '            if node == end:',
    '                answer = product',
    '                break',
    '            for (next, weight) in graph[node]:',
    '                if next not in visited:',
    '                    visited.add(next)',
    '                    stack.push((next, product * weight))',
    '        answers.add(answer)',
    '    return answers',
  ],
  legend: [
    ['new', T('not reached in this query', 'в этом запросе не дошли')],
    ['fr', T('on the stack, start / it beside', 'в стеке, рядом — start / она')],
    ['cur', T('pair just taken off the stack', 'пара, только что снятая со стека')],
    ['alt', T('end: the variable to reach, then found; the top of the stack', 'end: куда идём, потом найденная; вершина стека')],
    ['done', T('taken off the stack, its arrows looked along', 'снята со стека, её стрелки просмотрены')],
    ['out', T('dead end: pushed nothing', 'тупик: ничего не положила')],
  ],
  frames,
  render,
  answer: (fs) => show(fs.at(-1)?.view.answers),
  check(fs) {
    const want = brute();
    const got = fs.at(-1)?.view.answers ?? [];
    const ok = got.length === want.length && got.every((x, i) => Math.abs(x - (want[i] as number)) < 1e-9);
    return ok ? { ok: true } : { ok: false, msg: `answers [${got.join(', ')}], brute force [${want.join(', ')}]` };
  },
};

export default alt;
