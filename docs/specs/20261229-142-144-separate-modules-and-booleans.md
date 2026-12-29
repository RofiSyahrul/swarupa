# A page loads only its own functions, and a boolean works in an ARIA attribute

**Status:** implemented. **Issues:** #142, #144
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0009](../adr/0009-esm-and-rolldown.md), [0016](../adr/0016-stable-api.md), [0017](../adr/0017-separate-modules.md)

The package had one file, so a small page also loaded the functions of the other pages. `bindAttr()` wrote a boolean incorrectly in attributes that need the text `"true"` or `"false"`. The two issues are independent. The user decided to do them in one pull request, and skipped gate 2. The user approved decisions 1 to 11 at gate 1.

## Decisions

### The form of the package (#142)

1. **`swarupa` has one module for each source file.** Pages without signals get up to 2.6 KB smaller, and a site can put the modules together again.
2. **`exports` still has only the main entry.** The internal modules can thus change at any time.
3. **The types stay in one `index.d.ts`, and the CDN file stays one file.** Neither has a use for separate files.
4. **`swarupa-testing` and `swarupa-lint` do not change.** They do not run on the pages of a site.
5. **"Getting started" shows the setting that puts the modules in one file.** It is for a site where most pages use the same functions.

### Booleans in `bindAttr()` (#144)

6. **The rule is for each name that starts with `aria-`, also for a text such as `aria-label`.** A list of exceptions costs size, and is hard to remember. `null` removes the attribute.
7. **The rule is also for `draggable`, `spellcheck` and `contenteditable`.** They have the same problem, and a later change breaks the API. The user added them at gate 1.
8. **A different attribute with these texts still needs `String(…)`.** The page of `bindAttr()` says so.
9. **Only a boolean changes.** A text, a number and `null` give the same result as before, so `String(…)` still works.
10. **The project of the package test also has no `String(…)`.** The test thus also proves the rule with the packed files.
11. **Both changesets are `minor`.** The change of `bindAttr()` breaks the API, and a minor version can do this before 1.0.

The user did not approve these decisions:

12. **The rule ignores the case of the name.** HTML does the same, and the property has the name `contentEditable`.
13. **The pages say that the rule and the separate modules need `swarupa` 0.2.** A merge deploys the site before npm has the release ([#161](https://github.com/RofiSyahrul/swarupa/issues/161)). With 0.1, a boolean still gives the wrong attribute.

## Out of scope

- One file for a site that wants it, as a second entry of the package → not planned
- Attributes that not all browsers have, such as `writingsuggestions` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #142: The two forms are compared on at least one more site or example. | Chromium loads each page of the documentation site with four forms of the package. Vite also builds the examples and a small site. | [ADR 0017](../adr/0017-separate-modules.md) has the numbers of the 46 pages, the 32 examples and the small site. |
| #142: An ADR has the decision and the numbers. | The ADR exists, and the user approved it. | The user approved ADR 0017 before its commit. |
| #142: `import { … } from 'swarupa'` works as before, the types work, and the tests of the package pass. | `pnpm test:package`, with "a page does not get the functions that only another page uses" and "a project can import only the main entry of swarupa". `index.d.ts` differs only in the comment of `bindAttr()`. | All 34 tests pass. With the old build, the first new test failed: "nextReader is in the page that does not use it". A comparison of the two files shows only the new comment. |
| #142: The minified file for a CDN stays one file. | `package.test.ts`: "works in a plain HTML page with the minified file" | The test passes. `dist/` has 18 modules, `index.d.ts` and `swarupa.min.js`. `pnpm size`: 4,285 bytes. `main` had 4,228 bytes. After the merge of #162, there are 19 modules and 4,449 bytes. |
| #142: "Limits" says that pages share one file, if the form does not change. | Not necessary, because the form changes. | Not necessary |
| #144: `true` gives `"true"` and `false` gives `"false"` in each `aria-` name, `draggable`, `spellcheck` and `contenteditable`. | `bindings.test.ts`: "bindAttr writes a boolean as a text in …, and only null removes it" | The 5 tests pass, and failed before the change. In Chromium, Firefox and WebKit, the CDN file gave the correct attributes, and `draggable`, `spellcheck` and `isContentEditable` followed them. |
| #144: `null` still removes each attribute, and a text does not change. | The same tests, and "bindAttr sets, empties and removes an attribute" | The tests pass. |
| #144: Other attributes behave as before. | `bindings.test.ts`: "bindAttr sets, empties and removes an attribute" did not change. | The test passes. In the three browsers, `hidden` was empty for `true`, and not there for `false`. |
| #144: The page of `bindAttr()` has the new rule, and not the warning. | The built page at phone and desktop width. | At 390 and 1440 px, in light and dark: no error, no horizontal scrolling and no accessibility violation. In the example, a click changes `aria-expanded` from `false` to `true` and back. |
| #144: The site and the examples do not need `String(…)` for this. | A search for `String(` in a `bindAttr()` call finds nothing. The browser tests of the site and the examples pass. | The search finds nothing. `pnpm test:browser`: 2133 passed, 3 skipped. |
