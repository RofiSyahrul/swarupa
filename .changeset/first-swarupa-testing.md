---
"swarupa-testing": minor
---

The first release. Helpers to test components that use Swarupa, with each test runner, in Node and in a real browser.

- `mount()` puts HTML on the page and starts its components. `cleanup()` removes the HTML of all `mount()` calls.
- `json()` makes the script tag that `getJson()` reads.
- `swarupa-testing/node` gives Node a page, with happy-dom. Install `@happy-dom/global-registrator` too.
