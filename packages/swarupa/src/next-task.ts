import type { Fn } from './types.ts';

/** Call `fn` in the next task. Not with a timer: browsers make timers slow in a background tab. */
export function nextTask(fn: Fn) {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    channel.port1.close();
    fn();
  };
  channel.port2.postMessage(0);
}
