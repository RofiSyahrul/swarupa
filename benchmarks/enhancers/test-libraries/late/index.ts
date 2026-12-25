/** Does all work correctly, but in a later task. The runner must not wait for its promises. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

const inLaterTask = (fn: () => void) =>
  new Promise<void>((resolve) => {
    setTimeout(() => {
      fn();
      resolve();
    });
  });
const later = (fn: () => void) => () => inLaterTask(fn);

export const startCounters: Library['startCounters'] = later(plain.startCounters);
export const removeCounters: Library['removeCounters'] = later(plain.removeCounters);
export const startRows: Library['startRows'] = (rows) => {
  let list: ReturnType<Library['startRows']>;
  setTimeout(() => {
    list = plain.startRows(rows);
  });
  return {
    add: (added) => inLaterTask(() => list.add(added)),
    renameEveryTenth: later(() => list.renameEveryTenth()),
    removeEveryTenth: later(() => list.removeEveryTenth()),
    reverse: later(() => list.reverse()),
    moveFirstToEnd: later(() => list.moveFirstToEnd()),
  };
};
