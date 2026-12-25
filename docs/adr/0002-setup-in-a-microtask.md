> **Refined by [ADR 0015](0015-wait-for-the-html.md):** components wait until the browser read the HTML of the page.

# Run setups in one microtask, in document order

The browser calls `connectedCallback` before the script defined all components, and calls it again when an element moves. Swarupa thus puts each component in one shared queue. A microtask starts the components in document order, before the next paint. It looks at the position of an element at that time, so an element that only moved keeps its state.

## Consequences

- A parent starts before its children only in the same batch. Two script files can define a parent and its child at different times. Do not make a feature that requires the parent to be ready first (see [ADR 0007](0007-inject-returns-a-signal.md)).
- A test must call `flush()` to see the result immediately.
