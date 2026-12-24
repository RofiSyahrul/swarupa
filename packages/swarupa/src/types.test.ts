/** The typecheck is the test: each `@ts-expect-error` fails if the next line has no type error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Context, define } from './define.ts';
import { fromAttr } from './from-attr.ts';
import { prop } from './prop.ts';
import { signal, untracked } from './signals.ts';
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
