# Enhance the HTML of the server

Swarupa adds behavior to HTML that is on the page already. A component is a custom element, and `define(tag, setup)` registers it. The library does not render: it has no templates in JavaScript, no virtual DOM and no shadow DOM. The page is thus readable before the script runs, and each server language can write the HTML.

A setup function replaces a class that extends `HTMLElement`. The library can then own the lifecycle, and `this` is not necessary.

## Consequences

- The markup of a component is in the templates of the server. The library cannot make a component from data alone.
- If a setup throws an error, the HTML from the server stays on the page.
