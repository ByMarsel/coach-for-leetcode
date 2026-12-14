import { T, svg, text, node, edge, array, show } from './core.ts';
import type { CellState, Frame, Pattern, Text } from './core.ts';

type View = { parent: number[]; cur: number[]; hot: number[] };

const N = 5;
const CONNECTIONS: [number, number][] = [[0, 1], [2, 1], [0, 2]];
const R = 15;
const X = (i: number): number => 80 + i * 56;
const rootOf = (parent: readonly number[], i: number): number => {
  const up = parent[i] ?? i;
  return up === i ? i : rootOf(parent, up);
};
const plural = (n: number, en: string, one: string, few: string, many: string): Text => {
  const m10 = n % 10;
  const m100 = n % 100;
  const ru = m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  return T(`${n} ${n === 1 ? en : `${en}s`}`, `${n} ${ru}`);
};

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const parent: number[] = [];
  let started = false;
  let groups: number | null = null;
  let a: number | null = null;
  let b: number | null = null;
  let rootA: number | null = null;
  let rootB: number | null = null;
  let x: number | null = null;
  let hot: number[] = [];
  const vars = (): [string, string][] => [
    ['parent', show(started ? parent : null)],
    ['groups', show(groups)],
    ['a', show(a)],
    ['b', show(b)],
    ['rootA', show(rootA)],
    ['rootB', show(rootB)],
    ['x', show(x)],
  ];
  const push = (line: number, cur: number[], en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: { parent: [...parent], cur: [...cur], hot: [...hot] } });

  const find = (start: number): number => {
    x = start;
    hot = [];
    push(11, [x], `Enter find(${x}): x = ${x}`, `Входим в find(${x}): x = ${x}`);
    while (parent[x] !== x) {
      push(12, [x], `${x} is not a root: parent[${x}] is ${parent[x]}`, `${x} — не корень: parent[${x}] = ${parent[x]}`);
      hot.push(x);
      x = parent[x] ?? x;
      push(13, [x], `Go up: x = ${x}`, `Поднимаемся: x = ${x}`);
    }
    push(12, [x], `${x} is the root: parent[${x}] is ${x}`, `${x} — корень: parent[${x}] = ${x}`);
    push(14, [x], `Return the root: ${x}`, `Возвращаем корень: ${x}`);
    const root = x;
    x = null;
    return root;
  };

  for (let i = 0; i < N; i++) parent.push(i);
  started = true;
  push(1, [], 'Each element is its own root', 'Каждый элемент — сам себе корень');
  groups = N;
  const elements = plural(N, 'element', 'элемент', 'элемента', 'элементов');
  const groupsNow = plural(N, 'group', 'группа', 'группы', 'групп');
  push(2, [], `${elements.en}, so ${groupsNow.en}`, `${elements.ru}, значит, ${groupsNow.ru}`);
  for (const [p, q] of CONNECTIONS) {
    a = p;
    b = q;
    rootA = null;
    rootB = null;
    hot = [];
    push(3, [a, b], `Connect ${a} and ${b}`, `Соединяем ${a} и ${b}`);
    rootA = find(a);
    push(4, [rootA], `The root of ${a} is ${rootA}: rootA = ${rootA}`, `Корень элемента ${a} — ${rootA}: rootA = ${rootA}`);
    rootB = find(b);
    push(5, [rootB], `The root of ${b} is ${rootB}: rootB = ${rootB}`, `Корень элемента ${b} — ${rootB}: rootB = ${rootB}`);
    hot = [];
    if (rootA === rootB) {
      push(6, [rootA], `Both roots are ${rootA}: already one group`, `У обоих корень ${rootA}: уже одна группа`);
      continue;
    }
    push(6, [rootA, rootB], `Roots ${rootA} and ${rootB} differ`, `Корни ${rootA} и ${rootB} разные`);
    parent[rootB] = rootA;
    hot = [rootB];
    push(7, [rootB], `Hang root ${rootB} under root ${rootA}`, `Подвешиваем корень ${rootB} под корень ${rootA}`);
    groups--;
    hot = [];
    push(8, [], `Two groups merged: groups = ${groups}`, `Две группы слились: groups = ${groups}`);
  }
  const members = new Map<number, number[]>();
  for (let i = 0; i < N; i++) {
    const r = rootOf(parent, i);
    members.set(r, [...(members.get(r) ?? []), i]);
  }
  const list = [...members.values()].map((m) => `{${m.join(', ')}}`).join(', ');
  const total = plural(groups, 'group', 'группа', 'группы', 'групп');
  push(9, [], `${total.en}: ${list}`, `${total.ru}: ${list}`);
  return f;
}

const pattern: Pattern<View> = {
  id: 'union-find',
  group: 'graphs',
  order: 6,
  name: T('Union-Find', 'Union-Find (СНМ)'),
  short: T('Who is connected as links are added', 'Кто с кем связан, когда связи добавляются'),
  example: T(
    `${N} computers, 0 to ${N - 1}, are joined by the cables ${CONNECTIONS.map(([a, b]) => `${a}–${b}`).join(', ')}. How many separate networks are there? Answer: 3: {0, 1, 2}, {3} and {4}.`,
    `${N} компьютеров, 0–${N - 1}, соединены кабелями ${CONNECTIONS.map(([a, b]) => `${a}–${b}`).join(', ')}. Сколько получилось отдельных сетей? Ответ: 3 — {0, 1, 2}, {3} и {4}.`,
  ),
  recognise: T(
    'items that only ever get connected, never split, and questions like "how many groups?", "are a and b connected?" or "which edge closes a cycle?".',
    'элементы, которые только соединяются и никогда не разъединяются, и вопросы вроде «сколько групп?», «связаны ли a и b?» или «какое ребро замыкает цикл?».',
  ),
  idea: T(
    'Each group is a tree, named by its root. To see if two items are in one group, compare their roots; to merge two groups, hang one root under the other. Nothing is relabelled or recounted.',
    'Каждая группа — дерево, а её имя — корень. Чтобы узнать, в одной ли группе два элемента, сравниваем их корни, а чтобы слить группы, подвешиваем один корень к другому. Ничего не перекрашиваем и не пересчитываем.',
  ),
  how: {
    en: [
      'Make every item its own group: parent[x] = x.',
      'Write find(x): follow parent until you reach an item that is its own parent. That item is the root.',
      'To connect a and b, find both roots. If they differ, set one root as the parent of the other and count one group less.',
      'Keep the trees flat: inside find, point each node you pass straight at the root, and hang the smaller tree under the bigger one.',
    ],
    ru: [
      'Сделай каждый элемент отдельной группой: parent[x] = x.',
      'Напиши find(x): иди по parent, пока не дойдёшь до элемента, который сам себе родитель. Это корень.',
      'Чтобы соединить a и b, найди оба корня. Если они разные, сделай один корень родителем другого и уменьши число групп на одну.',
      'Держи деревья плоскими: в find перевешивай каждый пройденный узел прямо на корень, а меньшее дерево подвешивай под большее.',
    ],
  },
  code: [
    'function countGroups(n, connections):',
    '    parent = [0, 1, ..., n - 1]',
    '    groups = n',
    '    for (a, b) in connections:',
    '        rootA = find(a)',
    '        rootB = find(b)',
    '        if rootA is not rootB:',
    '            parent[rootB] = rootA',
    '            groups = groups - 1',
    '    return groups',
    '',
    'function find(x):',
    '    while parent[x] is not x:',
    '        x = parent[x]',
    '    return x',
  ],
  legend: [['cur', T('looking at now', 'смотрим сейчас')], ['done', T('root of a group', 'корень группы')]],
  frames,
  render(view) {
    const depth = (i: number): number => {
      const up = view.parent[i] ?? i;
      return up === i ? 0 : 1 + depth(up);
    };
    const Y = (i: number): number => 26 + 48 * depth(i);
    const state = (i: number): CellState => (view.cur.includes(i) ? 'cur' : view.parent[i] === i ? 'done' : 'new');
    let s = '';
    view.parent.forEach((p, i) => {
      if (p !== i) s += edge(X(i), Y(i), X(p), Y(p), view.hot.includes(i) ? 'cur' : 'new', { r1: R, r2: R, arrow: true });
    });
    view.parent.forEach((_, i) => (s += node(X(i), Y(i), R, state(i), i)));
    s += text(8, 186, 'parent', 'th', 'start');
    s += array({ values: view.parent, states: view.parent.map((_, i) => state(i)), y: 166, w: 40, gap: 16, x0: 60 }).svg;
    return svg(214, s);
  },
  uses: [
    {
      name: T('Finding objects in a picture', 'Поиск объектов на картинке'),
      text: T(
        'OpenCV (connectedComponents) and SciPy (ndimage.label) find connected spots of pixels: neighbouring pixels are joined into one group, and then each group gets a number.',
        'OpenCV (connectedComponents) и SciPy (ndimage.label) находят связные пятна пикселей: соседние пиксели объединяют в одну группу, а потом каждой группе дают номер.',
      ),
    },
    {
      name: T('Splitting a photo into regions', 'Разбиение фото на области'),
      text: T(
        "Felzenszwalb's algorithm, which scikit-image has, merges neighbouring pixels into regions when they look alike, and keeps the regions in a union-find.",
        'Алгоритм Фельценшвальба, который есть в scikit-image, сливает соседние пиксели в области, если они похожи, и хранит области в Union-Find.',
      ),
    },
  ],
  thumb() {
    const e = (x1: number, y1: number, x2: number, y2: number): string => edge(x1, y1, x2, y2, 'new', { r1: 5, r2: 5 });
    return `<svg viewBox="0 0 48 32">${e(7, 25, 13, 8)}${e(19, 25, 13, 8)}${e(36, 25, 36, 8)}${node(13, 8, 5, 'done', '')}${node(7, 25, 5, 'new', '')}${node(19, 25, 5, 'new', '')}${node(36, 8, 5, 'done', '')}${node(36, 25, 5, 'cur', '')}</svg>`;
  },
  check(fs) {
    const adj = Array.from({ length: N }, (): number[] => []);
    for (const [p, q] of CONNECTIONS) {
      adj[p]?.push(q);
      adj[q]?.push(p);
    }
    const seen = new Set<number>();
    let brute = 0;
    for (let s = 0; s < N; s++) {
      if (seen.has(s)) continue;
      brute++;
      const todo = [s];
      seen.add(s);
      for (let u = todo.pop(); u !== undefined; u = todo.pop())
        for (const v of adj[u] ?? [])
          if (!seen.has(v)) {
            seen.add(v);
            todo.push(v);
          }
    }
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'groups')?.[1]);
    return got === brute ? { ok: true } : { ok: false, msg: `groups ${got}, brute force ${brute}` };
  },
};

export default pattern;
