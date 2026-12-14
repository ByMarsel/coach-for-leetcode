import { T, svg, edge, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';

type View = { states: CellState[]; ptrs: [number | null, string][]; jump: [number, number] | null };

const NUMS = [1, 3, 1, 0, 2, 0, 0, 3];
const LAST = NUMS.length - 1;
const CW = 32;
const Y = 56;

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let reach = 0;
  let i: number | null = null;
  let stuck = false;
  const vars = (): [string, string][] => [['reach', show(reach)], ['i', show(i)]];
  const push = (line: number, en: string, ru: string, jump: [number, number] | null = null) => {
    const fin = line === 6;
    f.push({
      line,
      vars: vars(),
      cap: T(en, ru),
      view: {
        states: NUMS.map((_, j): CellState => {
          if (stuck || fin) return j <= reach ? 'done' : 'out';
          if (j === i) return 'cur';
          if (i !== null && j < i) return 'done';
          return j <= reach ? 'fr' : 'new';
        }),
        ptrs: [[i, 'i'], [reach, 'reach']],
        jump,
      },
    });
  };

  push(1, 'Only index 0 is reachable so far', 'Пока достижим только индекс 0');
  for (const [k, v] of NUMS.entries()) {
    i = k;
    push(2, `Index ${k}, value ${v}`, `Индекс ${k}, значение ${v}`);
    if (k > reach) {
      push(3, `${k} > ${reach}: index ${k} is out of reach`, `${k} > ${reach}: индекс ${k} недостижим`);
      stuck = true;
      push(4, 'Stuck: stop the loop', 'Застряли: выходим из цикла');
      break;
    }
    push(3, `${k} ≤ ${reach}: index ${k} is reachable`, `${k} ≤ ${reach}: индекс ${k} достижим`);
    const to = k + v;
    const old = reach;
    reach = Math.max(old, to);
    push(
      5,
      to > old ? `${k} + ${v} = ${to}: reach is now ${to}` : `${k} + ${v} = ${to}: reach stays ${old}`,
      to > old ? `${k} + ${v} = ${to}: теперь reach = ${to}` : `${k} + ${v} = ${to}: reach остаётся ${old}`,
      v ? [k, Math.min(to, LAST)] : null,
    );
  }
  push(
    6,
    reach >= LAST ? `${reach} ≥ ${LAST}: return true` : `${reach} < ${LAST}: return false`,
    reach >= LAST ? `${reach} ≥ ${LAST}: возвращаем true` : `${reach} < ${LAST}: возвращаем false`,
  );
  return f;
}

const pattern: Pattern<View> = {
  id: 'greedy',
  group: 'choices',
  order: 3,
  name: T('Greedy', 'Жадный алгоритм'),
  short: T('When the best move now never hurts later', 'Когда выгодный шаг сейчас не подведёт потом'),
  example: T(
    `you stand at index 0 of [${NUMS.join(', ')}]. Each number is the longest jump forward from its index. Can you reach the last index? Answer: no, you cannot get past index 6.`,
    `стоишь на индексе 0 массива [${NUMS.join(', ')}]. Каждое число — на сколько клеток вперёд можно прыгнуть отсюда самое большее. Можно ли допрыгать до последнего индекса? Ответ: нет, дальше индекса 6 не уйти.`,
  ),
  recognise: T(
    'an optimum where one choice at each step always looks safe: jump as far as you can, take the meeting that ends first.',
    'оптимум, где на каждом шаге один выбор кажется всегда верным: прыгнуть как можно дальше, взять встречу, которая кончается раньше всех.',
  ),
  idea: T(
    'At each step take what is best right now and never go back on it. It is far faster than trying everything, but it works only where the best step now never spoils the best overall answer.',
    'На каждом шаге берём то, что лучше всего сейчас, и не пересматриваем выбор. Это намного быстрее перебора, но работает только там, где выгодный сейчас шаг не мешает лучшему ответу в целом.',
  ),
  how: {
    en: [
      'Name the choice you make at each step: the farthest jump, the earliest end, the cheapest option.',
      'Check that it is safe: swapping it for any other choice never gives a better answer. If it can, use dynamic programming instead.',
      'Sort first if the choice depends on order: by end time, by deadline, by size.',
      'Make one pass with a single running value, and stop as soon as the answer is known.',
    ],
    ru: [
      'Назови выбор, который делаешь на каждом шаге: самый дальний прыжок, самый ранний конец, самый дешёвый вариант.',
      'Проверь, что он безопасен: замена на любой другой выбор не даёт ответа лучше. Если даёт, нужно динамическое программирование.',
      'Если выбор зависит от порядка, сначала отсортируй: по времени конца, по дедлайну, по размеру.',
      'Сделай один проход с одним текущим значением и остановись, как только ответ ясен.',
    ],
  },
  code: [
    'function canJump(nums):',
    '    reach = 0',
    '    for i from 0 to len(nums) - 1:',
    '        if i > reach:',
    '            break',
    '        reach = max(reach, i + nums[i])',
    '    return reach >= len(nums) - 1',
  ],
  legend: [
    ['new', T('not reachable yet', 'пока недостижим')],
    ['fr', T('reachable', 'достижим')],
    ['cur', T('current index i', 'текущий индекс i')],
    ['done', T('passed', 'пройден')],
    ['out', T('unreachable', 'недостижим')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, y: Y, w: CW, gap: 6, h: 36, x0: 31, ptrs: view.ptrs });
    let s = a.svg;
    if (view.jump) {
      const [from, to] = view.jump;
      s += edge(a.X(from) + CW / 2, Y - 22, a.X(to) + CW / 2, Y - 22, 'cur', { arrow: true, curve: -36 });
    }
    return svg(130, s);
  },
  uses: [
    {
      name: T('Compression', 'Сжатие'),
      text: T(
        'The Huffman code in zip, gzip and PNG is built greedily: the two rarest symbols are glued into one, again and again. Common symbols get short codes, rare ones long codes.',
        'Код Хаффмана в zip, gzip и PNG строится жадно: два самых редких символа склеивают в один, и так снова и снова. Частые символы получают короткие коды, редкие — длинные.',
      ),
    },
    {
      name: T('Routing', 'Маршрутизация'),
      text: T(
        "Routers running OSPF find shortest paths with Dijkstra's algorithm: each time they settle the nearest point not yet settled and never revisit it.",
        'Роутеры с протоколом OSPF строят кратчайшие пути алгоритмом Дейкстры: каждый раз окончательно фиксируют ближайшую ещё не зафиксированную точку и больше к ней не возвращаются.',
      ),
    },
  ],
  thumb() {
    const a = array({ values: ['', '', '', '', ''], states: ['done', 'cur', 'fr', 'fr', 'new'], y: 17, h: 12, w: 7.6, gap: 2, index: false, x0: 1 });
    return `<svg viewBox="0 0 48 32">${a.svg}${edge(14, 14, 34, 14, 'cur', { curve: -14 })}</svg>`;
  },
  check(fs) {
    const reached = NUMS.map((_, j) => j === 0);
    let most = 0;
    NUMS.forEach((v, j) => {
      if (!reached[j]) return;
      most = Math.max(most, j + v);
      for (let t = j + 1; t <= Math.min(j + v, LAST); t++) reached[t] = true;
    });
    const got = Number(fs.at(-1)?.vars.find(([k]) => k === 'reach')?.[1]);
    if (got !== most) return { ok: false, msg: `reach ${got}, brute force ${most}` };
    return (got >= LAST) === reached[LAST] ? { ok: true } : { ok: false, msg: `answer ${got >= LAST}, brute force ${reached[LAST]}` };
  },
};

export default pattern;
