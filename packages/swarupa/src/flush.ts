import { hasWaitingJobs, runQueue } from './queue.ts';
import { isWorking, runWith } from './scope.ts';
import { hasWaitingEffects, runEffects } from './signals.ts';

/**
 * Run all waiting setups, cleanups and effects now, until none waits. Throws an error in a setup, an
 * effect, a computed value or a cleanup, because their own work is not complete there.
 */
export function flush(): void {
  if (isWorking()) {
    throw new Error('flush() cannot run in a setup, an effect, a computed value or a cleanup');
  }
  // Without an owner, as in a microtask. The caller can have one: the function of onVisible().
  runWith(null, () => {
    do {
      runQueue();
      runEffects();
    } while (hasWaitingJobs() || hasWaitingEffects());
  });
}
