---
order: 20
---

# Comparison

Another library is often the better choice. This page says when, and compares Swarupa with five other libraries that add behavior to HTML from the server.

Swarupa is a good choice if all of these points are true:

- Your server writes the HTML, in any language.
- You want small components with signals, and lists that keep the rows of the server.
- A tiny size is more important for you than plugins, a large community or a promise of support.

## When to use something else

### Alpine

Use [Alpine](https://alpinejs.dev/) if you want to write the behavior in the attributes of your HTML. You then need no script file of your own. It also has [plugins](https://alpinejs.dev/plugins) for common tasks, such as an input mask, a focus trap or a list that a user can sort.

### Stimulus

Use [Stimulus](https://stimulus.hotwired.dev/) if your project has Rails or the other parts of [Hotwire](https://hotwired.dev/). It connects classes with your HTML through attributes. It is a good choice if you change the page with direct code, and do not need signals.

### Catalyst

Use [Catalyst](https://github.github.io/catalyst/) if you want components as classes, with decorators for TypeScript. It is also a good choice if a page has many components and little memory. Of the libraries in our [benchmark](benchmarks.md), it needs the least.

### Lit

Use [Lit](https://lit.dev/) if a component must make its own HTML in the browser, for example in a design system for many projects. Lit has templates in JavaScript, and its [shadow DOM](https://lit.dev/docs/components/shadow-dom/) keeps the CSS of the page out of a component.

### petite-vue

Use [petite-vue](https://github.com/vuejs/petite-vue) if you want the template syntax of Vue in HTML from the server. Its last release was in 2022, and its README warns about possible bugs.

### htmx

Use [htmx](https://htmx.org/docs/) if the server answers each action with new HTML, and the browser only puts it on the page. It solves a different problem, so it is not in the benchmarks. You can also use it [together with Swarupa](../guide/htmx-and-turbo.md), or with a different library on this page.

### A framework that renders

Use a framework such as [React](https://react.dev/), [Vue](https://vuejs.org/), [Svelte](https://svelte.dev/) or [Solid](https://www.solidjs.com/) if the browser makes the page from data. Swarupa has no templates in JavaScript, and it does not make a component from data alone.

### A signal engine

Use a library such as [alien-signals](https://github.com/stackblitz/alien-signals) or [Preact Signals](https://github.com/preactjs/signals) if you need only signals, and no components. Both are faster than the signals of Swarupa in many cases of our [benchmark](benchmarks.md#signal-engines).

### Plain JavaScript

Use no library if the page has only a few small behaviors, or if speed is more important than all other points. Plain JavaScript wins most cases of our [benchmark](benchmarks.md#html-enhancers). You must then remove listeners and keep the page correct yourself.

## Features

"No" means that the library has no function for it. You can often write the code yourself.

| Feature | Swarupa | Alpine | Stimulus | Catalyst | Lit | petite-vue |
|---|---|---|---|---|---|---|
| You write the behavior in | A function | HTML attributes | A class and HTML attributes | A class and HTML attributes | A class with templates | HTML attributes |
| Values that update the page | [Signals](../guide/signals.md) | [Reactive data](https://alpinejs.dev/directives/data) | No. A [value](https://stimulus.hotwired.dev/reference/values) can call your function. | No. An [attribute](https://github.github.io/catalyst/guide/attrs/) keeps the state. | [Reactive properties](https://lit.dev/docs/components/properties/) | [Reactive data](https://github.com/vuejs/petite-vue#readme) |
| Lists | [`each()`](../guide/lists.md) | [`x-for`](https://alpinejs.dev/directives/for) | No | No | [`repeat`](https://lit.dev/docs/templates/lists/) | `v-for` |
| A list keeps the rows of the server | Yes | No, it makes new rows | You write the code | You write the code | With an [experimental package](https://lit.dev/docs/ssr/overview/) | No, it makes new rows |
| Connects an input in both directions | [`bindInput()`](../guide/forms.md) | [`x-model`](https://alpinejs.dev/directives/model) | No | No | No | `v-model` |
| Shares values with nested components | [Shared values](../guide/shared-values.md) | [Nested data](https://alpinejs.dev/directives/data) | [Outlets](https://stimulus.hotwired.dev/reference/outlets) | [Providers](https://github.github.io/catalyst/guide-v2/providable) | [An extra package](https://lit.dev/docs/data/context/) | [Nested data](https://github.com/vuejs/petite-vue#global-state-management) |
| Shadow DOM | No | No | No | [Possible](https://github.github.io/catalyst/guide/rendering/) | Yes, but you can turn it off | No |

Alpine and petite-vue run the text of the attributes as code. If the [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Guides/CSP) of your site does not permit `unsafe-eval`, Alpine needs [a different build](https://alpinejs.dev/advanced/csp), and petite-vue [does not work](https://github.com/vuejs/petite-vue#security-and-csp). Swarupa does not run text as code.

We checked these facts in December 2026. If something is not correct, please open an issue in [the repo](https://github.com/RofiSyahrul/swarupa/issues).

## Speed and size

The [benchmarks](benchmarks.md) have the speed, the memory and the size of the code for all six libraries. They show each case that Swarupa loses.
