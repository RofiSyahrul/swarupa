import { runAsWork } from './scope.ts';
import type { Fn } from './types.ts';

export interface Job {
  host: HTMLElement;
  // The queue can call each function again. When the work is already done, it must do nothing.
  start: Fn;
  stop: Fn;
}

// A moved element adds its job two times. The Set keeps one.
let queue = new Set<Job>();

/** Also after a batch: an effect or a setup can add components, which wait for a new batch. */
export const hasWaitingJobs = (): boolean => queue.size > 0;

export function enqueue(job: Job) {
  if (!hasWaitingJobs()) {
    queueMicrotask(runQueue);
  }
  queue.add(job);
}

function byDocumentOrder(a: Job, b: Job): number {
  const bIsLater = a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING;
  return bIsLater ? -1 : 1;
}

/** Stop the components that left the page, then start the others in document order. */
export function runQueue() {
  const jobs = [...queue];
  queue = new Set();

  try {
    runAsWork(() => {
      for (const job of jobs) {
        if (!job.host.isConnected) job.stop();
      }
      for (const job of jobs.filter(({ host }) => host.isConnected).sort(byDocumentOrder)) {
        // The setup of an earlier component can remove this one.
        if (job.host.isConnected) job.start();
      }
    });
  } catch (error) {
    // The full batch waits for the next one.
    jobs.forEach(enqueue);
    throw error;
  }
}
