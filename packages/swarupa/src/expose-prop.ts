import { type Signal, signal } from './signals.ts';

/** The signals of each element, by property name. The browser can free an element with its signals. */
const signals = new WeakMap<HTMLElement, Map<string, unknown>>();

/**
 * Make a signal, and a property on `host` that reads and writes it. It keeps a value that other
 * code set before the setup. When the component returns to the page, it gets the same signal.
 */
export function exposeProp<Host extends HTMLElement, Name extends keyof Host & string>(
  host: Host,
  name: Name,
  initial: Host[Name],
): Signal<Host[Name]> {
  const ofHost = signals.get(host) ?? new Map<string, unknown>();
  signals.set(host, ofHost);
  const known = ofHost.get(name) as Signal<Host[Name]> | undefined;
  if (known) return known;

  const value = signal(Object.hasOwn(host, name) ? host[name] : initial);
  ofHost.set(name, value);
  Object.defineProperty(host, name, {
    configurable: true,
    get: () => value.value,
    set: (next: Host[Name]) => {
      value.value = next;
    },
  });
  return value;
}
