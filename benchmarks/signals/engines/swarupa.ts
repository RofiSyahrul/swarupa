/** The code that the page of `flush()` in `docs/site/` recommends: `flush()` runs the waiting effects now. */
import { computed, effect, flush, type ReadonlySignal, type Signal, signal } from 'swarupa';
import { type Engine, startEach } from '../engine.ts';

export const engine: Engine<Signal<number>, ReadonlySignal<number>> = {
  signal,
  computed,
  readSignal: (source) => source.value,
  writeSignal: (source, value) => {
    source.value = value;
  },
  readComputed: (source) => source.value,
  change: (fn) => {
    fn();
    flush();
  },
  start: startEach(effect),
};
