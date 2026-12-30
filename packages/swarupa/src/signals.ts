import { addBatch, checkChange, runBatch } from './batches.ts';
import { addCleanup, type Cleanup, type Owner, runWith, undoWork } from './scope.ts';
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
  prevReader: Link | undefined;
  nextReader: Link | undefined;
}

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
  firstSource: Link | undefined;
  /** The link of the last read in the current run. There is none between two runs. */
  cursor: Link | undefined;
}

/** The seen value of a source that threw. It is different from each real value. */
const FAILED = {};

let currentReader: Reader | null = null;
let queuedEffects: Effect[] = [];
let runs = 0;

// The classes are internal. All objects of a class share its methods. Each class sets all its
// fields, so its objects have the same shape. A field without `#` is for the functions below.

/** A value that readers can follow. */
abstract class Source<T = unknown> {
  /** The last run that read this source. */
  readBy = 0;
  firstReader: Link | undefined = undefined;
  lastReader: Link | undefined = undefined;
  /** The value now. It does not add a reader. */
  abstract peek(): T;
}

class SignalSource<T> extends Source<T> {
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
  firstSource: Link | undefined = undefined;
  cursor: Link | undefined = undefined;
  queued = false;
  readonly #fn: Fn;

  constructor(fn: Fn) {
    this.#fn = fn;
  }

  notify(link: Link) {
    noteChange(this, link);
    if (!this.queued) enqueueEffect(this);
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

class Computed<T> extends Source<T> implements Reader {
  cleanups: Cleanup[] | undefined = undefined;
  stopped = false;
  nextCheck: Reader['nextCheck'] = true;
  run = 0;
  firstSource: Link | undefined = undefined;
  cursor: Link | undefined = undefined;
  readonly #fn: () => T;
  #result: T | undefined = undefined;
  #failure: { error: unknown } | null = null;
  #calculating = false;
  /** A source changed, so the result can be old. */
  #stale = true;
  /** The readers know that this value is stale. */
  #notified = false;

  constructor(fn: () => T) {
    super();
    this.#fn = fn;
  }

  notify(link: Link) {
    this.#stale = true;
    // Before the first read of a calculation, the link can be an old one. No later check removes it.
    if (!this.#calculating || this.cursor) noteChange(this, link);
    if (this.#notified) return;
    // Before the message, because a value that read itself is its own reader.
    this.#notified = true;
    try {
      notifyReaders(this);
    } catch (error) {
      // An error on its way must not hide the next change.
      this.#notified = false;
      throw error;
    }
  }

  dispose() {
    stopReader(this);
  }

  peek() {
    if (this.#calculating) throw new Error('A computed value reads itself');
    // No signal tells a stopped value about a change.
    if (this.#stale || this.stopped) {
      this.#calculating = true;
      try {
        // Not in hasChanged(), because more code there makes the other readers slower.
        if (this.stopped || hasChanged(this)) {
          this.#failure = null;
          undoLastRun(this);
          this.#result = runReader(this, this.#fn);
        }
      } catch (error) {
        this.#failure = { error };
      } finally {
        this.#calculating = false;
        this.#stale = false;
        // At the end, because `fn` can change its own source.
        this.#notified = false;
      }
    }
    if (this.#failure) throw this.#failure.error;
    return this.#result as T;
  }

  get value() {
    let seen: unknown = FAILED;
    try {
      const value = this.peek();
      seen = value;
      return value;
    } finally {
      // Also after an error, so that the reader runs again when this value works.
      addLink(this, seen);
      // The next check asks this value in the sequence of the reads.
      const reader = currentReader;
      if (reader && reader.nextCheck !== true) reader.nextCheck = false;
    }
  }
}

/** Connect `source` with the current reader. Uses the link of the last run if it has the same place. */
function addLink(source: Source, seen: unknown) {
  const reader = currentReader;
  if (!reader) return;
  const { cursor, run } = reader;
  const next = cursor ? cursor.nextSource : reader.firstSource;
  // First, because most reads end here. A stopped reader has no links, so `next` is empty. Two links
  // in sequence never have the same source, so the cursor cannot have this one. V8 is slower with
  // `next?.source` here.
  if (next !== undefined && next.source === source) {
    if (source.readBy === run) return;
    source.readBy = run;
    next.seen = seen;
    next.run = run;
    reader.cursor = next;
    return;
  }
  // This run read the source before. A run of another reader between two reads can hide that, and
  // then the reader gets one more link.
  if (reader.stopped || source.readBy === run || cursor?.source === source) return;
  source.readBy = run;

  const last = source.lastReader;
  const link: Link = {
    source,
    reader,
    seen,
    run,
    nextSource: next,
    prevReader: last,
    nextReader: undefined,
  };
  if (last) last.nextReader = link;
  else source.firstReader = link;
  source.lastReader = link;
  if (cursor) cursor.nextSource = link;
  else reader.firstSource = link;
  reader.cursor = link;
}

/** Remove the links after the cursor: the last run did not use them. Without a cursor, remove all. */
function removeOldLinks(reader: Reader) {
  const { cursor } = reader;
  let link = cursor ? cursor.nextSource : reader.firstSource;
  if (cursor) cursor.nextSource = undefined;
  else reader.firstSource = undefined;

  for (; link; link = link.nextSource) {
    const { source, prevReader, nextReader } = link;
    if (prevReader) prevReader.nextReader = nextReader;
    else source.firstReader = nextReader;
    if (nextReader) nextReader.prevReader = prevReader;
    else source.lastReader = prevReader;
  }
}

function notifyReaders(source: Source) {
  for (let link = source.firstReader; link; link = link.nextReader) {
    link.reader.notify(link);
  }
}

/** A source changed. If the current run of its reader read it already, that run used the old value. */
function noteChange(reader: Reader, link: Link) {
  if (reader.cursor) {
    if (link.run === reader.run) reader.nextCheck = true;
  } else if (reader.nextCheck === undefined) reader.nextCheck = link;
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
  try {
    for (let link = reader.firstSource; link; link = link.nextSource) {
      if (!Object.is(link.source.peek(), link.seen)) return true;
    }
  } catch {
    return true;
  }
  return false;
}

/**
 * Call `fn` and return its result. The current effect or computed value does not follow the signals
 * that `fn` reads.
 */
export function untracked<T>(fn: () => T): T {
  const prevReader = currentReader;
  currentReader = null;
  try {
    return fn();
  } finally {
    currentReader = prevReader;
  }
}

function undoLastRun(reader: Reader) {
  if (reader.cleanups?.length) untracked(() => undoWork(reader));
}

/** Call `fn` for `reader`, after undoLastRun(). The reader follows only the sources that `fn` reads. */
function runReader<T>(reader: Reader, fn: () => T): T {
  // Not in a shared function with untracked(): each call here makes long chains less deep.
  const prevReader = currentReader;
  reader.run = ++runs;
  reader.nextCheck = undefined;
  currentReader = reader;
  try {
    return runWith(reader, fn);
  } finally {
    currentReader = prevReader;
    removeOldLinks(reader);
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
  effect.queued = true;
  if (queuedEffects.length === 0) addBatch(runEffects);
  queuedEffects.push(effect);
}

export function runEffects() {
  runBatch(runEffects, () => {
    const batch = queuedEffects;
    queuedEffects = [];
    let done = 0;
    try {
      // An index is faster here than for…of with a counter.
      while (done < batch.length) {
        const effect = batch[done++] as Effect;
        effect.queued = false;
        // The check calculates computed values, and these can stop the effect.
        if (hasChanged(effect) && !effect.stopped) effect.start();
      }
    } finally {
      // If an error stopped the batch, the other effects wait for the next one.
      batch.slice(done).forEach(enqueueEffect);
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
