import { nameOf } from './name.ts';
import { runAsWork } from './scope.ts';
import type { Fn } from './types.ts';

const MAX_CHAINED_BATCHES = 100;
/** For a loop through other code that waits for a microtask, such as a MutationObserver. */
const MAX_TASK_BATCHES = 10_000;
/** Far below the limit, so that most pages never need the message. */
const RESET_FROM = 1000;

/** The functions that run the batches that wait, each with its number of batches before it. */
const waiting = new Map<Fn, number>();
/** The batches in a row that led to the current one: each started the next. Outside a batch, -1. */
let chainedBatches = -1;
/** The batches of this task, without the batches that flush() ran. */
let taskBatches = 0;
let refusedComponent = false;

export const hasWaitingBatches = (): boolean => waiting.size > 0;

/** Call `run` in a microtask, if it does not wait already. It must give itself to runBatch(). */
export function addBatch(run: Fn) {
  if (waiting.has(run)) return;
  waiting.set(run, chainedBatches + 1);
  queueMicrotask(() => {
    // flush() can run a batch before its microtask.
    if (!waiting.has(run)) return;
    if (++taskBatches === RESET_FROM) resetInNextTask();
    run();
  });
}

/** An endless loop never gets to the next task. */
function resetInNextTask() {
  // Not with a timer: browsers make timers slow in a background tab.
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    taskBatches = 0;
    refusedComponent = false;
  };
  port2.postMessage(0);
}

/** Do the work of the batch of `run`, if it waits. The work can add the next batches. */
export function runBatch(run: Fn, work: Fn) {
  const batchesBefore = waiting.get(run);
  if (batchesBefore === undefined) return;
  waiting.delete(run);
  chainedBatches = batchesBefore;
  try {
    runAsWork(work);
  } finally {
    chainedBatches = -1;
    // Above the limit of the task, an error handler can add components again and again.
    if (!hasWaitingBatches() && taskBatches < MAX_TASK_BATCHES) refusedComponent = false;
  }
}

/** The limit that the batches reached, or 0. */
function reachedLimit(extraBatches = 0): number {
  if (chainedBatches >= MAX_CHAINED_BATCHES + extraBatches) return MAX_CHAINED_BATCHES;
  return taskBatches >= MAX_TASK_BATCHES + extraBatches ? MAX_TASK_BATCHES : 0;
}

const loopError = (event: string, limit: number) =>
  new Error(
    `Endless loop: ${event} after ${limit} batches in a row. Does an effect or a setup start itself again?`,
  );

/** Throws an error in an endless loop. */
export function checkChange() {
  const limit = reachedLimit();
  if (limit) throw loopError('this change came', limit);
}

/** Says no in an endless loop, and reports the first component that cannot start. */
export function canStart(host: HTMLElement): boolean {
  // Two batches more than for a change: one that adds the component, and one that starts it. A loop
  // with both thus gives the error at the change.
  const limit = reachedLimit(2);
  if (!limit) return true;
  if (!refusedComponent) {
    // Before the report, because an error handler of the page can add a component too.
    refusedComponent = true;
    reportError(loopError(`${nameOf(host)} came on the page`, limit));
  }
  return false;
}
