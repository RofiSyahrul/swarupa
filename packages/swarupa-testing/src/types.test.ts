/** The typecheck is the test: each `@ts-expect-error` fails if the next line has no type error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mount } from './index.ts';

/** The two types are the same, in both directions. */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const same = <A, B>(_same: Same<A, B>) => {};

test('mount gives an HTMLElement, or the type that the test names', () => {
  const check = () => {
    const card = mount('<my-card></my-card>');
    same<typeof card, HTMLElement>(true);
    const button = mount<HTMLButtonElement>('<button></button>');
    same<typeof button, HTMLButtonElement>(true);
    const drawing = mount<SVGSVGElement>('<svg></svg>');
    same<typeof drawing, SVGSVGElement>(true);
    // @ts-expect-error A string is not an element.
    mount<string>('<p></p>');
  };
  assert.ok(check);
});
