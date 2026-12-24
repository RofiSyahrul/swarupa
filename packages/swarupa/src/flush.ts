import { hasWaitingJobs, runQueue } from './queue.ts';
import { hasWaitingEffects, runEffects } from './signals.ts';

/** Run all waiting setups, cleanups and effects now, until none waits. */
export function flush(): void {
  do {
    runQueue();
    runEffects();
  } while (hasWaitingJobs() || hasWaitingEffects());
}
