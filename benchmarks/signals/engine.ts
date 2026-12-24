/** Adds an effect: `apply` gets the value of `compute`, now and after each change. */
type AddEffect = (compute: () => number, apply: (value: number) => void) => void;

/**
 * The functions that the cases use. `S` is a signal of the engine, and `C` is a computed value. An
 * adapter gives the objects of the engine to the cases, so that it adds no objects of its own.
 */
export interface Engine<S = unknown, C = unknown> {
  signal(initial: number): S;
  computed(fn: () => number): C;
  readSignal(signal: S): number;
  writeSignal(signal: S, value: number): void;
  readComputed(computed: C): number;
  /** Change signals, then run all the effects that wait. */
  change(fn: () => void): void;
  /**
   * Call `fn`, which adds effects and computed values, and run the effects. `fn` must not read
   * directly. Returns a function that stops all of them.
   */
  start(fn: (addEffect: AddEffect) => void): () => void;
}

/** For an engine without a function that stops a group of effects. */
export function startEach(effect: (fn: () => void) => () => void): Engine['start'] {
  return (fn) => {
    const stops: (() => void)[] = [];
    fn((compute, apply) => stops.push(effect(() => apply(compute()))));
    return () => {
      for (const stop of stops) stop();
    };
  };
}
