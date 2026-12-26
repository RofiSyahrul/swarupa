---
order: 10
---

# Getting started

Swarupa adds behavior to HTML that your server renders. You need the HTML of a component and a small script.

## Install the package

```sh
npm install swarupa
```

## Write the HTML

The server sends the complete HTML. A reader can use the page before the script runs.

```html
<save-button>
  <button type="button">Save</button>
</save-button>
```

## Add the behavior

Give the name of the element and a setup function to [`define()`](../api/setup/define.md).

```ts
import { define, on } from 'swarupa';

define('save-button', ({ host, get }) => {
  on(get('button'), 'click', () => {
    host.classList.add('saved');
  });
});
```

The browser runs the setup when the element comes on the page. Swarupa removes the listener when the element leaves the page.

## See the result

The CSS shows a mark on the button that has the class.

[Save button](../../../examples/save-button/)
