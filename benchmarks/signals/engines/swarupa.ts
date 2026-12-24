import { computed, effect, flush, type Signal, signal } from 'swarupa';
import { type Engine, startEach } from '../engine.ts';

export const engine: Engine<Signal<number>, { readonly value: number }> = {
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
