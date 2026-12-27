# A reader knows where to put a list that a form fills

**Status:** implemented. **Issue:** #95
**ADRs:** [0012](../adr/0012-docs-in-markdown.md), [0013](../adr/0013-browser-support.md)

In some versions of WebKit, a page can crash when the Enter key submits a form. This happens if a script adds a control to the form at that moment. The guide "Lists" now says to put such a list outside the `<form>`, and why.

## Decisions

1. **The guide "Lists" has a section for this, after "Write the HTML".** The reader decides the place of the list when they write the HTML.
2. **The section also warns about the `form` attribute in the `<template>`.** A control with this attribute is a part of the form at each place on the page, so the page crashes too. Rows from the server can have it, because they are there before `submit`.
3. **The text blames "some versions of WebKit", and names Safari only to explain WebKit.** Nobody has seen the defect in a released Safari yet. The comment in `task-board.astro` now says the same.
4. **The link to the bug of WebKit goes in the issue, and not in the guide.** The bug report needs the account of a person. The guide does not have to wait for it.
5. **The library does not change.** A page with only plain JavaScript also crashes.
6. **The guide says that the form does not send the inputs of new rows.** Without this, the advice can lose data of the user.

The user skipped both gates, and did not approve these decisions.

## Design

The cause is in [`HTMLFormElement::submitImplicitly()`](https://github.com/WebKit/WebKit/blob/d687acf5db/Source/WebCore/html/HTMLFormElement.cpp). It borrows the list of controls, and clicks the submit button while it goes through this list. `submit` runs during this click. If a new control does not fit in the memory of the list, the list must move, and WebKit stops the process on purpose. The [change of 2026-11-19](https://bugs.webkit.org/show_bug.cgi?id=332319) added this borrow.

## Out of scope

- A test that shows the defect of WebKit → not planned
- A rule in `swarupa-lint` for a list in its form → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The guide "Lists" says that such a list goes outside the `<form>`, and why. | Read the section on the built site. `pages.test.ts` opens the page in three browsers. In WebKit, a list in the form crashes the page, and a list outside does not. | `pages.test.ts`: "/guide/lists is correct" in light and dark, at 390 and 1440 px. `pnpm test:browser`: 1,581 passed, 3 skipped. The page of the issue crashed in WebKit 27.2 of Playwright with 15 controls and the Enter key. It worked with a click, and with the row outside the form. With `form` on the new controls outside, it crashed again. |
| The defect is in the bug tracker of WebKit, and the guide or this issue links to it. | A person files the bug, and adds the link to the issue. | Not done yet. A search in the bug tracker on 2026-12-27 found no report of this defect. |
| A person tried the page in a released Safari, and the result is in this issue. | A person opens the page of the issue in Safari, and presses Enter. | Not done yet. |
