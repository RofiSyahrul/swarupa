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

/** No effect waits for the result of a computed value. */
const IDLE = {};

let currentReader: Reader | null = null;
let queuedEffects: Effect[] = [];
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
  #calculating = false;
  /** A source changed, so the result can be old. */
  #stale = true;
  /** The readers know that this value is stale. */
  #notified = false;
  /** The result that the effects in the tail know, while a job waits to ask for the new one. */
  #known: unknown = IDLE;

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
      // One effect alone can ask for the result itself.
      if (this.tail !== this && this.tail !== this.prevReader) this.#wait();
      else notifyReaders(this);
    } catch (error) {
      // An error on its way must not hide the next change.
      this.#notified = false;
      throw error;
    }
  }

  dispose() {
    stopReader(this);
  }

  /** One job waits for the batch, and not all the effects in the tail. */
  #wait() {
    notifyReaders(this, this.tail);
    // An effect that reads this value again gets a new link, because the result can be different.
    this.readBy = 0;
    if (this.#known === IDLE) {
      this.#known = this.#result;
      // Not a real effect: that one would report an error of reportError() a second time.
      enqueueEffect({ nextCheck: true, start: () => this.#ask() } as unknown as Effect);
    } else if (!Object.is(this.#known, this.#result)) {
      // The effects know different results, so the new result is different for some of them.
      this.#known = {};
    }
  }

  /** Run the effects that do not know the result. If it is the same, only the first one checks. */
  #ask() {
    const known = this.#known;
    const lastRun = runs;
    this.#known = IDLE;
    try {
      // A removed link keeps its next one. An effect can change this value again: the others then
      // check the newest result.
      for (
        let link = this.nextReader;
        link !== this && (this.#notified || !Object.is(known, this.#result));
        link = link.nextReader
      ) {
        const { reader, run } = link as Link;
        // Not a new link, because an effect that adds one in each run would never end the loop.
        if (run <= lastRun && reader instanceof Effect && hasChanged(reader) && !reader.stopped) {
          reader.start();
        }
      }
    } catch (error) {
      // The effects that did not run wait for the next batch.
      this.#wait();
      this.#known = {};
      throw error;
    }
  }

  peek() {
    if (this.#calculating) return new Failure(new Error('A computed value reads itself'));
    // No signal tells a stopped value about a change.
    if (this.#stale || this.stopped) {
      this.#calculating = true;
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
        this.#calculating = false;
        this.#stale = false;
        // At the end, because `fn` can change its own source.
        this.#notified = false;
      }
    }
    return this.#result;
  }

  get value() {
    const result = this.peek();
    const reader = currentReader;
    if (reader) {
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
  const reader = currentReader;
  if (!reader) return;
  const { cursor, run } = reader;
  const next = (cursor ?? reader).nextSource;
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

/** Tell the readers before `end`. */
function notifyReaders(source: Source, end: Place = source) {
  for (let link = source.nextReader; link !== end; link = link.nextReader) {
    (link as Link).reader.notify(link as Link);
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
  let link = reader.nextSource;
  while (link && Object.is(link.source.peek(), link.seen)) link = link.nextSource;
  return link !== undefined;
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
