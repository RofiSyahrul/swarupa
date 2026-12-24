/**
 * The code that https://github.com/solidjs/solid/blob/main/packages/signals/README.md recommends.
 * `@solidjs/signals` is the signal engine in Solid 2. `solid-js` itself is not correct here: Node
 * loads its server build, and effects never run there.
 */
import {
  type Accessor,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  flush,
  type Signal,
} from '@solidjs/signals';
import type { Engine } from '../engine.ts';

export const engine: Engine<Signal<number>, Accessor<number>> = {
  signal: (initial) => createSignal(initial),
  computed: (fn) => createMemo(fn),
  readSignal: ([read]) => read(),
  writeSignal: ([, write], value) => {
    write(value);
  },
  readComputed: (read) => read(),
  change: (fn) => {
    fn();
    flush();
  },
  start: (fn) => {
    const stop = createRoot((dispose) => {
      fn((compute, apply) => createEffect(compute, apply));
      return dispose;
    });
    // The other engines run a new effect immediately.
    flush();
    return stop;
  },
};
