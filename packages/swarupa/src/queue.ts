import { addBatch, runBatch } from './batches.ts';
import type { Fn } from './types.ts';

export interface Job {
  host: HTMLElement;
  // The queue can call each function again. When the work is already done, it must do nothing.
  start: Fn;
  stop: Fn;
}

// A moved element adds its job two times. The Set keeps one.
let queue = new Set<Job>();

/** The functions that run at the end of each batch, when its components stopped and started. */
export const afterBatch = new Set<Fn>();

/** Start a batch, also if no component waits. */
export const requestBatch = () => addBatch(runQueue);

export function enqueue(job: Job) {
  requestBatch();
  queue.add(job);
}

function byDocumentOrder(a: Job, b: Job): number {
  // Not a.compareDocumentPosition(b). Chrome walks back from the argument to find the other one, and
  // its sort() gives the later one as `a` when the jobs are in order already.
  const aIsEarlier = b.host.compareDocumentPosition(a.host) & Node.DOCUMENT_POSITION_PRECEDING;
  return aIsEarlier ? -1 : 1;
}

/** Stop the components that left the page, then start the others in document order. */
export function runQueue() {
  runBatch(runQueue, () => {
    const jobs = [...queue];
    queue = new Set();
    try {
      for (const job of jobs) {
        if (!job.host.isConnected) job.stop();
      }
      for (const job of jobs.filter(({ host }) => host.isConnected).sort(byDocumentOrder)) {
        // The setup of an earlier component can remove this one.
        if (job.host.isConnected) job.start();
      }
    } catch (error) {
      // The full batch waits for the next one.
      jobs.forEach(enqueue);
      throw error;
    }
    // Not in the first `try`: in an endless loop, the batch must not wait for the next one again.
    try {
      for (const fn of afterBatch) fn();
    } catch (error) {
      reportError(error);
    }
  });
}
