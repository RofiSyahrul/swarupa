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
4. Call [`flush()`](../api/signals/flush.md). Without it, the page changes later, in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide).
5. Check what the user sees.

## Type in an input

[`bindInput()`](../api/page/bind-input.md) and [`bindGroup()`](../api/page/bind-group.md) listen to the event `input`, and not to a change of `value` by code. Send the event, as a browser does:

```ts
import { flush } from 'swarupa';
import { mount } from 'swarupa-testing';
import '../src/order-total.ts';

const order = mount(`
  <order-total>
    <data value="12"></data>
    <input class="tickets" type="number" value="2" />
    <input class="gift" type="checkbox" />
    <output>24</output>
  </order-total>
`);
const tickets = order.querySelector<HTMLInputElement>('.tickets');
if (tickets) tickets.value = '3';
tickets?.dispatchEvent(new Event('input', { bubbles: true }));
flush();
```

[user-event](https://testing-library.com/docs/user-event/intro) does this for you, with each key and the focus.

## Reset a saved signal

A [saved signal](../api/signals/saved-signal.md) at the top of a file keeps its value for all tests of the file. [`localStorage.clear()`](https://developer.mozilla.org/docs/Web/API/Storage/clear) does not change it, because the browser tells only the other tabs. Export the signal, and write `null` after each test:

```ts
import { afterEach } from 'node:test';
import { draft } from '../src/draft.ts';

afterEach(() => {
  draft.value = null;
});
```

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
- **[`reportError()`](https://developer.mozilla.org/docs/Web/API/Window/reportError).** Swarupa gives it each error in a setup, an effect or a cleanup.

To test a component that is a [form field](forms.md#a-component-as-a-form-field), also install [`element-internals-polyfill`](https://github.com/calebdwilliams/element-internals-polyfill). happy-dom does not have the function that such a component needs, and starts it with an error. `swarupa-testing/node` loads the package if your project has it.

```sh
npm install --save-dev element-internals-polyfill
```

Click the button that sends the form, as a user does. In happy-dom, [`form.checkValidity()`](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/checkValidity) and [`form.requestSubmit()`](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/requestSubmit) do not ask the component.

Node 22.18 and later run TypeScript files directly. To check their types with `tsc`, install `typescript` and `@types/node`. This `tsconfig.json` is for the components and the tests:

```json
{
  "compilerOptions": {
    "target": "es2023",
    "lib": ["es2023", "dom", "dom.iterable"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "types": ["node"],
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true
  }
}
```

The setup file must load before the tests. Libraries such as `user-event` look for the page when they load.

## Errors in components

An error in a setup does not go to the caller of `mount()`. As in a browser, the window gets an `error` event. If no listener prevents the event, the test run fails. For a test that is not `async`, `node:test` reports the file, and not the test.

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

- The size, the position and the visibility of an element, and thus [`onVisible()`](../api/setup/on-visible.md) and [`readVisible()`](../api/setup/read-visible.md).
- The focus, and rows that move.
- A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event), and the options of a `<select>`.
- For a form field: the message of the browser, a [`<fieldset disabled>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/fieldset), and the value after the component leaves the page and returns.

In a browser, call `mount()` after the HTML loaded, for example from a normal [`<script type="module">`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/script/type). Components do not start or stop before that.
