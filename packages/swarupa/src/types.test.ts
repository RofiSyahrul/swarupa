/** The typecheck is the test: each `@ts-expect-error` fails if the next line has no type error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bindAttr,
  bindClass,
  bindGroup,
  bindInput,
  bindStyle,
  bindText,
  computed,
  define,
  delegate,
  each,
  effect,
  exposeProp,
  flush,
  getAbortSignal,
  getJson,
  on,
  onCleanup,
  onVisible,
  type ReadonlySignal,
  readAttr,
  readFromParent,
  readOnEvent,
  readVisible,
  type SetupContext,
  type Signal,
  savedSignal,
  shareWithChildren,
  signal,
  type Token,
  untracked,
} from './index.ts';
import './testing/dom.ts';

interface StarCount extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'star-count': StarCount;
  }
}

/** The two types are identical. `any` and a missing `readonly` make a difference. */
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : never;
const same = <A, B>(_same: Same<A, B>) => {};

test('the selector gives the element type', () => {
  const check = ({ get, query, queryAll }: SetupContext, name: 'a' | 'b') => {
    const button = get('button');
    same<typeof button, HTMLButtonElement>(true);
    const nested = query('.bar > button.open:not(.old, .new)');
    same<typeof nested, HTMLButtonElement | null>(true);
    const links = queryAll('nav a[href]');
    same<typeof links, HTMLAnchorElement[]>(true);
    const drawing = get('.ring svg');
    same<typeof drawing, SVGSVGElement>(true);
    const count = get(`[data-tile="${name}"] star-count`);
    same<typeof count, StarCount>(true);
  };
  assert.ok(check);
});

test('a selector without one clear tag at its end gives an HTMLElement', () => {
  const check = ({ get }: SetupContext, selector: string) => {
    const panel = get('.panel');
    same<typeof panel, HTMLElement>(true);
    const list = get('a, button');
    same<typeof list, HTMLElement>(true);
    const words = get('[title="Open button.open"]');
    same<typeof words, HTMLElement>(true);
    const unknown = get(selector);
    same<typeof unknown, HTMLElement>(true);
    // @ts-expect-error A class does not give the type of a button.
    get('.panel').disabled;
  };
  assert.ok(check);
});

test('the context of a setup has the host with the type of its tag', () => {
  const check = () => {
    define('star-count', (context) => {
      same<typeof context, SetupContext<StarCount>>(true);
      same<typeof context.host, StarCount>(true);
    });
    define('plain-count', (context) => same<typeof context, SetupContext>(true));
    // @ts-expect-error A component has a setup.
    define('empty-count');
  };
  assert.ok(check);
});

test('only a form field gets internals', () => {
  const check = () => {
    define(
      'star-count',
      (context) => {
        same<typeof context.host, StarCount>(true);
        same<typeof context.internals, ElementInternals>(true);
      },
      { formAssociated: true },
    );
    define('star-count', (context) => {
      // @ts-expect-error The component is not a form field.
      context.internals;
    });
    // @ts-expect-error Without the option, a component is not a form field.
    define('star-count', () => {}, { formAssociated: false });
    // @ts-expect-error The option has a different name.
    define('star-count', () => {}, { formAssociatd: true });
  };
  assert.ok(check);
});

test('a component can only make a property that its type has', () => {
  define('star-count', ({ host }) => {
    exposeProp(host, 'value', 1).value.toFixed();
    // @ts-expect-error The property has a different name.
    exposeProp(host, 'valeu', 1);
    // @ts-expect-error The property is a number.
    exposeProp(host, 'value', '1');
  });
  define('plain-count', ({ host }) => {
    // @ts-expect-error The component did not register a type.
    exposeProp(host, 'value', 1);
  });
});

test('code can write a signal, and only read a computed value', () => {
  const check = () => {
    const count = signal(1);
    same<typeof count, Signal<number>>(true);
    count.value = 2;
    // @ts-expect-error The signal is a number.
    count.value = '2';
    const double = computed(() => count.value * 2);
    same<typeof double, ReadonlySignal<number>>(true);
    // @ts-expect-error The value is read-only.
    double.value = 4;
    const readable: ReadonlySignal<number> = count;
    // @ts-expect-error A signal of the type ReadonlySignal is read-only.
    readable.value = 3;
  };
  assert.ok(check);
});

test('effect, onCleanup, onVisible and flush have the type of their result', () => {
  const check = (element: Element) => {
    const stop = effect(() => {});
    same<typeof stop, () => void>(true);
    // @ts-expect-error The function gets no argument.
    effect((count: number) => count);
    const nothing = onCleanup(stop);
    same<typeof nothing, void>(true);
    // @ts-expect-error A cleanup is a function.
    onCleanup(null);
    const cancel = onVisible(element, () => {});
    same<typeof cancel, () => void>(true);
    onVisible(element, () => {}, { margin: '0px 0px -40px 0px' });
    // @ts-expect-error The document cannot come into view.
    onVisible(document, () => {});
    // @ts-expect-error A margin has a unit.
    onVisible(element, () => {}, { margin: 40 });
    const done = flush();
    same<typeof done, void>(true);
    // @ts-expect-error flush() has no argument.
    flush(() => {});
  };
  assert.ok(check);
});

test('a binding accepts the values that it can show', () => {
  const check = (element: Element, svg: SVGElement, math: MathMLElement, host: HTMLElement) => {
    const stops = [
      bindText(element, () => 1),
      bindAttr(element, 'title', () => null),
      bindClass(element, 'open', () => true),
      bindStyle(host, '--part', () => 0.5),
      bindStyle(svg, 'opacity', () => 0.5),
      bindStyle(math, 'opacity', () => 0.5),
    ];
    same<typeof stops, (() => void)[]>(true);
    // @ts-expect-error A text is not null.
    bindText(element, () => null);
    // @ts-expect-error An attribute is not an object.
    bindAttr(element, 'title', () => ({}));
    // @ts-expect-error The result is a boolean.
    bindClass(element, 'open', () => 'yes');
    // @ts-expect-error A style is not a boolean.
    bindStyle(host, 'opacity', () => true);
    // @ts-expect-error Not each element has styles.
    bindStyle(element, 'opacity', () => 1);
  };
  assert.ok(check);
});

test('each gives the row its context and a read-only signal with the item', () => {
  const check = (list: HTMLElement) => {
    const items: readonly { id: number }[] = [];
    const result = each(
      list,
      () => items,
      ({ id }) => id,
      (row, item) => {
        same<typeof row, SetupContext>(true);
        same<typeof item, ReadonlySignal<{ id: number }>>(true);
        // @ts-expect-error The signal is read-only.
        item.value = { id: 1 };
      },
    );
    same<typeof result, void>(true);
    each(
      list,
      () => items,
      // @ts-expect-error A key is a text or a number.
      (item) => item,
      () => {},
    );
  };
  assert.ok(check);
});

test('the target and the name give the type of the event', () => {
  const check = (button: HTMLButtonElement, svg: SVGSVGElement, math: MathMLElement) => {
    const stop = on(button, 'click', (event) => same<typeof event, PointerEvent>(true));
    same<typeof stop, () => void>(true);
    on(svg, 'click', (event) => same<typeof event, PointerEvent>(true));
    on(math, 'keydown', (event) => same<typeof event, KeyboardEvent>(true));
    on(window, 'storage', (event) => same<typeof event, StorageEvent>(true));
    on(document, 'visibilitychange', (event) => same<typeof event, Event>(true));
    on(matchMedia('print'), 'change', (event) => same<typeof event, MediaQueryListEvent>(true));
    on(button, 'my-event', (event) => same<typeof event, Event>(true));
    // @ts-expect-error A click has no key.
    on(button, 'click', (event) => event.key);
    on(window, ['resize', 'storage'], (event) => same<typeof event, UIEvent | StorageEvent>(true));
    // @ts-expect-error Only one of the two events has a key.
    on(button, ['click', 'keydown'], (event) => event.key);
  };
  assert.ok(check);
});

test('delegate gives the match the type of its selector', () => {
  const check = (host: HTMLElement, svg: SVGSVGElement, math: MathMLElement, selector: string) => {
    const stop = delegate(host, 'keydown', '.bar button.open', (event, match) => {
      same<typeof event, KeyboardEvent>(true);
      same<typeof match, HTMLButtonElement>(true);
    });
    same<typeof stop, () => void>(true);
    delegate(document, 'click', 'svg', (_event, match) => same<typeof match, SVGSVGElement>(true));
    delegate(svg, 'click', 'path', (event, match) => {
      same<typeof event, PointerEvent>(true);
      same<typeof match, SVGPathElement>(true);
    });
    delegate(math, 'click', 'mi', (event) => same<typeof event, PointerEvent>(true));
    delegate(host, 'click', '[data-day]', (_event, match) => same<typeof match, HTMLElement>(true));
    delegate(host, 'click', selector, (_event, match) => same<typeof match, HTMLElement>(true));
    delegate(host, ['click', 'keydown'], 'a', (event, match) => {
      same<typeof event, PointerEvent | KeyboardEvent>(true);
      same<typeof match, HTMLAnchorElement>(true);
    });
    delegate(host, 'toggle', 'details', () => {}, { capture: true, passive: true });
    // @ts-expect-error An event without a match would use `once`.
    delegate(host, 'click', 'a', () => {}, { once: true });
    const options: AddEventListenerOptions = { once: true };
    // @ts-expect-error The options in a variable can also have `once`.
    delegate(host, 'click', 'a', () => {}, options);
    // @ts-expect-error A plain element does not have the types of the events.
    delegate(host as Element, 'click', 'button', () => {});
    // @ts-expect-error The window has no elements.
    delegate(window, 'click', 'button', () => {});
  };
  assert.ok(check);
});

test('getJson has the type that the component names', () => {
  const check = (host: HTMLElement) => {
    const week = getJson<{ total: number }>(host, 'week');
    same<typeof week, { total: number }>(true);
    getJson(document, 'week');
    // @ts-expect-error The name is a text.
    getJson(host, 1);
  };
  assert.ok(check);
});

test('untracked has the type of the result of its function', () => {
  const name = signal<string | null>('Ada');
  const value = untracked(() => name.value);
  same<typeof value, string | null>(true);
  // @ts-expect-error The function gets no argument.
  untracked((count: number) => count);
});

test('readAttr accepts each element, and code cannot write its signal', () => {
  const check = (element: Element, svg: SVGElement) => {
    const title = readAttr(element, 'title');
    same<typeof title, ReadonlySignal<string | null>>(true);
    // @ts-expect-error The signal is read-only.
    title.value = 'One';
    readAttr(svg, 'viewBox');
    // @ts-expect-error The document has no attributes.
    readAttr(document, 'title');
  };
  assert.ok(check);
});

test('readOnEvent knows the event from the target and the name, and gives a read-only signal', () => {
  const check = (button: HTMLButtonElement) => {
    const wide = matchMedia('(min-width: 60rem)');
    const isWide = readOnEvent(wide, 'change', (event) => {
      same<typeof event, MediaQueryListEvent | undefined>(true);
      return wide.matches;
    });
    same<typeof isWide, ReadonlySignal<boolean>>(true);
    // @ts-expect-error The signal is read-only.
    isWide.value = true;
    const isOnline = readOnEvent(window, ['online', 'offline'], () => navigator.onLine);
    same<typeof isOnline, ReadonlySignal<boolean>>(true);
    readOnEvent(window, ['storage', 'resize'], (event) =>
      same<typeof event, StorageEvent | UIEvent | undefined>(true),
    );
    readOnEvent(document, 'visibilitychange', (event) =>
      same<typeof event, Event | undefined>(true),
    );
    const x = readOnEvent(button, 'click', (event) => event?.clientX ?? 0, { capture: true });
    same<typeof x, ReadonlySignal<number>>(true);
    // @ts-expect-error There is no event at the start.
    readOnEvent(button, 'click', (event) => event.clientX);
  };
  assert.ok(check);
});

test('readVisible gives a read-only signal, and has the option of onVisible', () => {
  const check = (element: Element, svg: SVGElement) => {
    const isInView = readVisible(element);
    same<typeof isInView, ReadonlySignal<boolean>>(true);
    // @ts-expect-error The signal is read-only.
    isInView.value = true;
    readVisible(svg, { margin: '-50% 0px' });
    // @ts-expect-error A margin has a unit.
    readVisible(element, { margin: 40 });
    // @ts-expect-error The document cannot come into view.
    readVisible(document);
  };
  assert.ok(check);
});

test('savedSignal has a text, or the type of the result of parse', () => {
  const check = (get: SetupContext['get']) => {
    const theme = savedSignal('theme');
    same<typeof theme, Signal<string | null>>(true);
    const tab = savedSignal('tab', { storage: () => sessionStorage });
    same<typeof tab, Signal<string | null>>(true);
    const count = savedSignal('count', { parse: Number, storage: () => localStorage });
    same<typeof count, Signal<number | null>>(true);
    count.value = null;
    // @ts-expect-error The value is a number.
    count.value = 'one';
    savedSignal('count', {
      parse: (saved) => same<typeof saved, unknown>(true),
    });
    // @ts-expect-error The library calls JSON.parse() itself.
    savedSignal('count', { parse: (saved) => JSON.parse(saved) });
    // @ts-expect-error The storage must answer immediately.
    savedSignal('tab', { storage: () => ({ ...sessionStorage, getItem: async () => null }) });
    // @ts-expect-error The storage is a function, because a browser can block it.
    savedSignal('tab', { storage: sessionStorage });
    // @ts-expect-error The value can be null.
    bindInput(get('input'), 'value', theme);
  };
  assert.ok(check);
});

test('getAbortSignal gives the signal of the browser', () => {
  const check = () => {
    const request = getAbortSignal();
    same<typeof request, AbortSignal>(true);
    return fetch('/users', { signal: request });
  };
  assert.ok(check);
});

test('bindInput accepts only a signal with the type of the property', () => {
  const check = ({ get }: SetupContext) => {
    const name = signal('');
    const count = signal(0);
    const done = signal(false);
    const size = signal<'s' | 'm'>('s');
    bindInput(get('input.name'), 'value', name);
    bindInput(get('textarea'), 'value', name);
    bindInput(get('select'), 'value', size);
    bindInput(get('input'), 'valueAsNumber', count);
    bindInput(get('input'), 'checked', done);
    const stop = bindInput(get('input'), 'value', { value: '' });
    same<typeof stop, () => void>(true);
    // TypeScript ignores `readonly` here.
    bindInput(
      get('input'),
      'value',
      computed(() => name.value),
    );
    // @ts-expect-error The value of a number input is a text.
    bindInput(get('input'), 'value', count);
    // @ts-expect-error valueAsNumber is a number.
    bindInput(get('input'), 'valueAsNumber', name);
    // @ts-expect-error checked is a boolean.
    bindInput(get('input'), 'checked', name);
    // @ts-expect-error A select has no valueAsNumber.
    bindInput(get('select'), 'valueAsNumber', count);
    // @ts-expect-error A textarea has no checked.
    bindInput(get('textarea'), 'checked', done);
    // @ts-expect-error bindInput() does not support this property.
    bindInput(get('input'), 'placeholder', name);
    // @ts-expect-error A class does not give the type of an input.
    bindInput(get('.name'), 'value', name);
  };
  assert.ok(check);
});

test('a token connects the type of the shared value with the type of the signal', () => {
  const theme: Token<'light' | 'dark'> = Symbol('theme');
  const check = (host: HTMLElement) => {
    shareWithChildren(host, theme, () => 'dark');
    // @ts-expect-error The token does not permit this text.
    shareWithChildren(host, theme, () => 'blue');
    // @ts-expect-error The second argument is a function.
    shareWithChildren(host, theme, 'dark');
    const mode = readFromParent(host, theme);
    same<typeof mode, ReadonlySignal<'light' | 'dark' | undefined>>(true);
    // @ts-expect-error The signal is read-only.
    mode.value = 'light';
    // @ts-expect-error A text is not a token.
    readFromParent(host, 'theme');
    // @ts-expect-error The token is for a different type.
    const size: Token<number> = theme;
    // @ts-expect-error A parent could then share a text that the child does not expect.
    const any: Token<string> = theme;
    return [size, any];
  };
  assert.ok(check);
});

test('bindGroup accepts a text or an array of texts, for the correct element', () => {
  const check = ({ get }: SetupContext) => {
    const size = signal<'s' | 'm'>('s');
    const extras = signal<string[]>([]);
    const stop = bindGroup(get('fieldset'), size);
    same<typeof stop, () => void>(true);
    bindGroup(get('fieldset.extras'), extras);
    bindGroup(get('select'), extras);
    // @ts-expect-error bindInput() connects a select with a text.
    bindGroup(get('select'), size);
    // @ts-expect-error The value of an input is a text.
    bindGroup(get('fieldset'), signal([1]));
    // @ts-expect-error One checkbox needs bindInput().
    bindGroup(get('fieldset'), signal(true));
    // @ts-expect-error A form can have more than one group.
    bindGroup(get('form'), size);
  };
  assert.ok(check);
});
