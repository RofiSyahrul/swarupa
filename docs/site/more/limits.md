---
order: 40
---

# Limits

This page has the supported browsers and TypeScript versions, the known limits of Swarupa and the features that will not come. Read it before you select Swarupa for a project.

## Supported browsers

Swarupa works in each browser version that Baseline calls [Widely Available](https://developer.mozilla.org/docs/Glossary/Baseline/Compatibility). Baseline follows Chrome, Edge, Firefox and Safari, on computers and on phones. A feature is Widely Available 30 months after the last of them got it. The versions of these browsers from the last 30 months thus work.

- **There are no polyfills.** They cost size for all users.
- **A newer browser function is only an extra.** Swarupa also works without it. An example is a row that [keeps the focus when it moves](../api/page/each.md#limits).
- **The tests run in current and in old versions.** The current ones are those of the newest [Playwright](https://playwright.dev). The old ones are Chromium 127, Firefox 127 and WebKit 17.4, from Playwright 1.45 of June 2024.
- **The old versions change with time.** Before each new minor version of Swarupa, we take the newest Playwright that is at least 30 months old.
- **Without JavaScript,** the page shows the HTML from the server, and the components do not start.

## TypeScript

The types need TypeScript 5.4 or later. The tests check them with 5.4 and with the newest version. [A later minor version](versions.md#what-can-change-without-a-major-version) of Swarupa can need a newer TypeScript, but only one that is at least 30 months old.

## Security rules of the page

A site can limit its scripts with a [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Guides/CSP). `swarupa` works with a strict one:

- **It does not run text as code,** so it does not need `unsafe-eval`.
- **The policy permits the data for [`getJson()`](../api/setup/get-json.md).** The browser does not run a script with this type.
- **The policy permits [`bindStyle()`](../api/page/bind-style.md).** It forbids the attribute `style`, also through [`bindAttr()`](../api/page/bind-attr.md).

It also works with [Trusted Types](https://developer.mozilla.org/docs/Web/API/Trusted_Types_API), the rule `require-trusted-types-for 'script'`. `swarupa` never writes HTML from a text, so it needs no policy. A test uses components, bindings, lists and `getJson()` with `trusted-types 'none'`. There are two limits:

- **`bindAttr()` cannot write an attribute that Trusted Types protects.** These are the attributes for events, such as `onclick`, the `srcdoc` of an `<iframe>` and the `src` of a `<script>`. For an event, use [`on()`](../api/setup/on.md).
- **[`mount()`](../guide/tests.md#the-helpers) of `swarupa-testing` does not work there.** It makes elements from a text. Use it only on a page for tests, without this rule.

## Known limits

Each line has a link to the page with the details.

### Start of a component

- No component starts before the browser read [all the HTML of the page](../api/setup/define.md#limits).
- A child can start [before its parent](../api/setup/define.md#limits). A [shared value](../guide/shared-values.md) works in both sequences.
- If the user stops the loading of the page, WebKit starts [no component](../api/setup/define.md#limits).
- A setup that adds two copies of its own component [blocks the page](how-it-works.md#endless-loops).

### Signals

- An effect does not follow signals that it reads [after `await` or in a timer](../api/signals/effect.md#limits).
- A cleanup must be ready [before the first `await`](../api/setup/on-cleanup.md#limits), and so must the signal of [`getAbortSignal()`](../api/setup/get-abort-signal.md#limits). The lint rule [`needs-scope`](../guide/lint-rules.md#what-needs-scope-reads) finds the calls after it.
- Two saved signals with the same key on one page [do not follow each other](../api/signals/saved-signal.md#limits).
- A long chain of computed values [has a limit](../api/signals/computed.md#limits).
- Swarupa stops an [endless loop](how-it-works.md#endless-loops) with an error, but it cannot find each one.

### Lists and forms

- In a browser without `moveBefore()`, a row that moves [loses the focus](../api/page/each.md#limits).
- In Chrome and Edge 133 to 146, a field in a row that moved has the focus, but [the browser ignores the keys](../api/page/each.md#limits).
- After a change by the user, a group has [only the values on the page](../api/page/bind-group.md#limits).
- `bindInput()` does not support [file inputs](../guide/forms.md#a-file-input), because a script can only clear their `value`. Use `on()`.
- A component that is a form field [does not get its value again](../guide/forms.md#a-component-as-a-form-field) after the Back button.

### Shared values

- [Two copies of the library](../api/shared-values/share-with-children.md#limits) on one page do not share values.
- A component in a [shadow root](https://developer.mozilla.org/docs/Web/API/ShadowRoot) does not get [the value of a parent outside it](../api/shared-values/share-with-children.md#limits).

### The project

- Before 1.0, a new minor version [can change the API](versions.md#before-10). There are [conditions for 1.0](versions.md#the-conditions-for-10).
- Some cases are slower than in other libraries. The [benchmarks](benchmarks.md) show them.

## Features that will not come

We decided against these features. Each one has its reason.

| Feature | Reason |
|---|---|
| Templates in JavaScript, a virtual DOM, or rendering into a shadow DOM | [The server writes the HTML](../../adr/0001-enhance-server-html.md). A reader can thus see the page before the script runs. |
| Components as classes | With a function, [the library owns the lifecycle](../../adr/0001-enhance-server-html.md), and you do not need `this`. |
| `batch()` | Effects [always wait](../../adr/0004-own-signals.md) for a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide), so many changes start an effect only one time. `batch()` would do nothing. |
| A cleanup as the result of an effect: `effect(() => stop)` | [`onCleanup()`](../api/setup/on-cleanup.md) does this. It also works in a setup and in a row. |
| A binding for raw HTML | The text of a user could then run as code. The server writes the HTML. |
| Functions that send requests, or that change the page without a load (routing) | The browser and your server do this, and more functions cost size. [`getAbortSignal()`](../api/setup/get-abort-signal.md) only stops a request. |
| Filters for keys, a delay for events (debounce), or `peek()` | They save one or two lines. [`untracked()`](../api/signals/untracked.md) reads a signal without following it. |
| Polyfills and support for older browsers | [They cost size for all users](../../adr/0013-browser-support.md). |
| Runtime dependencies, or a size of 5 KB or more | [The small size is a promise](../../adr/0008-size-and-dependencies.md), with all functions included. |
| A guarantee that a parent starts first | [Two scripts can load in each sequence](../../adr/0007-inject-returns-a-signal.md). The page would then work only sometimes. |
| A special attribute to find elements, such as `data-ref` | [Most elements have a tag or a class already](../../adr/0003-find-elements-with-selectors.md). |
| CommonJS | [The code runs in browsers](../../adr/0009-esm-and-rolldown.md), and they use ES modules. |
| A promise of support | The goals are good engineering and use in the projects of the maintainer. |

If you need one of these, the [comparison](comparison.md) has other libraries.
