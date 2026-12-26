import type { Work } from './cases.ts';

export interface Rounds {
  /** The rounds before the measurement. V8 compiles the code of the case during these. */
  warmUp: number;
  /** The rounds that have a time. */
  rounds: number;
}

/** The time of each round after the warm-up, in ms. */
export function timeRounds({ before, run, after }: Work, { warmUp, rounds }: Rounds): number[] {
  const times: number[] = [];
  // A callback, as in Array.from(), makes some cases slower after 500 rounds.
  for (let round = 0; round < warmUp + rounds; round++) {
    before?.();
    const start = performance.now();
    run();
    const time = performance.now() - start;
    after?.();
    if (round >= warmUp) times.push(time);
  }
  return times;
}
