import { nameOf } from './name.ts';
import { runAsWork } from './scope.ts';
import type { Fn } from './types.ts';

const MAX_CHAINED_BATCHES = 100;

/** The functions that run the batches that wait: of the components, and of the effects. */
const waiting = new Set<Fn>();
let chainedBatches = 0;
let refusedComponent = false;

export const hasWaitingBatches = (): boolean => waiting.size > 0;

/** Call `run` in a microtask. It must give itself to runBatch(). */
export function addBatch(run: Fn) {
  waiting.add(run);
  queueMicrotask(run);
}

/** Do the work of the batch of `run`, if it waits. The work can add the next batches. */
export function runBatch(run: Fn, work: Fn) {
  // flush() can run a batch before its microtask.
  if (!waiting.delete(run)) return;
  try {
    runAsWork(work);
  } finally {
    if (hasWaitingBatches()) {
      chainedBatches++;
    } else {
      chainedBatches = 0;
      refusedComponent = false;
    }
  }
}

const loopError = (event: string) =>
  new Error(
    `Endless loop: ${event} after ${MAX_CHAINED_BATCHES} batches in a row. Does an effect or a setup start itself again?`,
  );

/** Throws an error in an endless loop. */
export function checkChange() {
  if (chainedBatches >= MAX_CHAINED_BATCHES) throw loopError('this change came');
}

/** Says no in an endless loop, and reports the first component that cannot start. */
export function canStart(host: HTMLElement): boolean {
  // Two batches more than for a change: one that adds the component, and one that starts it. A loop
  // with both thus gives the error at the change.
  if (chainedBatches < MAX_CHAINED_BATCHES + 2) return true;
  if (!refusedComponent) {
    // Before the report, because an error handler of the page can add a component too.
    refusedComponent = true;
    reportError(loopError(`${nameOf(host)} came on the page`));
  }
  return false;
}
