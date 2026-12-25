/** The typecheck is the test: each `@ts-expect-error` fails if the next line has no type error. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanup, json, mount } from './index.ts';

/** The two types are identical. `any` and a missing `readonly` make a difference. */
type Same<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : never;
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

test('json gives a text, and cleanup gives nothing', () => {
  const check = () => {
    const tag = json('week', { total: 7 });
    same<typeof tag, string>(true);
    // @ts-expect-error The name is a text.
    json(1, {});
    const done = cleanup();
    same<typeof done, void>(true);
    // @ts-expect-error cleanup() has no argument.
    cleanup('week');
  };
  assert.ok(check);
});
