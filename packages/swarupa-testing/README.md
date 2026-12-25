# swarupa-testing

Helpers to test components that use [Swarupa](../swarupa/README.md). They work with each test runner, in Node and in a real browser.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { json, mount } from 'swarupa-testing';
import '../src/week-chart.js';

test('the chart shows the total', () => {
  const chart = mount(`<week-chart>${json('week', { total: 7 })}<output></output></week-chart>`);
  assert.equal(chart.querySelector('output').textContent, '7');
});
```

| Export | Purpose |
|---|---|
| `mount(html)` | Puts the HTML at the end of the page, starts its components and returns the element. Throws an error if the HTML does not have exactly one element at the top, or has text next to it. |
| `cleanup()` | Removes the elements of all `mount()` calls, and stops their components. |
| `json(name, data)` | Makes the script tag that `readJson(root, name)` reads. Put it in the HTML of `mount()`. |

Both `mount()` and `cleanup()` call `flush()`, so no work waits after them. After another change, call `flush()` from `swarupa` before you check the page.

**Limit:** while the browser loads the HTML of the page, components do not start or stop. Call `mount()` after that, for example from a normal `<script type="module">`.

## Node

Node has no page, so install [happy-dom](https://github.com/capricorn86/happy-dom):

```sh
pnpm add --save-dev @happy-dom/global-registrator
```

Write one setup file for all tests:

```js
// setup-tests.js
import 'swarupa-testing/node';
import { afterEach } from 'node:test';
import { cleanup } from 'swarupa-testing';

afterEach(cleanup);
```

```sh
node --import ./setup-tests.js --test
```

`swarupa-testing/node` gives Node two things:

- **The browser globals of happy-dom.** If there is a `document`, for example from the test runner, the import keeps it.
- **`reportError()`.** Swarupa gives it each error in a setup, an effect or a cleanup.

`--import` loads the setup file before the tests. The page then exists before other libraries look for it, for example `user-event`.

## Errors in components

An error in a component does not go to the caller of `mount()`. As in a browser, `reportError()` sends an `error` event to the window. If no listener prevents the event, the test run fails. If the test is not `async`, `node:test` reports the file, not the test.

To test such an error, listen for the event:

```js
window.addEventListener('error', (event) => {
  event.preventDefault();
  errors.push(event.error);
}, { once: true });
```
