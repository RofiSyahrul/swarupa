import { isEndlessLoop, loopError } from './batches.ts';
import { nameOf } from './name.ts';
import { enqueue, type Job } from './queue.ts';
import { createScope } from './scope.ts';
import type { ElementOf, Match } from './types.ts';

/** What a setup gets: its host, and the functions that find elements in it. */
export interface Context<Host extends HTMLElement = HTMLElement> {
  host: Host;
  /** The only element that matches. Throws an error if there is none, or more than one. */
  get<S extends string>(selector: S): Match<S>;
  /** The only element that matches, or null. Throws an error if there is more than one. */
  query<S extends string>(selector: S): Match<S> | null;
  /** All elements that match, in document order. */
  queryAll<S extends string>(selector: S): Match<S>[];
}

/** The functions that find elements in `host`: a component, or a row. */
export function createContext<Host extends HTMLElement>(host: Host): Context<Host> {
  const queryAll = <S extends string>(selector: S) => [
    ...host.querySelectorAll<Match<S>>(selector),
  ];
  const query = <S extends string>(selector: S) => {
    const [element = null, ...others] = queryAll(selector);
    if (others.length === 0) return element;
    throw new Error(`${nameOf(host)} has ${others.length + 1} elements for "${selector}", not one`);
  };
  const get = <S extends string>(selector: S) => {
    const element = query(selector);
    if (element) return element;
    throw new Error(`${nameOf(host)} has no "${selector}"`);
  };
  return { host, get, query, queryAll };
}

/** Register a component. `setup` runs in a microtask when an element with this tag comes on the page. */
export function define<Tag extends string>(
  tag: Tag,
  setup: (context: Context<ElementOf<Tag>>) => void,
): void {
  customElements.define(
    tag,
    class extends HTMLElement {
      #active = false;
      #scope = createScope();

      readonly #job: Job = {
        host: this,
        start: () => {
          if (this.#active) return;
          this.#active = true;
          try {
            this.#scope.run(() => setup(createContext(this as HTMLElement as ElementOf<Tag>)));
          } catch (error) {
            reportError(error);
            this.#scope.dispose();
          }
        },
        stop: () => {
          if (!this.#active) return;
          this.#active = false;
          this.#scope.dispose();
        },
      };

      connectedCallback() {
        // One batch more than for a signal. A loop with both thus stops at the change of the signal.
        if (!this.#active && isEndlessLoop(1)) {
          // Not with `throw`, which gives the error to the setup in some test environments.
          reportError(loopError(`${nameOf(this)} came on the page`));
        } else {
          enqueue(this.#job);
        }
      }

      disconnectedCallback() {
        // Without a setup there is nothing to stop. A job here could start the component again.
        if (this.#active) enqueue(this.#job);
      }
    },
  );
}
