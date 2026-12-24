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

export function enqueue(job: Job) {
  if (queue.size === 0) addBatch(runQueue);
  queue.add(job);
}

function byDocumentOrder(a: Job, b: Job): number {
  const bIsLater = a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING;
  return bIsLater ? -1 : 1;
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
  });
}
