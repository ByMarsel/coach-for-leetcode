// The words of a run's trace (state, history, call tree, levels of calls), shared by the site's player and the
// extension's Patterns tab so both read the same (MAR-319).
import { T } from '../core.ts';
import type { Text } from '../core.ts';
import type { ActionKind } from './history.ts';

export const TRACE = {
  state: T('state', 'состояние'),
  history: T('history', 'история'),
  historyHint: T('click a step to go back', 'нажмите шаг, чтобы вернуться'),
  // The history of a recursive run can be read as its call tree.
  historyView: T('History view', 'Вид истории'),
  steps: T('steps', 'шаги'),
  callTree: T('call tree', 'дерево вызовов'),
  callTreeHint: T('click a row to go to its step', 'нажмите строку, чтобы перейти к её шагу'),
  callWaits: T('waiting', 'ждёт'),
  callDone: T('done', 'готово'),
  callSaved: T('saved', 'сохранено'),
  // A history row for the step a call has returned to its caller (MAR-267): «↩ back to pickLetter(…)».
  backTo: T('back to', 'назад в'),
  // The number beside a line of a recursive run: how many calls deep it runs or waits (MAR-275).
  depth: T('call depth', 'глубина вызова'),
  // A line the outermost call waits on has «top» there instead of a number.
  top: T('top', 'top'),
  step: T('step', 'шаг'),
};

// The verb a history row shows for a step that changed no variable.
export const ACTIONS: Record<ActionKind, Text> = {
  compare: T('compare', 'сравнение'),
  check: T('check', 'проверка'),
  return: T('return', 'возврат'),
  call: T('call', 'вызов'),
  loop: T('loop', 'цикл'),
  else: T('else', 'иначе'),
  assign: T('assign', 'присвоение'),
  swap: T('swap', 'обмен'),
  break: T('break', 'выход из цикла'),
  continue: T('continue', 'пропуск итерации'),
  step: T('step', 'шаг'),
};
