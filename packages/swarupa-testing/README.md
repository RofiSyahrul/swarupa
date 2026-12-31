# swarupa-testing

Helpers to test components that use [Swarupa](https://github.com/RofiSyahrul/swarupa). They work with each test runner, in Node and in a real browser.

```sh
npm install --save-dev swarupa-testing @happy-dom/global-registrator
```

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

Node has no page. `swarupa-testing/node` gives it one, with happy-dom. In a real browser, you do not need happy-dom. To test a component that is a form field, also install `element-internals-polyfill`.

[Tests](https://swarupa.sr0f.workers.dev/guide/tests) explains the setup, the three helpers and the errors in components.
