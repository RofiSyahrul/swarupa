/** The code that https://preactjs.com/guide/v10/signals/ recommends. */
import {
  batch,
  computed,
  effect,
  type ReadonlySignal,
  type Signal,
  signal,
} from '@preact/signals-core';
import { type Engine, startEach } from '../engine.ts';

export const engine: Engine<Signal<number>, ReadonlySignal<number>> = {
  signal,
  computed,
  readSignal: (source) => source.value,
  writeSignal: (source, value) => {
    source.value = value;
  },
  readComputed: (source) => source.value,
  change: batch,
  start: startEach(effect),
};
