import { runAsWork } from './scope.ts';
import type { Fn } from './types.ts';

const MAX_CHAINED_BATCHES = 100;

/** The functions that run the batches that wait: of the components, and of the effects. */
const waiting = new Set<Fn>();
let chainedBatches = 0;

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
  runAsWork(work);
  chainedBatches = hasWaitingBatches() ? chainedBatches + 1 : 0;
}

/** `extraBatches` makes the limit higher. */
export const isEndlessLoop = (extraBatches = 0): boolean =>
  chainedBatches >= MAX_CHAINED_BATCHES + extraBatches;

export const loopError = (event: string): Error =>
  new Error(
    `Endless loop: ${event} after ${MAX_CHAINED_BATCHES} batches in a row. Does an effect or a setup start itself again?`,
  );
