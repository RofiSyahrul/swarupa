import { addBatch, checkChange, runBatch } from './batches.ts';
import {
  addCleanup,
  type Cleanup,
  currentOwner,
  FOLLOWING,
  mode,
  type Owner,
  runWith,
  setCurrent,
  undoWork,
  WORKING,
} from './scope.ts';
import type { Fn } from './types.ts';

/** A value that remembers its readers. Read and write it with `value`. */
export interface Signal<T> {
  value: T;
}

/** A read-only signal: for example a computed value, or the item of a row. */
export interface ReadonlySignal<T> {
  readonly value: T;
}

/** Connects one source with one reader. It is in the list of each of them. */
interface Link {
  source: Source;
  reader: Reader;
  /** The value that the reader got. */
  seen: unknown;
  /** The run of the reader that got it. */
  run: number;
  nextSource: Link | undefined;
  prevReader: Place;
  nextReader: Place;
}

/** The readers of a source are in a circle. The source itself is the start and the end. */
type Place = Link | Source;

/** Reads sources, and must know when one of them changes. It is the owner of the work of its last run. */
interface Reader extends Owner {
  /** The source of `link` changed. */
  notify(link: Link): void;
  stopped: boolean;
  /**
   * How the next check compares the sources. It is one field, because each field makes the start of
   * an effect slower.
   * - `true`: it does not compare. Before the first run, or after a change of a source that the
   *   current run read already.
   * - `false`: in the sequence of the reads. The last run read a computed value.
   * - A link: this one first, then in the sequence. Its source changed after the last run, which read
   *   only signals. Or the source changed in the current run, before the first read.
   * - `undefined`: in the sequence. The last run read only signals, and no link waits for a check.
   */
  nextCheck: boolean | Link | undefined;
  /** The number of the last run. All readers share one count. */
  run: number;
  nextSource: Link | undefined;
  /** The link of the last read in the current run. There is none between two runs. */
  cursor: Link | undefined;
}

// The states of a computed value. The code compares them as numbers.
const FRESH = 0;
/** A source changed, so the result can be old. The readers do not know it. */
const STALE = 1;
/** As STALE, but the readers know it. */
const NOTIFIED = 2;
const CALCULATING = 3;

/** The last effect that waits. They are in a circle, so its next one is the first. */
let lastEffect: Effect | undefined;
/**
 * The computed values with a job that waits, and the result that their effects know. Not a field,
 * because each field makes the first calculation slower.
 */
const knownResults = new Map<Computed<unknown>, unknown>();
let runs = 0;

// The classes are internal. All objects of a class share its methods. Each class sets all its
// fields, so its objects have the same shape. A field without `#` is for the functions below.

/** A value that readers can follow. */
abstract class Source {
  /** The last run that read this source. */
  readBy = 0;
  nextReader: Place = this;
  prevReader: Place = this;
  /** Only in a computed value: this link and all after it are of effects. */
  declare tail?: Place;
  /** The value now, or what stands for an error. It does not add a reader. */
  abstract peek(): unknown;
}

class SignalSource<T> extends Source {
  #current: T;

  constructor(initial: T) {
    super();
    this.#current = initial;
  }

  peek() {
    return this.#current;
  }

  get value() {
    const value = this.#current;
    addLink(this, value);
    return value;
  }

  set value(next) {
    if (Object.is(this.#current, next)) {
      return;
    }
    // Before the change, so that no reader keeps an old value.
    checkChange();
    this.#current = next;
    notifyReaders(this);
  }
}

class Effect implements Reader {
  cleanups: Cleanup[] | undefined = undefined;
  stopped = false;
  nextCheck: Reader['nextCheck'] = true;
  run = 0;
  nextSource: Link | undefined = undefined;
  cursor: Link | undefined = undefined;
  /** The next one that waits, or undefined if this effect does not wait. */
  next: Effect | undefined = undefined;
  readonly #fn: Fn;

  constructor(fn: Fn) {
    this.#fn = fn;
  }

  notify(link: Link) {
    // Not in a function that a computed value shares, because each effect is then slower.
    if (this.nextCheck === undefined && !this.cursor) this.nextCheck = link;
    else if (this.cursor && link.run === this.run) this.nextCheck = true;
    if (this.next === undefined) enqueueEffect(this);
  }

  dispose() {
    stopReader(this);
  }

  start() {
    try {
      undoLastRun(this);
      // A cleanup can stop its own effect.
      if (!this.stopped) runReader(this, this.#fn);
    } catch (error) {
      reportError(error);
    }
  }
}

/** The result of a computed value that threw. */
class Failure {
  declare readonly error: unknown;

  constructor(error: unknown) {
    this.error = error;
  }
}

class Computed<T> extends Source implements Reader {
  cleanups: Cleanup[] | undefined = undefined;
  stopped = false;
  nextCheck: Reader['nextCheck'] = true;
  run = 0;
  nextSource: Link | undefined = undefined;
  cursor: Link | undefined = undefined;
  override tail: Place = this;
  readonly #fn: () => T;
  #result: T | Failure | undefined = undefined;
  /** One field, because each field makes the first calculation slower. */
  #state = STALE;

  constructor(fn: () => T) {
    super();
    this.#fn = fn;
  }

  notify(link: Link) {
    const state = this.#state;
    // Before the first read of a calculation, the link can be an old one. No later check removes it.
    if (state !== CALCULATING) this.nextCheck ??= link;
    else if (this.cursor && link.run === this.run) this.nextCheck = true;
    if (state > STALE) return;
    // Before the message, because a value that read itself is its own reader.
    this.#state = NOTIFIED;
    try {
      // One effect alone can ask for the result itself.
      if (this.tail !== this && this.tail !== this.prevReader) this.#wait();
      else notifyReaders(this);
    } catch (error) {
      // An error on its way must not hide the next change.
      this.#state = STALE;
      throw error;
    }
  }

  dispose() {
    stopReader(this);
  }

  /** One job waits for the batch, and not all the effects in the tail. */
  #wait() {
    notifyReaders(this, this.tail);
    if (!knownResults.has(this)) {
      knownResults.set(this, this.#result);
      // Not a real effect: that one would report an error of reportError() a second time. With `true`,
      // the check before the run ends at once and needs no other field.
      enqueueEffect({ nextCheck: true, start: () => this.#ask() } as unknown as Effect);
    } else if (!Object.is(knownResults.get(this), this.#result)) {
      // Code read another result while the job waited. The effects can thus know different results.
      knownResults.set(this, {});
    }
    // An effect that reads this value again gets a new link, because the result can be different.
    this.readBy = 0;
  }

  /** Check the effects until one asks for the result. Check the others only if it is different. */
  #ask() {
    const known = knownResults.get(this);
    const lastRun = runs;
    let link = this.nextReader;
    knownResults.delete(this);
    try {
      // An effect can change this value again: the others then check the newest result. No signal
      // tells a stopped value about a change.
      while (link !== this && (this.#state || this.stopped || !Object.is(known, this.#result))) {
        const { reader, run } = link as Link;
        // Not a new link, because an effect that adds one in each run would never end the loop.
        if (run <= lastRun && reader instanceof Effect && hasChanged(reader) && !reader.stopped) {
          reader.start();
        }
        // A removed link keeps its next one.
        link = link.nextReader;
      }
    } catch (error) {
      // The effects after this one wait for the next batch.
      notifyReaders(link, this);
      throw error;
    }
  }

  peek() {
    if (this.#state === CALCULATING) return new Failure(new Error('A computed value reads itself'));
    // No signal tells a stopped value about a change.
    if (this.#state || this.stopped) {
      this.#state = CALCULATING;
      try {
        // Not in hasChanged(), because more code there makes the other readers slower.
        if (this.stopped || hasChanged(this)) {
          undoLastRun(this);
          this.#result = runReader(this, this.#fn);
        }
      } catch (error) {
        // Each error is a new result.
        this.#result = new Failure(error);
      } finally {
        // At the end, because `fn` can change its own source.
        this.#state = FRESH;
      }
    }
    return this.#result;
  }

  get value() {
    const result = this.peek();
    if (mode === FOLLOWING) {
      const reader = currentOwner as Reader;
      const { prevReader } = this;
      // Also after an error, so that the reader runs again when this value works.
      addLink(this, result);
      if (prevReader !== this.prevReader) {
        if (reader instanceof Computed) this.tail = this;
        else if (this.tail === this) this.tail = this.prevReader;
      }
      // The next check asks this value in the sequence of the reads.
      if (reader.nextCheck !== true) reader.nextCheck = false;
    }
    if (result instanceof Failure) throw result.error;
    return result as T;
  }
}

/** Connect `source` with the current reader. Uses the link of the last run if it has the same place. */
function addLink(source: Source, seen: unknown) {
  if (mode !== FOLLOWING) return;
  const reader = currentOwner as Reader;
  const { cursor, run } = reader;
  const next = (cursor ?? reader).nextSource;
  // First, because most reads end here. A stopped reader has no links, so `next` is empty. V8 is
  // slower with `next?.source` here.
  if (next !== undefined && next.source === source) {
    if (source.readBy === run) return;
    source.readBy = run;
    next.seen = seen;
    next.run = run;
    reader.cursor = next;
    return;
  }
  // This run read the source before. A run of another reader between two reads can hide that, and
  // then the reader gets one more link. It also gets one if the result changed since the last read.
  if (
    reader.stopped ||
    source.readBy === run ||
    (cursor?.source === source && Object.is(cursor.seen, seen))
  )
    return;
  source.readBy = run;

  const last = source.prevReader;
  const link: Link = {
    source,
    reader,
    seen,
    run,
    nextSource: next,
    prevReader: last,
    nextReader: source,
  };
  last.nextReader = source.prevReader = link;
  (cursor ?? reader).nextSource = link;
  reader.cursor = link;
}

/** Remove the links after the cursor: the last run did not use them. Without a cursor, remove all. */
function removeOldLinks(reader: Reader) {
  const last = reader.cursor ?? reader;
  let link = last.nextSource;
  last.nextSource = undefined;

  for (; link; link = link.nextSource) {
    const { source, prevReader, nextReader } = link;
    prevReader.nextReader = nextReader;
    nextReader.prevReader = prevReader;
    if (source.tail === link) source.tail = nextReader;
  }
}

/** Tell the readers between `start` and `end`. Without `end`, tell all readers of a source. */
function notifyReaders(start: Place, end = start) {
  for (let link = start.nextReader; link !== end; link = link.nextReader) {
    (link as Link).reader.notify(link as Link);
  }
}

/**
 * Is the changed source of `link` different from what `reader` got? It is a function of its own,
 * because more code in hasChanged() makes a chain of computed values slower. It also removes the
 * link from `nextCheck`, so that the reader can keep the next one.
 */
function isDifferent({ source, seen, run }: Link, reader: Reader): boolean {
  reader.nextCheck = undefined;
  // First the run. The last run did not use an older link: its source changed during that run, before
  // the first read. That source can be a computed value, and must not calculate here.
  return run === reader.run && !Object.is(source.peek(), seen);
}

/** Is a source different from what `reader` got? Asks the link in `nextCheck` first, then in sequence. */
function hasChanged(reader: Reader): boolean {
  const { nextCheck } = reader;
  // A link comes before the sequence, because the comparison of a signal calculates nothing. A
  // computed value can stop the reader or change a signal, so it keeps its place in the sequence.
  if (nextCheck && (nextCheck === true || isDifferent(nextCheck, reader))) return true;
  let link = reader.nextSource;
  while (link && Object.is(link.source.peek(), link.seen)) link = link.nextSource;
  return link !== undefined;
}

/**
 * Call `fn` and return its result. The current effect or computed value does not follow the signals
 * that `fn` reads.
 */
export function untracked<T>(fn: () => T): T {
  return runWith(currentOwner, fn, mode && WORKING);
}

function undoLastRun(reader: Reader) {
  if (reader.cleanups?.length) undoWork(reader);
}

/** Call `fn` for `reader`, after undoLastRun(). The reader follows only the sources that `fn` reads. */
function runReader<T>(reader: Reader, fn: () => T): T {
  // Not with runWith(), because each call here makes long chains of computed values less deep.
  const outerOwner = currentOwner;
  const outerMode = mode;
  reader.run = ++runs;
  reader.nextCheck = undefined;
  setCurrent(reader, FOLLOWING);
  try {
    return fn();
  } finally {
    setCurrent(outerOwner, outerMode);
    // Most runs read the same sources, and this check is faster than a call.
    if ((reader.cursor ?? reader).nextSource) removeOldLinks(reader);
    reader.cursor = undefined;
    // `fn` can stop its own reader, then start more work.
    if (reader.stopped) undoLastRun(reader);
  }
}

function stopReader(reader: Reader) {
  try {
    undoLastRun(reader);
  } finally {
    // Also when reportError() throws.
    reader.cursor = undefined;
    removeOldLinks(reader);
    reader.stopped = true;
    reader.nextCheck = undefined;
  }
}

function enqueueEffect(effect: Effect) {
  if (lastEffect) {
    effect.next = lastEffect.next;
    lastEffect = lastEffect.next = effect;
  } else {
    lastEffect = effect.next = effect;
    // At the end, because it can throw near the limit of the call stack.
    addBatch(runEffects);
  }
}

export function runEffects() {
  runBatch(runEffects, () => {
    let effect: Effect | undefined;
    const last = lastEffect as Effect;
    let first = last.next as Effect;
    lastEffect = undefined;
    try {
      while (effect !== last) {
        effect = first;
        first = effect.next as Effect;
        effect.next = undefined;
        // The check calculates computed values, and these can stop the effect.
        if (hasChanged(effect) && !effect.stopped) effect.start();
      }
    } finally {
      // If an error stopped the batch, the other effects wait for the next one.
      while (effect !== last) {
        effect = first;
        first = effect.next as Effect;
        enqueueEffect(effect);
      }
    }
  });
}

/** Make a signal. An effect that reads its `value` runs again when the value changes. */
export function signal<T>(initial: T): Signal<T> {
  return new SignalSource(initial);
}

/** The same source without a setter, so that code cannot write it. */
export function readOnly<T>(source: Signal<T>): ReadonlySignal<T> {
  return {
    get value() {
      return source.value;
    },
  };
}

/** Run `fn` now, and again when a signal that it read changes. Returns a function that stops it. */
export function effect(fn: Fn): Fn {
  const self = new Effect(fn);
  // Make this function here, and before the first run. With stopOf() or after the run, the stop of
  // many effects is slower.
  const stop = () => stopReader(self);
  addCleanup(self);
  self.start();
  return stop;
}

/** A read-only value that comes from other signals. */
export function computed<T>(fn: () => T): ReadonlySignal<T> {
  const self = new Computed(fn);
  addCleanup(self);
  return self;
}
