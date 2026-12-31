# A component can be a form field

**Status:** planned. **Issue:** #159
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0008](../adr/0008-size-and-dependencies.md), [0010](../adr/0010-separate-testing-package.md), [0016](../adr/0016-stable-api.md)

Some components have a value, but no input inside. The form does not send this value and does not check it. With one option of `define()`, the browser now does both, as for its own inputs.

The user approved all decisions.

## Decisions

### The library

1. **The option is `{ formAssociated: true }`, the third argument of `define()`.** It is the name of the platform, so MDN explains it. TypeScript accepts only `true`.
2. **The setup context then also has `internals`, the `ElementInternals` of the host.** Each run of the setup gets the same object, because the browser gives it only one time. There is no new exported type.
3. **Only a form field needs more memory.** Another design has 8 bytes less code, but each component then keeps one more function. This would undo a part of #51.
4. **The library can use almost all of its 5,120 bytes.** The prototype has 5,118. The next feature must save bytes first. Shorter texts of errors are one way, because ADR 0016 does not promise them.
5. **A reset and `disabled` need no code in the library, and the guide explains them.** For a reset, the component listens to `reset` on the document. For `disabled`, the author uses a `<fieldset>`.
6. **The setup of a form field also has unit tests in happy-dom.** They run with each `pnpm check`, and the browser tests do not. happy-dom has no `attachInternals()`, so `swarupa` gets the dev dependency `element-internals-polyfill`. Its tests cannot use `swarupa-testing` (ADR 0010). Only the new test file loads the package, so the other tests still run without this function.

### Tests of a user

7. **`swarupa-testing/node` loads `element-internals-polyfill` if the project has it.** The package is an optional peer dependency, as happy-dom is. If the browser globals have the function already, or if the package is missing, nothing changes.
8. **The guide names what still needs a real browser:** the message of the browser, a `<fieldset disabled>`, and the value after the component leaves the page and returns.

### Documentation

9. **The example is new: `tag-field`.** The user types tags, adds and removes them, and at least one is necessary. A star rating is better as radio buttons, so `star-rating` stays as it is.

### The site

10. **Each page of the documentation gets a form at its end: "Report a problem on this page".** Its component `quote-field` is real use of the option. A native input could also hold the quote. But the reader selects the quote on the page and does not type it. The form is also useful without this rule.
11. **The form opens a new issue on GitHub, in a new tab.** The site stores nothing. The Content-Security-Policy thus permits `form-action https://github.com`. A script could open the link instead, but the form would then need JavaScript.
12. **GitHub gets a new issue form, "Documentation":** page, quote and problem, with the label `needs-triage`. The form "Bug" requires steps and versions, which do not fit a mistake in a text.

## Design

```ts
define(
  'tag-field',
  ({ get, internals }) => {
    effect(() => {
      internals.setFormValue(tags.value.join(','));
      internals.setValidity(…, 'Add a tag', get('input'));
    });
    on(document, 'reset', (event) => {
      if (event.target === internals.form && !event.defaultPrevented) tags.value = first;
    });
  },
  { formAssociated: true },
);
```

- **The guide "Forms"** says first that a real input inside is the better choice in most cases, because that form also works without JavaScript. It names three limits of the browsers. The value is empty after the Back button. `disabled` on the component does not disable the buttons inside. In Firefox, the message stays open after a click on a button inside, and can cover the page below it. It closes when the marked element gets the event `input` or loses the focus.
- **`quote-field`** has the button "Add the selected text", the quote and the button "Remove". It takes only a text from the article. If the quote has more than 1,000 characters, `setValidity()` refuses it, because the address has a limited length. After "Remove", the focus goes to the first button, so the message in Firefox closes.
- **Without JavaScript,** the form sends the page and the problem, and `quote-field` is hidden.
- `GLOSSARY.md` gets the word "Form field": a component whose value the form sends.

## Out of scope

- Functions for a reset, for `disabled`, or for the value after the Back button → not planned
- An answer to the reader on the site, or a report without an account on GitHub → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The form sends the value of the component with its `name`. | New `e2e/form-field.test.ts` of the library, in three browsers: a click on Send, then the address has the value. | |
| The form does not send while the component is not valid, and the browser shows the message. | The same file: the form refuses, and the marked element gets the focus. By hand: a screenshot of the message in a browser with a window. | |
| A form reset, and a `<fieldset disabled>` around the component, are supported or documented. | The same file: the listener of the guide after a reset, and also after a prevented one. A disabled fieldset sends nothing and checks nothing. The guide explains both. | |
| The component also works after it leaves the page and returns. | The browser test: the form still sends the value. The unit test of decision 6: the setup runs two times with the same `internals`. | |
| TypeScript gives `internals` only to a component with the option. | `types.test.ts`: `internals` without the option, and `formAssociated: false`, are type errors. | |
| A component without the option behaves as before. | `define.test.ts`: the context has no `internals`, and the author can still call `attachInternals()`. All earlier tests pass. | |
| Tests run in the three browsers. The guide "Forms" explains the option, with an example. | `tag-field.test.ts` in three browsers: add, remove, refuse, send and reset. | |
| The guide says that a real input inside is the better choice in most cases. | Read the guide on the built site. It is the first text of the section. | |
| The option has real use outside `examples/`. | A browser test of `quote-field` in three browsers: add, remove, a long quote, and the address that opens. The test does not open GitHub. It also runs without JavaScript. | |
| Decision 6: unit tests of the setup. | New `define-form-field.test.ts`: the class has `formAssociated`, the setup gets `internals` of its own host, two components do not share it, `FormData` has the value, and an incorrect value makes the form incorrect. An error in the setup goes to `reportError()`, as without the option. | |
| Decision 7: tests in happy-dom. | `node.test.ts`: with the package, a form field starts, sends, refuses and resets. Without it, the import works as before. `pnpm test:package` passes. | |
| Decision 11: the policy permits only the site and GitHub. | `headers.test.ts`, and a form that opens in three browsers. | |
| Decision 12: GitHub fills in the three fields. | By hand after the merge, because GitHub reads the form from `main`. Before it: each field name of the form on the site is an `id` in the file. | |
| The full browser code has less than 5,120 bytes. | `pnpm size`. | |
