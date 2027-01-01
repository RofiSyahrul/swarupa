---
order: 85
---

# Load a component late

A script for all pages can load the code of a component that is not on the page, or that the user never sees. A parent component can load this code later, with [`import()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/import).

Nothing changes for the late component. The server sends its HTML with the page, so the user can read it before the code comes. When the code runs, [`define()`](../api/setup/define.md) starts each element with this name that is on the page.

## When the element is on the page

The server sends the sizes only for some hats. `query()` returns `null` if they are not there, and the browser then does not request `size-guide.ts`.

[Hat page](../../../examples/hat-page/)

- **Do not import the same file in a different place,** such as `import './size-guide.ts'`. A bundler can then put its code in the first script.
- **Write the path as a text in `import()`.** A bundler cannot follow a path that the code calculates.
- **If the parent adds the element later,** for example with HTML from [`fetch()`](https://developer.mozilla.org/docs/Web/API/Window/fetch), call `import()` at that place. The setup of the parent ran already.

## When the element comes into view

[`onVisible()`](../api/setup/on-visible.md) runs a function one time, when the user scrolls to the element.

[Recipe page](../../../examples/recipe-page/)

To load the code before the user sees the element, use [`margin`](../api/setup/on-visible.md#set-the-distance). If the element scrolls with the window, this load starts 300 pixels before:

```ts
onVisible(get('rice-amount'), () => import('./rice-amount.ts'), { margin: '300px' });
```

`margin` has no effect in a box that scrolls, such as the one in the example.

An element with `hidden` is never in view, so its code does not load.

## Many components

Put one component around the content of each page, such as `<page-content>`. A map has the code for each name:

```ts
import { define } from 'swarupa';

const scripts = {
  'rice-amount': () => import('./rice-amount.ts'),
  'size-guide': () => import('./size-guide.ts'),
};

define('page-content', ({ queryAll }) => {
  for (const [name, load] of Object.entries(scripts)) {
    if (queryAll(name).length > 0) load();
  }
});
```

`queryAll()` also accepts a page with two elements of the same name. `query()` gives an error there.

## Before the code is ready

- **A click does nothing.** Send a button with `hidden`, and show it at the end of the setup, as the two examples do.
- **The user can change an input.** [Start from its value](../api/page/bind-input.md#example), and not from a fixed one.
- **A property from [`exposeProp()`](../api/setup/expose-prop.md) is `undefined`.** If the parent needs it, for example when it sends a form, load the code with the page.
- **Load the CSS with the page.** If it comes with the code, the content can move.
- **The code can fail to load,** for example without a network. The HTML stays on the page, and the browser shows the error in the console. To tell the user, add a [`catch()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Promise/catch) to `import()`.

## When to use it

Each late file is one more request, and the component starts later. Use this for a component with much code, or with a large library. For a small component, a normal import is better.

With [Astro](../start/getting-started.md#with-astro), you need only the second example. A page of Astro loads the script of a component only if it shows this component.
