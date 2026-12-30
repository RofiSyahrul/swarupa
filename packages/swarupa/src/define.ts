import { canStart } from './batches.ts';
import { nameOf } from './name.ts';
import { enqueue, type Job } from './queue.ts';
import { Scope } from './scope.ts';
import type { ElementOf, Match } from './types.ts';

/** What a setup gets: its host, and the functions that find elements in it. */
export interface SetupContext<Host extends HTMLElement = HTMLElement> {
  host: Host;
  /** The only element that matches. Throws an error if there is none, or more than one. */
  get<S extends string>(selector: S): Match<S>;
  /** The only element that matches, or null. Throws an error if there is more than one. */
  query<S extends string>(selector: S): Match<S> | null;
  /** All elements that match, in document order. */
  queryAll<S extends string>(selector: S): Match<S>[];
}

/** The functions that find elements in `host`: a component, or a row. */
export function createContext<Host extends HTMLElement>(host: Host): SetupContext<Host> {
  const queryAll = <S extends string>(selector: S) => [
    ...host.querySelectorAll<Match<S>>(selector),
  ];
  const query = <S extends string>(selector: S) => {
    const found = host.querySelectorAll<Match<S>>(selector);
    if (found.length < 2) return found[0] ?? null;
    throw new Error(`${nameOf(host)} has ${found.length} elements for "${selector}", not one`);
  };
  const get = <S extends string>(selector: S) => {
    const element = query(selector);
    if (element) return element;
    throw new Error(`${nameOf(host)} has no "${selector}"`);
  };
  return { host, get, query, queryAll };
}

type Setup = (context: SetupContext<never>) => void;

/**
 * The job of a component is also its scope, so that a component needs only one object. Only stop()
 * may end it, because dispose() does not make it inactive.
 */
class ComponentJob extends Scope implements Job {
  readonly host: HTMLElement;
  readonly #setup: Setup;
  #active = false;

  constructor(host: HTMLElement, setup: Setup) {
    super();
    this.host = host;
    this.#setup = setup;
  }

  start() {
    if (this.#active || !canStart(this.host)) return;
    this.#active = true;
    // Not `this.#setup()`, because the setup would get this object as `this`.
    const setup = this.#setup;
    this.setUp(() => setup(createContext(this.host as never)));
  }

  stop() {
    if (!this.#active) return;
    this.#active = false;
    this.dispose();
  }
}

/**
 * Register a component. `setup` runs in a microtask when an element with this tag comes on the page,
 * but not before the browser read all the HTML of the page.
 */
export function define<Tag extends string>(
  tag: Tag,
  setup: (context: SetupContext<ElementOf<Tag>>) => void,
): void {
  customElements.define(
    tag,
    class extends HTMLElement {
      readonly #job = new ComponentJob(this, setup);

      connectedCallback() {
        enqueue(this.#job);
      }

      disconnectedCallback() {
        enqueue(this.#job);
      }
    },
  );
}
