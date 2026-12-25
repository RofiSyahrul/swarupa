import type { Fn } from './types.ts';

/** Call `fn` in the next task. Not with a timer: browsers make timers slow in a background tab. */
export function nextTask(fn: Fn) {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    fn();
  };
  port2.postMessage(0);
}
