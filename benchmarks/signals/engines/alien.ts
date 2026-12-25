/** The code that https://github.com/stackblitz/alien-signals#usage recommends. */
import { computed, effect, effectScope, endBatch, signal, startBatch } from 'alien-signals';
import type { Engine } from '../engine.ts';

type Source = ReturnType<typeof signal<number>>;

export const engine: Engine<Source, () => number> = {
  signal: (initial) => signal(initial),
  computed,
  readSignal: (source) => source(),
  writeSignal: (source, value) => source(value),
  readComputed: (source) => source(),
  change: (fn) => {
    startBatch();
    try {
      fn();
    } finally {
      endBatch();
    }
  },
  start: (fn) =>
    effectScope(() => {
      // The braces matter: the engine uses a returned function as a cleanup.
      fn((compute, apply) => {
        effect(() => {
          apply(compute());
        });
      });
    }),
};
