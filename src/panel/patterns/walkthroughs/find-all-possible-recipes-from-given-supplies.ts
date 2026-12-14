// 2115. Find All Possible Recipes from Given Supplies, on our own example: an arrow from each ingredient to the
// recipes that need it, a count of missing ingredients per recipe, and the supplies as the first queue.
// Milk is neither a supply nor a recipe, so it never comes: the crepe stays one short, and the cake waits on the crepe.
import { T, cell, edge, row, svg } from '../core.ts';
import type { CellState, EdgeKind, Frame, Walkthrough } from '../core.ts';
import { joinWith } from './course-graph.ts';

const RECIPES = ['dough', 'pasta', 'crepe', 'cake'] as const;
const INGREDIENTS: Record<(typeof RECIPES)[number], readonly string[]> = {
  dough: ['flour', 'water'],
  pasta: ['dough', 'eggs'],
  crepe: ['flour', 'eggs', 'milk'],
  cake: ['crepe', 'sugar'],
};
const SUPPLIES = ['flour', 'water', 'eggs', 'sugar'] as const;
// Each item's box, left edge and top: supplies on the left, then the recipes they make.
const BW = 58;
const BH = 26;
const BOX: Record<string, [number, number]> = {
  flour: [8, 14],
  water: [8, 48],
  eggs: [8, 82],
  milk: [8, 116],
  sugar: [8, 150],
  dough: [148, 31],
  crepe: [148, 99],
  pasta: [292, 48],
  cake: [292, 133],
};
const ARROWS: [string, string][] = RECIPES.flatMap((r) => INGREDIENTS[r].map((i): [string, string] => [i, r]));
const ROWS_Y = 192;

type View = {
  states: Record<string, CellState>;
  missing: Record<string, number> | null;
  kinds: Record<string, EdgeKind>;
  queue: string[];
  made: string[];
  result: string[] | null;
};

const quoted = (s: string): string => `"${s}"`;
const list = (xs: readonly string[] | null): string => (xs === null ? '–' : `[${xs.map(quoted).join(', ')}]`);

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  const neededBy: Record<string, string[]> = {};
  for (const [i, r] of ARROWS) (neededBy[i] ??= []).push(r);
  const missing: Record<string, number> = {};
  const used = new Set<string>();
  let counted = false;
  let queue: string[] | null = null;
  let made: string[] | null = null;
  let item: string | null = null;
  let recipe: string | null = null;
  let arrow: string | null = null;
  let stuck: string[] = [];
  let result: string[] | null = null;
  const vars = (): [string, string][] => [
    ['missing', counted ? `{${RECIPES.map((r) => `${r}: ${missing[r]}`).join(', ')}}` : '–'],
    ['queue', list(queue)],
    ['made', list(made)],
    ['item', item === null ? '–' : quoted(item)],
    ['recipe', recipe === null ? '–' : quoted(recipe)],
  ];
  const push = (line: number, en: string, ru: string): void => {
    const states: Record<string, CellState> = {};
    for (const k of Object.keys(BOX)) states[k] = 'new';
    for (const k of stuck) states[k] = 'out';
    for (const k of queue ?? []) states[k] = 'fr';
    for (const k of made ?? []) if (!(queue ?? []).includes(k)) states[k] = 'done';
    if (item !== null) states[item] = 'cur';
    if (recipe !== null && !(queue ?? []).includes(recipe)) states[recipe] = 'alt';
    const kinds: Record<string, EdgeKind> = {};
    for (const k of used) kinds[k] = 'out';
    if (arrow) kinds[arrow] = 'cur';
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states,
        missing: counted ? { ...missing } : null,
        kinds,
        queue: [...(queue ?? [])],
        made: [...(made ?? [])],
        result: result && [...result],
      },
    });
  };

  push(
    1,
    'Draw an arrow from each ingredient to every recipe that needs it',
    'Проводим стрелку от каждого ингредиента к каждому рецепту, которому он нужен',
  );
  for (const r of RECIPES) missing[r] = INGREDIENTS[r].length;
  counted = true;
  push(
    2,
    `Count the ingredients each recipe still misses: ${RECIPES.map((r) => `${r} ${missing[r]}`).join(', ')}`,
    `Считаем, сколько ингредиентов не хватает каждому рецепту: ${RECIPES.map((r) => `${r} ${missing[r]}`).join(', ')}`,
  );
  queue = [...SUPPLIES];
  push(
    3,
    `What we have from the start goes to the queue: ${joinWith(SUPPLIES, 'and')}. Milk is not there`,
    `То, что есть с самого начала, — в очередь: ${joinWith(SUPPLIES, 'и')}. Молока (milk) среди них нет`,
  );
  made = [];
  push(4, 'Nothing is made yet', 'Пока ничего не приготовлено');
  for (;;) {
    const head = queue.shift();
    if (head === undefined) {
      item = null;
      recipe = null;
      arrow = null;
      stuck = ['milk', ...RECIPES.filter((r) => (missing[r] ?? 0) > 0)];
      push(
        5,
        'The queue is empty, and milk never came into it: it is not a supply and no recipe makes it. So crepe still misses 1, and cake waits for crepe',
        'Очередь пуста, а milk в ней так и не появилось: его нет в припасах, и ни один рецепт его не готовит. Поэтому crepe не хватает 1, а cake ждёт crepe',
      );
      break;
    }
    item = head;
    recipe = null;
    arrow = null;
    const users = neededBy[item] ?? [];
    push(
      6,
      users.length ? `Take ${item}: it is needed by ${joinWith(users, 'and')}` : `Take ${item}: no recipe needs it`,
      users.length ? `Берём ${item}: нужно для ${joinWith(users, 'и')}` : `Берём ${item}: не нужно ни одному рецепту`,
    );
    for (const r of users) {
      recipe = r;
      arrow = `${item}>${r}`;
      push(7, `Follow the arrow ${item} → ${r}`, `Идём по стрелке ${item} → ${r}`);
      const left = (missing[r] ?? 0) - 1;
      missing[r] = left;
      push(8, `${r} now misses ${left}`, `${r}: теперь не хватает ${left}`);
      if (left !== 0) {
        const rest = INGREDIENTS[r as (typeof RECIPES)[number]].filter((i) => !used.has(`${i}>${r}`) && i !== item);
        push(9, `${r} still waits for ${joinWith(rest, 'and')}`, `${r} ещё ждёт ${joinWith(rest, 'и')}`);
      } else {
        push(9, `${r} has every ingredient: it can be made`, `Для ${r} есть все ингредиенты: можно готовить`);
        made.push(r);
        push(10, `Add ${r} to the made recipes`, `Добавляем ${r} в приготовленное`);
        queue.push(r);
        push(
          11,
          `${r} is an ingredient too: put it at the back of the queue`,
          `${r} — тоже ингредиент: кладём в конец очереди`,
        );
      }
      used.add(arrow);
    }
  }
  result = [...made];
  push(12, `The answer: ${list(made)}`, `Ответ: ${list(made)}`);
  return f;
}

const walkthrough: Walkthrough<View> = {
  slug: 'find-all-possible-recipes-from-given-supplies',
  pattern: 'topological-sort',
  titleRu: 'Все возможные рецепты из имеющихся запасов',
  hook: T('Supplies start the queue; a recipe with 0 missing ingredients is made and queued: O(r + i + s).', 'Очередь начинается с запасов; рецепт без недостающих ингредиентов готов и встаёт в неё, O(r + i + s).'),
  retold: T(
    `You get a list of recipes, the ingredients of each recipe and the supplies you have plenty of. An ingredient is either a supply or another recipe, which has to be made first; anything else cannot be had. Return every recipe that can be made, in any order. Our example: ${RECIPES.map((r) => `${r} from ${INGREDIENTS[r].join(', ')}`).join('; ')}. The supplies: ${SUPPLIES.join(', ')}. The answer is dough and pasta.`,
    `Даны рецепты, ингредиенты каждого рецепта и припасы, которых сколько угодно. Ингредиент — это либо припас, либо другой рецепт, который нужно приготовить раньше; всё остальное взять негде. Нужно вернуть все рецепты, которые можно приготовить, в любом порядке. Наш пример: ${RECIPES.map((r) => `${r} из ${INGREDIENTS[r].join(', ')}`).join('; ')}. Припасы: ${SUPPLIES.join(', ')}. Ответ — dough и pasta.`,
  ),
  example: T(
    `Supplies on the left, recipes to the right, an arrow from each ingredient to the recipe that needs it. The number above a recipe is how many of its ingredients are still missing.`,
    `Слева припасы, правее рецепты, стрелка — от ингредиента к рецепту, которому он нужен. Число над рецептом — сколько его ингредиентов ещё не хватает.`,
  ),
  why: {
    en: [
      'A recipe reaches 0 missing only after each of its ingredients has come out of the queue, and only supplies and made recipes ever go into it.',
      'A made recipe goes into the queue like a supply, so a recipe that needs it, such as pasta after dough, gets its turn.',
      'An ingredient that is neither a supply nor a makeable recipe never comes out of the queue, so a recipe that needs it, and every recipe after it, keeps a count above 0. A loop of recipes stays above 0 the same way.',
    ],
    ru: [
      'У рецепта счётчик дойдёт до 0, только когда каждый его ингредиент выйдет из очереди, а в очередь попадают только припасы и приготовленные рецепты.',
      'Приготовленный рецепт идёт в очередь как припас, поэтому до рецепта, которому он нужен, тоже дойдёт очередь — как до пасты после теста.',
      'Ингредиент, которого нет в припасах и который нельзя приготовить, из очереди не выйдет никогда, поэтому у рецепта с ним — и у всех рецептов после него — счётчик остаётся больше 0. Так же выше 0 остаются рецепты, которые нужны друг другу по кругу.',
    ],
  },
  complexity: T(
    'Time O(r + i + s) for r recipes, i ingredients in all the lists and s supplies: each list entry becomes one arrow and is followed once, and each item enters the queue at most once. Memory O(r + i + s) for the arrows, the counts and the queue.',
    'Время O(r + i + s) для r рецептов, i ингредиентов во всех списках и s припасов: каждая запись в списках становится одной стрелкой, по ней проходим один раз, и каждый предмет попадает в очередь не больше одного раза. Память O(r + i + s) на стрелки, счётчики и очередь.',
  ),
  code: [
    'function findAllRecipes(recipes, ingredients, supplies):',
    '    neededBy = the recipes that need each ingredient',
    '    missing = number of ingredients of each recipe',
    '    queue = supplies',
    '    made = []',
    '    while queue is not empty:',
    '        item = queue.popFront()',
    '        for recipe in neededBy[item]:',
    '            decrease missing[recipe] by 1',
    '            if missing[recipe] is 0:',
    '                made.pushBack(recipe)',
    '                queue.pushBack(recipe)',
    '    return made',
  ],
  legend: [
    ['new', T('waits for ingredients', 'ждёт ингредиенты')],
    ['fr', T('in the queue: we have it', 'в очереди: это у нас есть')],
    ['cur', T('current item', 'текущий предмет')],
    ['alt', T('the recipe the arrow leads to', 'рецепт, куда ведёт стрелка')],
    ['done', T('made', 'приготовлен')],
    ['out', T('can never be had', 'не достать никогда')],
  ],
  frames,
  render(view, lang) {
    const isRu = lang === 'ru';
    let s = '';
    for (const [i, r] of ARROWS) {
      const [x1, y1] = BOX[i] ?? [0, 0];
      const [x2, y2] = BOX[r] ?? [0, 0];
      s += edge(x1 + BW, y1 + BH / 2, x2, y2 + BH / 2, view.kinds[`${i}>${r}`] ?? 'new', { arrow: true });
    }
    for (const [k, [x, y]] of Object.entries(BOX)) {
      s += cell(x, y, BW, BH, view.states[k] ?? 'new', k);
      if (view.missing && k in view.missing) s += cell(x + BW - 12, y - 12, 18, 16, 'new', view.missing[k]);
    }
    s += row(isRu ? 'очередь' : 'queue', view.queue, ROWS_Y, { sub: isRu ? 'начало слева' : 'front on the left', x0: 104, w: 58 });
    s += row(isRu ? 'готово' : 'made', view.made, ROWS_Y + 38, { x0: 104, w: 58, state: 'done' });
    return svg(ROWS_Y + 72, s, isRu ? 'Припасы и рецепты' : 'Supplies and recipes');
  },
  check(fs) {
    // Brute force: keep making any recipe whose ingredients are all at hand until nothing new can be made.
    const have = new Set<string>(SUPPLIES);
    for (let changed = true; changed; ) {
      changed = false;
      for (const r of RECIPES)
        if (!have.has(r) && INGREDIENTS[r].every((i) => have.has(i))) {
          have.add(r);
          changed = true;
        }
    }
    const want = RECIPES.filter((r) => have.has(r)).sort();
    const got: string[] | null | undefined = fs.at(-1)?.view.result;
    return got && [...got].sort().join() === want.join() ? { ok: true } : { ok: false, msg: `answer ${list(got ?? null)}, brute force ${list(want)}` };
  },
};

export default walkthrough;
