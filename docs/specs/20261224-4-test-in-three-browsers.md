> **Superseded in part by [#18](./20261226-18-guides-and-api-pages.md):** decision 8 (one job for each browser, so #24 must require five checks), and by [#154](./20270101-154-155-156-test-support-promises.md): decision 10 (the tests also use older versions).

# The library has tests in Chromium, Firefox and WebKit

**Status:** implemented. **Issue:** #4
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0005](../adr/0005-lists-use-server-rows.md), [0013](../adr/0013-browser-support.md)

happy-dom has no layout, and its focus and forms are different from a real browser. Playwright now tests the library in three browsers, on a local computer and in CI.

## Decisions

1. **`@playwright/test` runs the tests and replaces the dev dependency `playwright`.** It has the same API, and it adds a run for each browser, waiting assertions and traces.
2. **The tests are in `packages/swarupa/e2e/`, and the root has the one `playwright.config.ts`.** Later packages and the site can use the same config.
3. **The tests load the minified file, `dist/swarupa.min.js`.** `pnpm test:browser` builds it first. The tests thus run the code that users of a CDN get.
4. **`pnpm test:browser` is a separate command, not a part of `pnpm check`.** It needs three installed browsers.
5. **The focus test looks for `moveBefore()`, not for the name of the browser.** Only Chromium and Firefox must have the function. If it is missing there, the test fails.
6. **One test removes `moveBefore()` from the page, in all browsers.** It thus continues to test the other path when WebKit gets the function.
7. **The browser tests cover only behavior that needs a real browser.** They do not repeat all happy-dom tests.
8. **One CI job, `browser`, runs the three browsers without retries.** A retry hides an unstable test. After a failure, the job keeps the traces for 7 days. #24 must thus require three checks.
9. **This issue fixes a bug of the library only if the bug breaks a criterion here.** Each other bug gets its own issue.
10. **The tests use the one version of each browser that Playwright installs.** They do not prove the support of older versions.

## Design

A test opens a page with HTML, as the server sends it. The page loads the library and puts its exports in the global `swarupa`. The test then defines the components in the page, so TypeScript checks this code:

```ts
test('a row that moves keeps the focus', async ({ page, open }) => {
  await open('<my-list><ul>…</ul></my-list>');
  await page.evaluate(() => {
    const { define, each } = swarupa;
    define('my-list', ({ get }) => each(get('ul'), …));
  });
});
```

A test also fails when the page has an error that the test does not expect.

## Out of scope

- A component that starts while the browser still loads the HTML → #36
- The rule that `main` requires the check `browser` → #24
- Browser tests of the site → #16
- Older versions of the browsers → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Tests cover the start and stop of components, moved elements, `onVisible()`, and lists. | `e2e/` has a test file for each of the four subjects. All tests pass in the three browsers. A defect in each subject of the library makes a test fail. | `pnpm test:browser`: 41 tests pass, and WebKit skips 1. 12 defects, 3 or more in each of start and stop, `onVisible()` and lists, and 1 in moves: each one made tests of its subject fail. 10 runs of each test had no failure. |
| A row that moves keeps the focus where `moveBefore()` exists. Without it, the rows still get the correct sequence. | Move a row with a focused input. With `moveBefore()`, the focus, the selection and the text stay. Without it, the rows have the new sequence. When `each()` does not call `moveBefore()`, the first test fails. | `lists.test.ts`: "a row that moves keeps the focus and the selection" passes in Chromium 161 and Firefox 162. WebKit 27.2 has no `moveBefore()`. "rows that move get the correct sequence and keep their state in a browser without moveBefore()" passes in all three. Without the call of `moveBefore()`, only the first test failed. |
| CI runs the tests in all three browsers. | The job `browser` is green on the pull request, and its log has tests of each browser. A temporary commit with a defect makes it red. | [Green](https://github.com/RofiSyahrul/swarupa/actions/runs/51629947150): 14 tests in Chromium, 14 in Firefox, and 13 in WebKit. [Red without `moveBefore()`](https://github.com/RofiSyahrul/swarupa/actions/runs/51630270539): the focus test fails in Chromium and Firefox, and the other jobs are green. |
