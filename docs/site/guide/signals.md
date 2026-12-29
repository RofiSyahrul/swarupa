---
order: 40
---

# Signals

A signal is a value that remembers which code read it. When the value changes, only this code runs again.

[Click counter](../../../examples/click-counter/)

- `signal(…)` makes the value, here from the number that the server sent. Read and write it with `.value`.
- [`bindText()`](../api/page/bind-text.md) reads `count.value`, so it follows the signal.
- The handler only changes the value. It does not write to the page.

## Calculate a value

[`computed()`](../api/signals/computed.md) makes a value that comes from other signals:

[Order total](../../../examples/order-total/)

A plain function is sufficient for a short calculation: `() => count.value * 2`. Use `computed()` if the calculation is slow, or if two or more places read it.

## Do work after a change

[`effect()`](../api/signals/effect.md) runs a function now, and again after each change of a signal that it read. Use it for work outside the page: a timer, [`localStorage`](https://developer.mozilla.org/docs/Web/API/Window/localStorage) or a request.

[Draft field](../../../examples/draft-field/)

Change the text. Then load the page again. The signal starts from the draft of the last visit, or from the text of the server if there is no draft. The effect runs after each change, and saves a text that is not the one of the server. [`defaultValue`](https://developer.mozilla.org/docs/Web/API/HTMLTextAreaElement/defaultValue) has the text of the server.

A browser can block `localStorage`, and each use of it then throws an error. The two functions at the top catch this error, so the input always works.

| Need | Use |
|---|---|
| A part of the page follows a signal. | A [binding](bindings.md) |
| A value comes from other signals. | `computed()` |
| A value comes from the browser, and an event says when it changes. | [`readOnEvent()`](../api/setup/read-on-event.md) |
| A value comes from an attribute, or says if an element is in view. | [`readAttr()`](../api/setup/read-attr.md), [`readVisible()`](../api/setup/read-visible.md) |
| Your code writes the value. | `signal()` |
| All other work | `effect()` |

## Change an array or an object

A signal compares the old value with the new one. It does not see a change inside the value.

```ts
import { signal } from 'swarupa';

const names = signal(['Ada']);
names.value.push('Alan'); // Wrong: nothing runs.
names.value = [...names.value, 'Alan']; // Correct
```

## Read a signal without following it

An effect or a binding follows each signal that it reads. [`untracked()`](../api/signals/untracked.md) reads a signal without this:

[Change log](../../../examples/change-log/)

## When the page changes

A change of a signal does not change the page immediately. The bindings and effects run together in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide): after your code, and before the browser paints. Three changes in one handler thus cause one update, and you need no function to group them.

Sometimes the next line needs the new page, for example to measure an element. Call [`flush()`](../api/signals/flush.md) first:

[Growing panel](../../../examples/grow-panel/)

## Share a signal

A signal in a setup belongs to one element. A signal at the top of a file belongs to all components that import it:

```ts
import { signal } from 'swarupa';

export const basketCount = signal(0);
```

For a value that depends on the place in the page, use a [shared value](shared-values.md).
