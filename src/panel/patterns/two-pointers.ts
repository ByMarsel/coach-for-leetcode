import { T, svg, array, show } from './core.ts';
import type { CellState, Frame, Pattern } from './core.ts';
import same from './two-pointers-same.ts';
import twoSeq from './two-pointers-two-seq.ts';

const NUMS = [2, 3, 5, 8, 9, 12, 16, 19];
const TARGET = 17;

type View = { states: CellState[]; ptrs: [number | null, string][] };

function frames(): Frame<View>[] {
  const f: Frame<View>[] = [];
  let left: number | null = null;
  let right: number | null = null;
  let sum: number | null = null;
  let found = false;
  const vars = (): [string, string][] => [['left', show(left)], ['right', show(right)], ['sum', show(sum)]];
  const view = (): View => ({
    states: NUMS.map((_, k) => {
      if (k === left || k === right) return found ? 'done' : 'cur';
      return (left !== null && k < left) || (right !== null && k > right) ? 'out' : 'fr';
    }),
    ptrs: [[left, 'left'], [right, 'right']],
  });
  const push = (line: number, en: string, ru: string) => f.push({ line, vars: vars(), cap: T(en, ru), view: view() });

  left = 0;
  push(1, `left starts at the smallest, ${NUMS[left]}`, `left — на самом маленьком числе, ${NUMS[left]}`);
  right = NUMS.length - 1;
  push(2, `right starts at the largest, ${NUMS[right]}`, `right — на самом большом числе, ${NUMS[right]}`);
  while (left < right) {
    push(3, `${left} < ${right}: the pointers have not met`, `${left} < ${right}: указатели ещё не встретились`);
    const a = NUMS[left] ?? 0;
    const b = NUMS[right] ?? 0;
    sum = a + b;
    push(4, `Sum: ${a} + ${b} = ${sum}`, `Сумма: ${a} + ${b} = ${sum}`);
    if (sum < TARGET) {
      push(5, `${sum} < ${TARGET}: too small`, `${sum} < ${TARGET}: мало`);
      left++;
      push(6, `Drop ${a}: no partner is bigger than ${b}`, `Убираем ${a}: партнёра больше ${b} нет`);
      continue;
    }
    push(5, `${sum} is not less than ${TARGET}`, `${sum} не меньше ${TARGET}`);
    if (sum > TARGET) {
      push(7, `${sum} > ${TARGET}: too big`, `${sum} > ${TARGET}: много`);
      right--;
      push(8, `Drop ${b}: no partner is smaller than ${a}`, `Убираем ${b}: партнёра меньше ${a} нет`);
      continue;
    }
    push(7, `${sum} is not greater than ${TARGET}`, `${sum} не больше ${TARGET}`);
    found = true;
    push(9, `So ${a} + ${b} is exactly ${TARGET}`, `Значит, ${a} + ${b} ровно ${TARGET}`);
    push(10, `Return [${left}, ${right}], the indices of ${a} and ${b}`, `Возвращаем [${left}, ${right}], индексы ${a} и ${b}`);
    break;
  }
  return f;
}

const pattern: Pattern<View> = {
  id: 'two-pointers',
  group: 'arrays',
  order: 2,
  name: T('Two pointers', 'Два указателя'),
  short: T('Pairs in sorted data', 'Пары в отсортированных данных'),
  label: T('Towards each other', 'Навстречу'),
  variants: [same, twoSeq],
  example: T(
    `the array [${NUMS.join(', ')}] is sorted. Find two numbers that add up to ${TARGET} and return their indices. Answer: [2, 5], that is 5 and 12.`,
    `массив [${NUMS.join(', ')}] отсортирован. Найти два числа с суммой ${TARGET} и вернуть их индексы. Ответ: [2, 5] — это 5 и 12.`,
  ),
  recognise: T(
    'a sorted array and a pair or triple with a given sum, a palindrome check, or anything you compare from both ends.',
    'отсортированный массив и пара или тройка с заданной суммой, проверка палиндрома или что угодно, что сравнивают с двух концов.',
  ),
  idea: T(
    'Solve it with two pointers: two positions in the data that move by a rule. Where they go depends on the problem. What matters is that the data is walked once instead of trying every pair.',
    'Решаем задачу двумя указателями: два места в данных, которые двигаются по правилу. Куда они идут, зависит от задачи. Главное, что данные проходятся один раз, а не перебираются все пары.',
  ),
  how: {
    en: [
      'Sort the input first if you do not need the original positions.',
      'Put one pointer at each end.',
      'Compare what the pair gives with the goal. Too small: move left up. Too big: move right down.',
      'Stop when you find it or the pointers meet. Each move must rule a number out for good.',
    ],
    ru: [
      'Сначала отсортируй вход, если исходные позиции не нужны.',
      'Поставь по указателю на каждый конец.',
      'Сравни то, что даёт пара, с целью. Мало — сдвинь левый вправо. Много — сдвинь правый влево.',
      'Остановись, когда нашёл или когда указатели встретились. Каждый сдвиг должен отбрасывать число навсегда.',
    ],
  },
  code: [
    'function pairWithSum(nums, target):',
    '    left = 0',
    '    right = len(nums) - 1',
    '    while left < right:',
    '        sum = nums[left] + nums[right]',
    '        if sum < target:',
    '            left = left + 1',
    '        else if sum > target:',
    '            right = right - 1',
    '        else:',
    '            return [left, right]',
  ],
  legend: [
    ['fr', T('still possible', 'ещё возможны')],
    ['cur', T('the pair being checked', 'проверяемая пара')],
    ['out', T('ruled out', 'отброшены')],
    ['done', T('the pair found', 'найденная пара')],
  ],
  frames,
  render(view) {
    const a = array({ values: NUMS, states: view.states, ptrs: view.ptrs });
    return svg(112, a.svg);
  },
  uses: [
    {
      name: T('Web search', 'Поиск в интернете'),
      text: T(
        'You search for "cat dog". The search engine has two sorted lists of pages: the ones with "cat" and the ones with "dog". It puts a finger at the start of each list: the numbers match, the page fits; they do not, it moves the finger that is behind. That is how Lucene and Elasticsearch search, in one pass.',
        'Ты ищешь «кошка собака». У поисковика есть два отсортированных списка страниц: где есть «кошка» и где есть «собака». Он ставит по пальцу на начало каждого списка: номера совпали — страница подходит, не совпали — двигает палец, который отстал. Так, за один проход, ищут Lucene и Elasticsearch.',
      ),
    },
    {
      name: T('Databases', 'Базы данных'),
      text: T(
        'Orders have to be joined with customers by id. Both tables are sorted by id, so the database walks them with two pointers at once and joins rows with the same id. No order is compared with every customer. This is called a merge join.',
        'Нужно соединить таблицу заказов с таблицей клиентов по id. Обе отсортированы по id, поэтому база идёт по ним двумя указателями одновременно и склеивает строки с одинаковым id. Сравнивать каждый заказ с каждым клиентом не нужно. Это называется merge join.',
      ),
    },
    {
      name: T('Sorting', 'Сортировка'),
      text: T(
        'Quicksort picks a pivot, and two pointers move in from the ends: the left one looks for a number bigger than the pivot, the right one for a smaller one, and the two are swapped. After one pass the small numbers are on the left and the big ones on the right. The sort in the C++ standard library works this way.',
        'Quicksort выбирает опорное число, и два указателя идут с краёв навстречу: левый ищет число больше опорного, правый — меньше, и их меняют местами. Через один проход маленькие числа слева, большие справа. Так устроена сортировка в стандартной библиотеке C++.',
      ),
    },
    {
      name: T('The Unix comm command', 'Команда comm в Unix'),
      text: T(
        'It compares two sorted files and shows which lines are only in the first, only in the second, and in both. It walks the files with two pointers: the lines match, the line is shared; they do not, it moves the pointer on the smaller line.',
        'Сравнивает два отсортированных файла и показывает, какие строки есть только в первом, только во втором и в обоих. Идёт по файлам двумя указателями: строки совпали — общая, не совпали — сдвигает указатель на меньшей строке.',
      ),
    },
  ],
  thumb() {
    const a = array({ values: ['', '', '', '', ''], states: ['out', 'cur', 'fr', 'cur', 'out'], y: 5, h: 14, w: 7.6, gap: 2, index: false, x0: 1 });
    const tip = (x: number) => `<path class="ptr" d="M${x} 22 l-3 5 h6z"/>`;
    return `<svg viewBox="0 0 48 32">${a.svg}${tip(a.X(1) + a.w / 2)}${tip(a.X(3) + a.w / 2)}</svg>`;
  },
  check(fs) {
    const last = fs.at(-1);
    if (!last) return { ok: false, msg: 'no steps' };
    const get = (name: string) => Number(last.vars.find(([k]) => k === name)?.[1]);
    const got = `${get('left')},${get('right')}`;
    const pairs: string[] = [];
    for (const [a, x] of NUMS.entries()) for (const [b, y] of NUMS.entries()) if (b > a && x + y === TARGET) pairs.push(`${a},${b}`);
    return last.line === 10 && pairs.includes(got) ? { ok: true } : { ok: false, msg: `returned [${got}], brute force pairs ${pairs.join(' ') || 'none'}` };
  },
};

export default pattern;
