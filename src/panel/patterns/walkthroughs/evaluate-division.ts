// 399. Evaluate Division, on our own example: each equation x / y = k is an arrow x → y with weight k and one back,
// y → x, with weight 1 / k. A query walks from its first variable to the second and multiplies the weights on the way;
// the walk for p / s first goes into the dead end u, backs out with -1 and goes on to s. A variable no equation names gives -1.
import { T, W, callStack, edge, node, row, show, svg, text } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';

const VARS = ['p', 'r', 's', 'u'] as const;
type V = (typeof VARS)[number];
// x / y = k, picked so that every product and every 1 / k is short in decimals.
const EQUATIONS: [V, V, number][] = [
  ['p', 'r', 5],
  ['r', 'u', 0.5],
  ['r', 's', 4],
];
// q is in no equation.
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

type View = {
  // Arrows added so far, by key; fresh: the one this step has just added or looks along.
  arrows: string[];
  fresh: string | null;
  // The dfs calls of the current query, outermost first.
  path: V[];
  visited: V[];
  dead: V[];
  deadArrows: string[];
  // What each finished call of this query returned.
  returned: Partial<Record<V, number>>;
  end: string | null;
  query: number | null;
  answers: number[];
};

const fmt = (n: number): string => String(n);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const graph = new Map<V, Arrow[]>();
  const added: string[] = [];
  let fresh: string | null = null;
  const path: { node: V; next: V | null; weight: number | null; rest: number | null }[] = [];
  let visited: Set<V> | null = null;
  let dead: V[] = [];
  let deadArrows: string[] = [];
  let returned: Partial<Record<V, number>> = {};
  let start: string | null = null;
  let end: string | null = null;
  let query: number | null = null;
  let answers: number[] | null = null;
  const calls = callStack();

  const push = (line: number, en: string, ru: string): void => {
    const top = path.at(-1);
    f.push({
      line,
      vars: [
        ['equations', `[${EQUATIONS.map(([x, y]) => `${x}/${y}`).join(', ')}]`],
        ['values', `[${EQUATIONS.map(([, , k]) => k).join(', ')}]`],
        ['queries', `[${QUERIES.map(([x, y]) => `${x}/${y}`).join(', ')}]`],
        ['start', show(start)],
        ['end', show(end)],
        ['node', show(top?.node)],
        ['next', show(top?.next)],
        ['weight', top?.weight === null || top?.weight === undefined ? '–' : fmt(top.weight)],
        ['rest', top?.rest === null || top?.rest === undefined ? '–' : fmt(top.rest)],
        ['visited', visited ? show(visited) : '–'],
        ['answers', answers ? show(answers) : '–'],
      ],
      cap: T(en, ru),
      view: {
        arrows: [...added],
        fresh,
        path: path.map((c) => c.node),
        visited: visited ? [...visited] : [],
        dead: [...dead],
        deadArrows: [...deadArrows],
        returned: { ...returned },
        end,
        query,
        answers: answers ? [...answers] : [],
      },
      calls: calls.snapshot(),
    });
  };

  const dfs = (x: V, to: V): number => {
    const me = { node: x, next: null as V | null, weight: null as number | null, rest: null as number | null };
    path.push(me);
    const record = calls.enter('dfs', x);
    const leave = (r: number): number => {
      returned[x] = r;
      if (r === -1) dead.push(x);
      fresh = null;
      path.pop();
      calls.leave();
      return r;
    };
    if (x === to) {
      push(14, `${x} is the end: the walk got from ${start} to ${to}`, `${x} — это end: обход дошёл от ${start} до ${to}`);
      record.ret = '1';
      push(15, `Return 1: ${to} / ${to} = 1`, `Возвращаем 1: ${to} / ${to} = 1`);
      return leave(1);
    }
    push(14, `${x} is not ${to}: look further`, `${x} — не ${to}: ищем дальше`);
    visited?.add(x);
    push(16, `Mark ${x} visited, so the walk never comes back to it`, `Отмечаем ${x} посещённой, чтобы обход к ней не возвращался`);
    let back = false;
    for (const a of graph.get(x) ?? []) {
      me.next = a.to;
      me.weight = a.w;
      me.rest = null;
      fresh = key(x, a.to);
      push(
        17,
        `${back ? `Back in dfs(${x}), next` : 'Next'} arrow ${x} → ${a.to}, weight ${fmt(a.w)}: ${x} / ${a.to} = ${fmt(a.w)}`,
        `${back ? `Снова в dfs(${x}), следующая` : 'Следующая'} стрелка ${x} → ${a.to}, вес ${fmt(a.w)}: ${x} / ${a.to} = ${fmt(a.w)}`,
      );
      back = false;
      if (visited?.has(a.to)) {
        push(18, `${a.to} is visited already: skip it`, `${a.to} уже посещена: пропускаем`);
        continue;
      }
      push(18, `${a.to} is not visited: go there`, `${a.to} ещё не посещена: идём туда`);
      push(19, `rest = dfs(${a.to}): look for ${a.to} / ${to}`, `rest = dfs(${a.to}): ищем ${a.to} / ${to}`);
      const r = dfs(a.to, to);
      me.rest = r;
      fresh = key(x, a.to);
      calls.back(`rest = ${fmt(r)}`);
      push(19, `Back in dfs(${x}): rest = ${fmt(r)}`, `Снова в dfs(${x}): rest = ${fmt(r)}`);
      if (r === -1) {
        deadArrows.push(key(x, a.to));
        push(
          20,
          `rest is -1: no way from ${a.to} to ${to}. Back out of the dead end and try the next arrow of ${x}`,
          `rest равно -1: из ${a.to} до ${to} не добраться. Выходим из тупика и пробуем следующую стрелку ${x}`,
        );
        back = true;
        continue;
      }
      push(20, `rest is ${fmt(r)}, not -1: ${a.to} / ${to} = ${fmt(r)}`, `rest равно ${fmt(r)}, а не -1: ${a.to} / ${to} = ${fmt(r)}`);
      const ans = a.w * r;
      record.ret = fmt(ans);
      push(
        21,
        `Return ${fmt(a.w)} × ${fmt(r)} = ${fmt(ans)}: ${x} / ${to} = (${x} / ${a.to}) × (${a.to} / ${to})`,
        `Возвращаем ${fmt(a.w)} × ${fmt(r)} = ${fmt(ans)}: ${x} / ${to} = (${x} / ${a.to}) × (${a.to} / ${to})`,
      );
      return leave(ans);
    }
    me.next = null;
    me.weight = null;
    me.rest = null;
    fresh = null;
    record.ret = '-1';
    push(
      22,
      `No arrows of ${x} left: ${x} is a dead end, return -1`,
      `Стрелок из ${x} больше нет: ${x} — тупик, возвращаем -1`,
    );
    return leave(-1);
  };

  const root = calls.enter('calcEquation', 'equations, queries');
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
    visited = null;
    dead = [];
    deadArrows = [];
    returned = {};
    push(6, `Query ${s} / ${t}`, `Запрос ${s} / ${t}`);
    const known = (v: string): v is V => graph.has(v as V);
    if (!known(s) || !known(t)) {
      const missing = known(s) ? t : s;
      push(
        7,
        `${missing} is not in the graph: no equation names it, so nothing is known about it`,
        `${missing} нет в графе: ни одно уравнение её не называет, о ней ничего не известно`,
      );
      answers.push(-1);
      push(8, `answers.add(-1): ${s} / ${t} cannot be found`, `answers.add(-1): ${s} / ${t} не найти`);
      continue;
    }
    push(7, `${s} and ${t} are both in the graph`, `${s} и ${t} обе есть в графе`);
    visited = new Set();
    push(
      10,
      `Walk from ${s} towards ${t} with a new empty visited: dfs(${s})`,
      `Идём из ${s} к ${t} с новым пустым visited: dfs(${s})`,
    );
    const r = dfs(s, t);
    answers.push(r);
    calls.back(fmt(r));
    push(10, `Back in calcEquation: ${s} / ${t} = ${fmt(r)}, answers.add(${fmt(r)})`, `Снова в calcEquation: ${s} / ${t} = ${fmt(r)}, answers.add(${fmt(r)})`);
  }
  query = null;
  start = null;
  end = null;
  visited = null;
  dead = [];
  deadArrows = [];
  returned = {};
  root.ret = show(answers);
  push(11, `Return ${show(answers)}`, `Возвращаем ${show(answers)}`);
  return f;
}

// The drawing: variables as nodes, each equation as two arrows bent apart, the weight beside each.
const R = 15;
const POS: Record<V, [number, number]> = { p: [50, 60], r: [180, 60], s: [310, 60], u: [180, 146] };
const CURVE = -12;
const ROWS_Y = 182;

function render(v: View, lang: 'en' | 'ru'): string {
  const top = v.path.at(-1);
  const pathArrows = new Set(v.path.slice(1).map((x, i) => key(v.path[i] as V, x)));
  let s = text(8, 14, EQUATIONS.map(eqText).join(', '), 'ts', 'start');
  for (const a of ARROWS) {
    const k = key(a.from, a.to);
    if (!v.arrows.includes(k)) continue;
    const kind: EdgeKind = k === v.fresh ? 'cur' : pathArrows.has(k) ? 'tree' : v.deadArrows.includes(k) ? 'out' : 'new';
    const [x1, y1] = POS[a.from];
    const [x2, y2] = POS[a.to];
    s += edge(x1, y1, x2, y2, kind, { r1: R, r2: R, arrow: true, curve: CURVE });
    // The weight sits outside the bend, on the side the arrow bulges to.
    const d = Math.hypot(x2 - x1, y2 - y1);
    const nx = (-(y2 - y1) / d) * Math.sign(CURVE);
    const ny = ((x2 - x1) / d) * Math.sign(CURVE);
    // Clear of the bend: beside an upright arrow the label's own half width counts too.
    const off = Math.abs(CURVE) / 2 + 8 + Math.abs(nx) * fmt(a.w).length * 3.3;
    s += text((x1 + x2) / 2 + nx * off, (y1 + y2) / 2 + ny * off, fmt(a.w), kind === 'cur' || kind === 'tree' ? 'th sm' : 'ts');
  }
  for (const x of VARS) {
    const st: CellState =
      x === top
        ? 'cur'
        : v.path.includes(x)
          ? 'fr'
          : v.dead.includes(x)
            ? 'out'
            : v.returned[x] !== undefined
              ? 'done'
              : x === v.end
                ? 'alt'
                : 'new';
    s += node(...POS[x], R, st, x);
    const r = v.returned[x];
    // Beside the node, on its left near the right edge of the drawing, so a long value such as ↑0.05 stays inside.
    if (r !== undefined)
      s += POS[x][0] > W - 70
        ? text(POS[x][0] - R - 3, POS[x][1] - R - 2, `↑${fmt(r)}`, 'th sm', 'end')
        : text(POS[x][0] + R + 3, POS[x][1] - R - 2, `↑${fmt(r)}`, 'th sm', 'start');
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
    lang === 'ru' ? 'вызовы dfs' : 'dfs calls',
    v.path.map((x, i): [string, CellState] => [x, i === v.path.length - 1 ? 'cur' : 'fr']),
    ROWS_Y + 76,
    { sub: lang === 'ru' ? 'вершина справа' : 'top on the right', x0: 124, w: 36 },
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
  return QUERIES.map(([s, t]) =>
    val.has(s) && val.has(t) && group.get(s) === group.get(t) ? (val.get(s) as number) / (val.get(t) as number) : -1,
  );
};

const walkthrough: Walkthrough<View> = {
  slug: 'evaluate-division',
  pattern: 'dfs',
  titleRu: 'Вычисление деления',
  hook: T('Equations become weighted arrows; DFS multiplies the weights along a path: O(q × (n + m)).', 'Уравнения — взвешенные рёбра графа; DFS перемножает веса вдоль пути, O(q × (n + m)).'),
  retold: T(
    `You get equations of the form x / y = k between variables, and queries x / y. Answer each query from the equations, or with -1 if they say nothing about it (a variable no equation names, or two variables no chain of equations links). Our equations: ${EQUATIONS.map(eqText).join(', ')}; queries: ${QUERIES.map(([x, y]) => `${x} / ${y}`).join(', ')}. The answers are [20, 0.05, -1].`,
    `Даны уравнения вида x / y = k между переменными и запросы x / y. На каждый запрос нужно ответить по уравнениям или вернуть -1, если из них ничего не следует (переменной нет ни в одном уравнении или две переменные не связаны цепочкой уравнений). Наши уравнения: ${EQUATIONS.map(eqText).join(', ')}; запросы: ${QUERIES.map(([x, y]) => `${x} / ${y}`).join(', ')}. Ответы — [20, 0.05, -1].`,
  ),
  example: T(
    `the equations ${EQUATIONS.map(eqText).join(', ')}; find p / s, s / p and p / q.`,
    `уравнения ${EQUATIONS.map(eqText).join(', ')}; найти p / s, s / p и p / q.`,
  ),
  why: {
    en: [
      'An arrow x → y with weight k says x / y = k, and the arrow back says y / x = 1 / k. Along a path the fractions chain: (p / r) × (r / s) = p / s, so the product of the weights is the answer.',
      'Depth-first search tries one arrow at a time; a branch that cannot reach the end, like u here, returns -1, and the walk goes on with the next arrow. visited keeps it from going round in circles.',
      'Only a variable that some equation names is in the graph, so a query about any other one is -1 straight away.',
    ],
    ru: [
      'Стрелка x → y с весом k значит x / y = k, а обратная — y / x = 1 / k. Вдоль пути дроби сокращаются: (p / r) × (r / s) = p / s, поэтому произведение весов и есть ответ.',
      'Поиск в глубину пробует стрелки по одной; ветка, из которой до end не дойти, как u здесь, возвращает -1, и обход идёт по следующей стрелке. visited не даёт ходить по кругу.',
      'В графе есть только переменные из уравнений, поэтому запрос про любую другую — сразу -1.',
    ],
  },
  complexity: T(
    'Time O(q × (n + m)), where n is the number of variables, m the number of equations and q the number of queries: each query is one walk that visits a variable at most once. Memory O(n + m) for the graph and visited.',
    'Время O(q × (n + m)), где n — число переменных, m — уравнений, q — запросов: каждый запрос — один обход, который заходит в переменную не больше одного раза. Память O(n + m) на граф и visited.',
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
    '        else:',
    '            answers.add(dfs(start, end, empty set))',
    '    return answers',
    '',
    'function dfs(node, end, visited):',
    '    if node == end:',
    '        return 1',
    '    visited.add(node)',
    '    for (next, weight) in graph[node]:',
    '        if next not in visited:',
    '            rest = dfs(next, end, visited)',
    '            if rest != -1:',
    '                return weight * rest',
    '    return -1',
  ],
  legend: [
    ['new', T('not visited', 'не посещена')],
    ['fr', T('on the path, waiting', 'на пути, ждёт')],
    ['cur', T('current call', 'текущий вызов')],
    ['alt', T('end, the variable to reach', 'end, куда идём')],
    ['done', T('returned node / end, ↑ beside it', 'вернула node / end, ↑ рядом')],
    ['out', T('dead end, returned -1', 'тупик, вернула -1')],
  ],
  // A path search with a stack of (variable, product), without recursion (MAR-288): loaded only when the reader switches to it.
  alt: { id: 'iterative', label: T('Iterative', 'Без рекурсии'), load: () => import('./iterative/evaluate-division.ts') },
  frames,
  render,
  check(fs) {
    const want = brute();
    const got = fs.at(-1)?.view.answers ?? [];
    const ok = got.length === want.length && got.every((x, i) => Math.abs(x - (want[i] as number)) < 1e-9);
    return ok ? { ok: true } : { ok: false, msg: `answers [${got.join(', ')}], brute force [${want.join(', ')}]` };
  },
};

export default walkthrough;
