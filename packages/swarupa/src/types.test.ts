/** The typecheck is the test: each `@ts-expect-error` fails if the next line has no type error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bind } from './bind.ts';
import { type Context, define } from './define.ts';
import { fromAttr } from './from-attr.ts';
import { inject, provide, type Token } from './inject.ts';
import { prop } from './prop.ts';
import { computed, signal, untracked } from './signals.ts';
import './testing/dom.ts';

interface StarCount extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'star-count': StarCount;
  }
}

/** The two types are the same, in both directions. */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const same = <A, B>(_same: Same<A, B>) => {};

test('the selector gives the element type', () => {
  const check = ({ get, query, queryAll }: Context, name: 'a' | 'b') => {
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
  const check = ({ get }: Context, selector: string) => {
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

test('a component can only make a property that its type has', () => {
  define('star-count', ({ host }) => {
    prop(host, 'value', 1).value.toFixed();
    // @ts-expect-error The property has a different name.
    prop(host, 'valeu', 1);
    // @ts-expect-error The property is a number.
    prop(host, 'value', '1');
  });
  define('plain-count', ({ host }) => {
    // @ts-expect-error The component did not register a type.
    prop(host, 'value', 1);
  });
});

test('untracked has the type of the result of its function', () => {
  const name = signal<string | null>('Ada');
  const value = untracked(() => name.value);
  same<typeof value, string | null>(true);
  // @ts-expect-error The function gets no argument.
  untracked((count: number) => count);
});

test('fromAttr accepts each element, and code cannot write its signal', () => {
  const check = (element: Element, svg: SVGElement) => {
    const title = fromAttr(element, 'title');
    same<typeof title.value, string | null>(true);
    // @ts-expect-error The signal is read-only.
    title.value = 'One';
    fromAttr(svg, 'viewBox');
    // @ts-expect-error The document has no attributes.
    fromAttr(document, 'title');
  };
  assert.ok(check);
});

test('bind accepts only a signal with the type of the property', () => {
  const check = ({ get }: Context) => {
    const name = signal('');
    const count = signal(0);
    const done = signal(false);
    const size = signal<'s' | 'm'>('s');
    bind(get('input.name'), 'value', name);
    bind(get('textarea'), 'value', name);
    bind(get('select'), 'value', size);
    bind(get('input'), 'valueAsNumber', count);
    bind(get('input'), 'checked', done);
    const stop = bind(get('input'), 'value', { value: '' });
    same<typeof stop, () => void>(true);
    // TypeScript ignores `readonly` here.
    bind(
      get('input'),
      'value',
      computed(() => name.value),
    );
    // @ts-expect-error The value of a number input is a text.
    bind(get('input'), 'value', count);
    // @ts-expect-error valueAsNumber is a number.
    bind(get('input'), 'valueAsNumber', name);
    // @ts-expect-error checked is a boolean.
    bind(get('input'), 'checked', name);
    // @ts-expect-error A select has no valueAsNumber.
    bind(get('select'), 'valueAsNumber', count);
    // @ts-expect-error A textarea has no checked.
    bind(get('textarea'), 'checked', done);
    // @ts-expect-error bind() does not support this property.
    bind(get('input'), 'placeholder', name);
    // @ts-expect-error A class does not give the type of an input.
    bind(get('.name'), 'value', name);
  };
  assert.ok(check);
});

test('a token connects the type of the provided value with the type of the signal', () => {
  const theme: Token<'light' | 'dark'> = Symbol('theme');
  const check = (host: HTMLElement) => {
    provide(host, theme, () => 'dark');
    // @ts-expect-error The token does not permit this text.
    provide(host, theme, () => 'blue');
    // @ts-expect-error The second argument is a function.
    provide(host, theme, 'dark');
    const mode = inject(host, theme);
    same<typeof mode.value, 'light' | 'dark' | undefined>(true);
    // @ts-expect-error The signal is read-only.
    mode.value = 'light';
    // @ts-expect-error A text is not a token.
    inject(host, 'theme');
    // @ts-expect-error The token is for a different type.
    const size: Token<number> = theme;
    // @ts-expect-error A parent could then provide a text that the child does not expect.
    const any: Token<string> = theme;
    return [size, any];
  };
  assert.ok(check);
});
