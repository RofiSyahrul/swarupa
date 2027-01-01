> **Superseded in part by [#26](./20261230-26-149-groups-and-row-animation.md):** decision 16 (`size-form` uses `bindGroup()`). **Also by [#167](./20270101-167-keep-top-link-hidden.md):** decisions 14 and 15 ("Back to top" uses `readOnEvent()`, without a delay).

# A component can follow the view and an event of the browser

**Status:** implemented. **Issues:** #141, #145, #146
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md), [0016](../adr/0016-stable-api.md)

An author could not say how far an element must be in view for `onVisible()`. To follow the view or a value such as the scroll position, each component needed its own signal, listener or observer. `onVisible()` now has a margin, and `readVisible()` and `readOnEvent()` make these signals. The user approved all decisions.

## Decisions

### The view

1. **The option is `{ margin }`, with the text of the `rootMargin` of the browser.** It has separate sides, `px`, `%`, and positive values that run early. A number could not describe "the middle of the window". The name is not `rootMargin`, because there is no `root` option.
2. **`readVisible(element, options?)` gives a read-only signal, `true` while the element is in view.** It has the same option as `onVisible()`.
3. **Its value is `false` before the first answer of the browser, and always `true` without `IntersectionObserver`.** `onVisible()` also runs immediately without it. `undefined` before the answer is more exact, but each component must then handle a third value.
4. **All calls with the same margin share one observer.** The browser then reports all their elements in one callback. The landing page needs this for the parts that appear together.
5. **An invalid margin throws the error of the browser.** In a setup, `define()` reports it, and the other components continue. A default margin would hide the mistake of the author.
6. **The documentation has two limits of the margin.** With a negative margin at the bottom, the last pixels of the page never come into view. The margin counts from the window, and not from a box that scrolls.

### The events

7. **`readOnEvent(target, type, fn, options?)` gives a read-only signal with the result of `fn`.** It calls `fn` at the start and on each event. `read…` already means a read-only signal, and `OnEvent` says when it reads.
8. **`fn` gets the event, or `undefined` at the start.** Without it, the name of the event has no use for TypeScript.
9. **`on()`, `delegate()` and `readOnEvent()` accept one event name or a list.** Some values need two events, such as `online` and `offline`. The event has the union of the types.
10. **`delegate()` gets `options` as its last parameter, without `once` in the type.** With `capture`, it gets events that do not bubble. `once` would remove the listener after an event without a match.
11. **There is no `readOnDelegateEvent()`.** The site has no use for it. A signal with `delegate()` does the same.
12. **Both new signals stop with their scope and keep their last value, as `readAttr()` does.** A write throws a `TypeError`. There is no function that stops them.

### The site

13. **`site-menu`, `site-header`, `section-menu` and `page-menu` use `readOnEvent()`.** `page-menu` follows `scroll`, `resize` and `popstate` of the window. The Astro router sends `popstate` for each click on a section link, also when nothing scrolls.
14. **"On this page" ends with the link "Back to top", which uses `readVisible()`.** It is visible while the title is behind the header or above the window. On a phone, it is in the panel of the bar. A floating button would cover the text. Without JavaScript, it is always visible.
15. **The link appears after a short delay in CSS.** Decision 3 would show it for a moment when the page loads.
16. **`page-header`, `size-form` and `color-page` use `readOnEvent()`.** `color-page` shows a value that comes from the event. `photo-form` keeps `signal()`, because a button also writes its value. The API page of `readOnEvent()` has `page-header`. The page of `on()` keeps "Listen outside the component" with a short code sample.
17. **The landing page lists the new functions in two entries.** They are `onVisible()` with `readVisible()`, and `readOnEvent()` with `readAttr()`.
18. **Each new function and option has the note "Needs `swarupa` 0.2 or later." on its page.** `main` deploys the site before npm has the release. The note also helps a reader who stays on 0.1. This change does not touch the deployment.
19. **Each new option has a running example.**
    - `reading-page` has its own page, because the margin counts from the window. It uses `onVisible()` and `readVisible()` with a margin, and `readOnEvent()` with `scroll` and `resize`.
    - `question-list` uses `delegate()` with `capture`, because the event `toggle` does not bubble.
    - `connection-label` uses `readOnEvent()` with `online` and `offline`. One of these events alone is not sufficient.

## Design

```ts
onVisible(bar, () => bar.classList.add('in'), { margin: '0px 0px -40px 0px' });
const isInView = readVisible(video);
const isWide = readOnEvent(wide, 'change', () => wide.matches);
const isOnline = readOnEvent(window, ['online', 'offline'], () => navigator.onLine);
delegate(host, 'toggle', 'details', markAsRead, { capture: true });
```

- An observer does not report an element again when a second call observes it. Each call thus stops and starts the observation of its element, and the browser then answers all calls.
- The new API pages are `setup/read-visible.md` and `setup/read-on-event.md`. `last-line` is the new example of `readVisible()`: a text says if the last line of a box is in view.
- `reading-page` is an article with a bar at the top. The bar shows the progress. It marks each section that reached the middle of the window, and the section that is there now. The pages of `onVisible()`, `readVisible()` and `readOnEvent()` show it.
- `question-list` marks each `<details>` that the reader opened. The page of `delegate()` shows it.
- `connection-label` says if the browser is online. The page of `readOnEvent()` shows it, and says that `navigator.onLine` can be `true` without the internet.
- "Events" gets the section "Follow a value with an event", with `page-header`. Its table names `readOnEvent()`, and `capture` for an event that does not bubble.
- "Elements" gets the margin, and the section "Follow if an element is in view", with `last-line`.
- The table of "Signals" says when to use `readOnEvent()`, `readAttr()`, `readVisible()` or `signal()`. "Forms" and "Tests" name the new functions.
- "How it works" and a changeset (`minor`) change too.
- `fn` of `readOnEvent()` runs with `untracked()` at the start. An effect that calls `readOnEvent()` thus does not follow the signals of `fn`.
- "Back to top" calculates its margin again after a change of the width, because the height of the header and its bar changes.
- The library has 4,388 bytes. Before, it had 4,228.

## Out of scope

- `readOnDelegateEvent()` → not planned
- A margin that counts from a box that scrolls → not planned
- Events of two or more targets in one signal → not planned
- A deployment of the site with its own version tag, after the release on npm → #161
- The margin for the reveal effects of the landing page → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #141: With the option, the function runs one time, and only at the given distance. | Browser test: at 39 pixels nothing runs, and at 41 pixels it runs. A return to the element does not run it again. | "with a margin, onVisible waits for this distance, and runs one time" in `e2e/visible.test.ts`, in the three browsers. |
| #141: Without the option, one visible pixel is sufficient. | The tests of `visible.test.ts` and `e2e/visible.test.ts` from before this change | The three tests of `e2e/visible.test.ts` from before pass without a change. The two unit tests now read the defaults that the library writes. |
| #141: Two calls for one element each run at their own distance. | Browser test with two margins | The same browser test, and "two calls for one element each run at their own margin" in `visible.test.ts`. |
| #141: The returned function and the cleanup cancel the call. | Unit tests with a margin, also when another call stays | "a call with a margin stops with its function and with its scope" in `visible.test.ts`. |
| #141: An element that is taller than the window comes into view. | Browser test with a margin | "with a margin, an element that is taller than the window comes into view" in `e2e/visible.test.ts`, in the three browsers. |
| #141: The page describes the option. | Review of `on-visible.md`: the option, its two limits and the error | "Set the distance" in `on-visible.md` has the option, the end of the page, the box that scrolls, and the error. |
| Decision 5: An invalid margin does not stop other components. | Browser test: the error goes to `reportError()`, and the second component starts | "an invalid margin stops only its own component" in `e2e/visible.test.ts`, in the three browsers. |
| #145: The signal is correct at the start and after each event. | Unit tests of `read-on-event.test.ts`, with one event and with a list | The first three tests of `read-on-event.test.ts` pass. |
| #145: It works with a media query, the `window`, the `document` and an element, and TypeScript knows the event. | Browser test with the four targets. `types.test.ts`: the event of each target, and the union of a list | `e2e/read-on-event.test.ts` passes in the three browsers. The type test of `readOnEvent` passes. |
| #145: The listener goes away with the scope. | Unit test: after the cleanup, each event of the list changes nothing | "the signal follows each event of a list until its scope goes away" in `read-on-event.test.ts`. |
| #145: The function has a page, an example and a type test. | `read-on-event.md`, `page-header` with its browser test, `types.test.ts` | All three exist. `page-header.test.ts` passes in the three browsers. |
| #145: A component of the site uses it. | The four components of decision 13. `menus.test.ts` and `shell.test.ts` pass in the three browsers. | `menus.test.ts` and `shell.test.ts` pass. The new test "a link to a section at the end of the page marks it, also without a scroll" failed without `popstate`. |
| #145: It accepts a list of names, and the options. | Unit test with `capture` and an event that does not bubble | "with capture, the signal follows an event that does not bubble", and the test of the list. |
| #145: `on()` accepts a list, and its function removes all the listeners. | Unit tests in `events.test.ts` | "on listens to a list of events, and its function removes all the listeners". |
| #145: `delegate()` accepts a list and options, without `once`. | Unit test with `toggle` and `capture`. `types.test.ts`: `once` is a type error | "with capture, delegate gets an event that does not bubble", with `toggle`. `once` is a type error in a literal and in a variable. |
| #145: The pages of `on()` and `delegate()` describe this. | Review of both pages, and `types.test.ts` | Both pages have the list. `delegate.md` has `capture`, and why there is no `once`. |
| #146: The signal changes each time the element enters or leaves the view. | Browser test: enter, leave and enter again. A second signal for the same element also gets its value. | "readVisible follows an element that enters and leaves the view" and "a second signal gets its value …" in `e2e/visible.test.ts`, in the three browsers. |
| #146: It has the option of `onVisible()`. | Browser test with a margin | The same browser test uses both margins. |
| #146: The value before the first answer and without `IntersectionObserver` is documented. | Unit tests of both values, and review of `read-visible.md` | Two unit tests, and "Details" and "Limits" in `read-visible.md`. |
| #146: The observer stops with the scope. | Unit test: the fake observer has no element after the cleanup | "readVisible stops with its scope, and keeps its last value" in `visible.test.ts`. |
| #146: The function has a page, an example, a type test and a test in the three browsers. | `read-visible.md`, `last-line` with its browser test, `types.test.ts`, `e2e/visible.test.ts` | All four exist and pass. |
| #146: It has real use outside `examples/`. | Browser tests of "Back to top": it appears, works with the mouse and the keyboard, goes away, and does not flash at the start. Also on a phone and without JavaScript | The tests "the link to the top" in `menus.test.ts`, and one without JavaScript, pass in the three browsers. The test of the flash failed without the delay. |
| Decision 17: The landing page has the new functions. | Browser test: each name in the list opens its page | "each function in the list opens its own page" in `landing.test.ts`. |
| Decision 18: The pages have the note. | Review of the pages of `onVisible()`, `readVisible()`, `readOnEvent()`, `on()` and `delegate()` | The five pages have it. On the pages of `on()` and `delegate()`, it is next to the new part. |
| Decisions 16 and 19: The examples and the guides show the new functions. | The browser tests of the seven examples in the three browsers, and a review of the five guides | The seven tests pass in the three browsers. `connection-label` had a real cut of the network in each one. |
| All: The full browser code has less than 5,120 bytes. | `pnpm size` | `pnpm size`: 4,388 bytes. |
| All: A bundle without the new functions does not have their code. | `pnpm test:package` | `pnpm test:package`: 32 tests pass. The bundle with only `on()` has no `IntersectionObserver` and no `readOnEvent`. |

The full `pnpm test:browser` had 2,259 passed and 9 failed: three tests of `own-pages.test.ts` in each browser, which expected only one example with its own page. After the correction, these tests and all tests of the menus, the landing page and the examples passed. CI runs all tests again.
