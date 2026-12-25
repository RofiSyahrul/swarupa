# Wait for the HTML of the page

An async script can define a component while the browser still loads the HTML. The setup then runs before the component has its content, and `get()` throws an error. The result depends on the network.

Components thus wait in the queue while `document.readyState` is `loading`. They start together, in document order, when the browser read all the HTML. A normal `<script type="module">` runs after that time, so nothing changes for it. This refines [ADR 0002](0002-setup-in-a-microtask.md): the microtask comes after the HTML.

There were two alternatives. We could start each component after its own end tag. This starts the top of a slow page earlier, but the browser has no event for an end tag. It needs a `MutationObserver` and more code, and a parent starts after its children. We could also document that an async script does not work. The error then stays, and it is hard to find, because it does not occur each time.

## Consequences

- On a slow page, no component starts before the last part of the HTML comes. This is also true for a component that a script adds.
- `flush()` does not start components while the HTML loads.
- After `document.open()`, components wait until `document.close()`.
- If the user stops the loading, WebKit keeps the state `loading`. The components then do not start.
