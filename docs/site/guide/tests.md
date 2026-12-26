---
order: 90
---

# Tests

The package `swarupa-testing` has helpers to test your components. They work with each test runner, in Node and in a real browser.

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flush } from 'swarupa';
import { mount } from 'swarupa-testing';
import '../src/click-counter.ts';

test('a click adds one', () => {
  const counter = mount(`
    <click-counter>
      <button type="button">Add one</button>
      <output>3</output>
    </click-counter>
  `);
  counter.querySelector('button')?.click();
  flush();
  assert.equal(counter.querySelector('output')?.textContent, '4');
});
```

1. Import the script of the component. It calls `define()`.
2. Give [`mount()`](#the-helpers) the HTML that the server sends.
3. Use the component as a user does.
4. Call [`flush()`](../api/signals/flush.md). The page changes only after that.
5. Check what the user sees.

## The helpers

| Export | Description |
|---|---|
| `mount(html)` | Puts the HTML at the end of the page, starts its components and returns the element. The HTML must have exactly one element at the top, without text next to it. |
| `cleanup()` | Removes the elements of all `mount()` calls, and stops their components. |
| `json(name, data)` | Makes the script tag that [`getJson(root, name)`](../api/setup/get-json.md) reads. Put it in the HTML of `mount()`. |

`mount()` and `cleanup()` call `flush()` themselves. Call it after each other change.

`mount()` returns an `HTMLElement`. For another type, write it: `mount<HTMLTableRowElement>(…)`.

```ts
import { json, mount } from 'swarupa-testing';

const orders = { workdays: [4, 6], weekend: [9] };
mount(`
  <week-total>
    ${json('orders', orders)}
    <input type="checkbox" />
    <output></output>
  </week-total>
`);
```

## Tests in Node

Node has no page, so install [happy-dom](https://github.com/capricorn86/happy-dom) too:

```sh
npm install --save-dev swarupa-testing @happy-dom/global-registrator
```

Write one setup file for all tests:

```js
// setup-tests.js
import 'swarupa-testing/node';
import { afterEach } from 'node:test';
import { cleanup } from 'swarupa-testing';

afterEach(cleanup);
```

Then start the tests with it:

```sh
node --import ./setup-tests.js --test
```

`swarupa-testing/node` gives Node two things:

- **The browser globals of happy-dom.** If your test runner has a `document` already, the import keeps it.
- **`reportError()`.** Swarupa gives it each error in a setup, an effect or a cleanup.

The setup file must load before the tests. Libraries such as `user-event` look for the page when they load.

## Errors in components

An error in a setup does not go to the caller of `mount()`. As in a browser, the window gets an `error` event. If no listener prevents the event, the test run fails.

To test such an error, listen to the event:

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mount } from 'swarupa-testing';
import '../src/click-counter.ts';

test('a counter without a button is an error', () => {
  const errors = [];
  window.addEventListener('error', (event) => {
    event.preventDefault();
    errors.push(event.error);
  }, { once: true });
  mount('<click-counter><output>3</output></click-counter>');
  assert.match(errors[0].message, /has no "button"/);
});
```

## What needs a real browser

happy-dom has no layout. Test these things in a browser, for example with [Playwright](https://playwright.dev/):

- The size, the position and the visibility of an element, and thus [`onVisible()`](../api/setup/on-visible.md).
- The focus, and rows that move.
- A form reset, and the options of a `<select>`.

In a browser, call `mount()` after the HTML loaded, for example from a normal `<script type="module">`. Components do not start before that.
