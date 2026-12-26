import type { Engine } from './engine.ts';

/** The prepared work of one case. */
export interface Work {
  /** The work of one round. Only this has a time. */
  run(): void;
  /** Prepares one round. */
  before?(): void;
  /** Ends one round. */
  after?(): void;
}

/** Each case gives the values that its effects and reads see to `see`. */
type Case = (engine: Engine, see: (value: number) => void) => Work;

const MANY = 10_000;
const SOME = 1000;

const times = <T>(count: number, make: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => make(index));

/** Each round writes a new number in `signal`. */
function countUp({ writeSignal, change }: Engine, signal: unknown, changes = 1): Work {
  let count = 0;
  return {
    run: () => {
      for (let i = 0; i < changes; i++) {
        count++;
        change(() => writeSignal(signal, count));
      }
    },
  };
}

export const cases: Record<string, Case> = {
  'Create 10,000 signals and effects': ({ signal, readSignal, start }, see) => {
    let stop = () => {};
    return {
      run: () => {
        stop = start((addEffect) => {
          for (let i = 0; i < MANY; i++) {
            const source = signal(i);
            addEffect(() => readSignal(source), see);
          }
        });
      },
      after: () => stop(),
    };
  },
  'Create 10,000 computed values': ({ signal, computed, readSignal, readComputed, start }, see) => {
    let stop = () => {};
    return {
      run: () => {
        const source = signal(1);
        let sums: unknown[] = [];
        stop = start(() => {
          sums = times(MANY, (index) => computed(() => readSignal(source) + index));
        });
        // After start(), because the group of alien-signals follows each value that it reads.
        for (const sum of sums) see(readComputed(sum));
      },
      after: () => stop(),
    };
  },
  'Stop 10,000 effects': ({ signal, readSignal, writeSignal, change, start }, see) => {
    const source = signal(0);
    let count = 0;
    let stop = () => {};
    return {
      before: () => {
        stop = start((addEffect) => {
          for (let i = 0; i < MANY; i++) addEffect(() => readSignal(source), see);
        });
      },
      run: () => stop(),
      // An effect that did not stop sees this change.
      after: () => {
        count++;
        change(() => writeSignal(source, count));
      },
    };
  },
  '1 change starts 10,000 effects': (engine, see) => {
    const { signal, readSignal, start } = engine;
    const source = signal(0);
    start((addEffect) => {
      for (let i = 0; i < MANY; i++) addEffect(() => readSignal(source), see);
    });
    return countUp(engine, source);
  },
  '10,000 signals change, 1 effect each': (
    { signal, readSignal, writeSignal, change, start },
    see,
  ) => {
    const sources = times(MANY, () => signal(0));
    start((addEffect) => {
      for (const source of sources) addEffect(() => readSignal(source), see);
    });
    let count = 0;
    return {
      run: () => {
        count++;
        change(() => {
          for (const source of sources) writeSignal(source, count);
        });
      },
    };
  },
  '10,000 signals change, no reader': ({ signal, readSignal, writeSignal, change }, see) => {
    const sources = times(MANY, () => signal(0));
    let count = 0;
    return {
      run: () => {
        count++;
        change(() => {
          for (const source of sources) writeSignal(source, count);
        });
      },
      after: () => {
        for (const source of sources) see(readSignal(source));
      },
    };
  },
  '1 of 1,000 signals changes, 1 computed value reads all': (engine, see) => {
    const { signal, computed, readSignal, readComputed, start } = engine;
    const sources = times(SOME, () => signal(0));
    start((addEffect) => {
      const total = computed(() => sources.reduce<number>((sum, one) => sum + readSignal(one), 0));
      addEffect(() => readComputed(total), see);
    });
    return countUp(engine, sources.at(-1));
  },
  '1 of 1,000 computed values changes, 1 effect reads all': (engine, see) => {
    const { signal, computed, readSignal, readComputed, start } = engine;
    const sources = times(SOME, () => signal(0));
    start((addEffect) => {
      const doubles = sources.map((source) => computed(() => readSignal(source) * 2));
      addEffect(() => doubles.reduce<number>((sum, one) => sum + readComputed(one), 0), see);
    });
    return countUp(engine, sources.at(-1));
  },
  'Chain of 1,000 computed values': (engine, see) => {
    const { signal, computed, readSignal, readComputed, start } = engine;
    const source = signal(0);
    const chain: unknown[] = [];
    start(() => {
      chain.push(computed(() => readSignal(source) + 1));
      for (let i = 1; i < SOME; i++) {
        const previous = chain[i - 1];
        chain.push(computed(() => readComputed(previous) + 1));
      }
    });
    // From the start of the chain, so that the first read is not 1,000 calls deep. After start(),
    // because the group of alien-signals follows each value that it reads.
    for (const one of chain) readComputed(one);
    start((addEffect) => addEffect(() => readComputed(chain.at(-1)), see));
    return countUp(engine, source);
  },
  'Diamond with 10 levels, 100 changes': (engine, see) => {
    const { signal, computed, readSignal, readComputed, start } = engine;
    const source = signal(0);
    start((addEffect) => {
      let last = computed(() => readSignal(source));
      for (let i = 0; i < 10; i++) {
        const previous = last;
        const paths = [1, 2, 3].map((step) => computed(() => readComputed(previous) + step));
        last = computed(
          () => paths.reduce<number>((sum, path) => sum + readComputed(path), 0) % 1000,
        );
      }
      addEffect(() => readComputed(last), see);
    });
    return countUp(engine, source, 100);
  },
  'Same result, 10,000 effects': (engine, see) => {
    const { signal, computed, readSignal, readComputed, start } = engine;
    const source = signal(0);
    start((addEffect) => {
      const isPositive = computed(() => (readSignal(source) >= 0 ? 1 : 0));
      for (let i = 0; i < MANY; i++) addEffect(() => readComputed(isPositive), see);
    });
    return countUp(engine, source);
  },
  'An effect switches between 1,000 sources': (
    { signal, readSignal, writeSignal, change, start },
    see,
  ) => {
    const side = signal(0);
    const sides = [1, 2].map((value) => times(SOME, () => signal(value)));
    start((addEffect) => {
      addEffect(
        () =>
          (sides[readSignal(side)] ?? []).reduce<number>((sum, one) => sum + readSignal(one), 0),
        see,
      );
    });
    let current = 0;
    return {
      run: () => {
        current = 1 - current;
        change(() => writeSignal(side, current));
      },
    };
  },
  'Read 1 computed value 100,000 times': (
    { signal, computed, readSignal, readComputed, start },
    see,
  ) => {
    const source = signal(1);
    let next: unknown;
    start((addEffect) => {
      next = computed(() => readSignal(source) + 1);
      addEffect(() => readComputed(next), see);
    });
    return {
      run: () => {
        let sum = 0;
        for (let i = 0; i < 100_000; i++) sum += readComputed(next);
        see(sum);
      },
    };
  },
};
