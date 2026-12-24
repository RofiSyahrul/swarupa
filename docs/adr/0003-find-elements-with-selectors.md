# Find elements with selectors, and expect one match

A setup finds its elements with CSS selectors: `get()`, `query()` and `queryAll()`. The three words and their results are the same as in Testing Library: one match, one match or `null`, and all matches. The alternative was a special attribute for each element, such as `data-ref`. Most elements have a tag or a class already, so the attribute repeated the same information.

`get()` and `query()` throw an error if two or more elements match. A selector such as `button` can also match an element of a nested component, and an error is better than an incorrect element.

The selector gives the TypeScript type: `get('.bar button')` is an `HTMLButtonElement`.
