/** Helpers for the tests of components. Browser code does not import this file. */
import { hasWaitingJobs, runQueue } from '../queue.ts';
import { hasWaitingEffects, runEffects } from '../signals.ts';

/** Run the setups, cleanups and effects immediately, until none waits. */
export function flush() {
  do {
    runQueue();
    runEffects();
  } while (hasWaitingJobs() || hasWaitingEffects());
}
