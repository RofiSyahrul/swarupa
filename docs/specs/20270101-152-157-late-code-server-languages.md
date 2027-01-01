# Load a component late, and use Swarupa with PHP, Rails or Django

**Status:** implemented. **Issues:** #152, #157
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0012](../adr/0012-docs-in-markdown.md), [0015](../adr/0015-wait-for-the-html.md)
**Supersedes:** [#17](./20261226-17-running-examples.md) decision 1

The documentation did not say how to load the code of a component later. It also had no example for a server in PHP, Rails or Django. A new guide and a new start page close these gaps. The library does not change.

The user approved all decisions, and skipped the approval of the spec. The user also asked for one pull request for the two issues.

## Decisions

### Load a component late (#152)

1. **A parent component loads the code of its child with `import()`.** `query()` says if the child is on the page, and `onVisible()` says when it comes into view. This uses only the public API, and also works for a parent that comes on the page later.
2. **The guide does not show a script that runs one time, or a `MutationObserver`.** The first one misses HTML that comes later. The second one is more code for each user.
3. **An example can have more scripts, if one of its scripts imports them. Each one gets its own tab.** The reader thus sees each file that runs. The script with the name of the example stays the first tab.
4. **The browser test changes the HTML of the page, or keeps the element out of view.** It then checks that the browser does not request the file of the child.

### PHP, Rails and Django (#157)

5. **One page has the three languages: `/start/server-languages`, directly after "Getting started".** The component is on it one time, as a running example. Each language has only its server code.
6. **The component is a new example, `product-list`: a list with a filter.** A row that comes back after the filter is a copy of the template. The example thus needs the rows, the template and the JSON.
7. **In each language, one function or partial writes the rows and the template.**
8. **The JSON is safe with the functions of each language.** PHP uses `JSON_HEX_TAG`, and Rails uses `json_escape()`. Django uses a small template tag, because its `json_script` cannot write the attribute `data-json`.
9. **We run each section one time with the real language or framework, and not in CI.** CI with three more languages costs more than it gives for stable functions. The page names the versions.
10. **The test reads the code from the Markdown.** The code of the page is thus the code that ran.

## Out of scope

- Turbo and htmx → #151
- A `json_script` of Django that `getJson()` can read without a new tag → not planned
- A job in CI for PHP, Ruby and Python → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The guide has an example that loads a component when its element is on the page. | Browser test of the example on the page of the guide. | `hat-page.test.ts`: "the sizes work when they are on the page", in the three browsers. |
| It has an example that loads a component when its element comes into view. | Browser test of the example on the page of the guide. | `recipe-page.test.ts`, in the three browsers. |
| A test shows that the browser does not request the code before that. | The same two tests look at the requests, without the element and out of view. | The two tests look at the requests, in the three browsers. With a usual `import` in the examples, both failed. |
| The library does not change. | `git diff origin/main -- packages/` is empty. | It is empty. |
| The documentation has an example for PHP, for Rails and for Django. | Browser tests of the page. | `product-list.test.ts` and `pages.test.ts`, in the three browsers. Screenshots at 390 and 1,440 pixels, in light and dark, are correct. |
| Each example shows a component, a list with `data-key` and its `<template>`, and safe JSON for `getJson()`. | The run of each section: the HTML has the parts, and a name with `</script>` stays a text. | The HTML of each section has the parts. A name with `</script>`, `<!--` and an `<img>` stayed a text, with and without JavaScript. |
| Somebody ran each example with the real language or framework. | Run the code of the page in the official Docker images. Open each page in Chromium, filter the list, and clear the filter. | PHP 8.6.1, Rails 8.1.4.1 and Django 6.1.4, with the code from the Markdown, in Chromium. Each filter worked, the rows came back, and the start did not change the HTML. |
