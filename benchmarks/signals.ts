/**
 * Measure the signals of `swarupa` and of `@preact/signals-core`, as a table of median times.
 * Usage: pnpm bench
 */
import { execFileSync } from 'node:child_process';

interface Library {
  signal<T>(initial: T): { value: T };
  computed<T>(fn: () => T): { readonly value: T };
  effect(fn: () => void): () => void;
  /** Change signals, then run all the effects that wait. */
  change(fn: () => void): void;
}

type Times = Record<string, number>;

const ROUNDS = 35;
const MANY = 10_000;

const loaders: Record<string, () => Promise<Library>> = {
  swarupa: async () => {
    const { computed, effect, signal } = await import('swarupa');
    const { flush } = await import('swarupa/testing');
    const change = (fn: () => void) => {
      fn();
      flush();
    };
    return { signal, computed, effect, change };
  },
  preact: async () => {
    const { batch, computed, effect, signal } = await import('@preact/signals-core');
    return { signal, computed, effect, change: batch };
  },
};

/** Each case prepares its signals, then returns the work to measure. */
const cases: Record<string, (library: Library) => () => void> = {
  'Create 10,000 signals and effects':
    ({ signal, effect }) =>
    () => {
      for (let i = 0; i < MANY; i++) {
        const count = signal(0);
        effect(() => void count.value);
      }
    },
  '1 change starts 10,000 effects': ({ signal, effect, change }) => {
    const count = signal(0);
    for (let i = 0; i < MANY; i++) effect(() => void count.value);
    return () => change(() => count.value++);
  },
  '10,000 signals change, 1 effect each': ({ signal, effect, change }) => {
    const counts = Array.from({ length: MANY }, () => signal(0));
    for (const count of counts) effect(() => void count.value);
    return () =>
      change(() => {
        for (const count of counts) count.value++;
      });
  },
  'Chain of 1,000 computed values': ({ signal, computed, effect, change }) => {
    const count = signal(0);
    let last: { readonly value: number } = count;
    for (let i = 0; i < 1000; i++) {
      const previous = last;
      last = computed(() => previous.value + 1);
      // Calculate from the start of the chain, so that the first read is not 1,000 calls deep.
      void last.value;
    }
    effect(() => void last.value);
    return () => change(() => count.value++);
  },
  'Diamond with 10 levels': ({ signal, computed, effect, change }) => {
    const count = signal(0);
    let last: { readonly value: number } = count;
    for (let i = 0; i < 10; i++) {
      const previous = last;
      const paths = [1, 2, 3].map((step) => computed(() => previous.value + step));
      last = computed(() => paths.reduce((sum, path) => sum + path.value, 0) % 1000);
    }
    effect(() => void last.value);
    return () => change(() => count.value++);
  },
  'Same result, 10,000 effects': ({ signal, computed, effect, change }) => {
    const count = signal(1);
    const isPositive = computed(() => count.value > 0);
    for (let i = 0; i < MANY; i++) effect(() => void isPositive.value);
    return () => change(() => count.value++);
  },
};

function medianTime(work: () => void): number {
  const times = Array.from({ length: ROUNDS }, () => {
    const start = performance.now();
    work();
    return performance.now() - start;
  });
  return times.sort((a, b) => a - b)[Math.floor(ROUNDS / 2)] ?? 0;
}

/** Each library has its own process, so that one does not change the compiled code of the other. */
function measureInProcess(name: string): Times {
  const output = execFileSync(process.execPath, [import.meta.filename, name], { encoding: 'utf8' });
  return JSON.parse(output) as Times;
}

const load = loaders[process.argv[2] ?? ''];
if (load) {
  const library = await load();
  const times = Object.entries(cases).map(([name, prepare]) => [
    name,
    medianTime(prepare(library)),
  ]);
  console.log(JSON.stringify(Object.fromEntries(times)));
} else {
  const results = Object.keys(loaders).map((name) => ({ name, times: measureInProcess(name) }));
  console.log(`Median of ${ROUNDS} rounds, in ms (Node ${process.version})`);
  console.table(
    Object.fromEntries(
      Object.keys(cases).map((test) => [
        test,
        Object.fromEntries(results.map(({ name, times }) => [name, times[test]?.toFixed(3)])),
      ]),
    ),
  );
}
