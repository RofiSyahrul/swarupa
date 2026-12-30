---
order: 10
---

# `signal()`

Makes a value that remembers which code read it.

```ts
signal(initial)
```

## Parameters

| Parameter | Description |
|---|---|
| `initial` | The value at the start. |

## Example

The count starts from the HTML of the server. The text follows it.

[Click counter](../../../../examples/click-counter/)

Read and write it with `.value`:

```ts
import { signal } from 'swarupa';

const count = signal(0);
count.value = 5;
count.value++;
console.log(count.value); // 6
```

## Types

- `Signal<T>` is a signal that code can read and write. `signal(0)` is a `Signal<number>`.
- If the first value does not show the full type, write it: `signal<string | null>(null)`.
- [`ReadonlySignal<T>`](computed.md#types) is a signal that code can only read.

## Details

- To keep the value for the next visit, use [`savedSignal()`](saved-signal.md).
- A binding, an [effect](effect.md) and a [computed value](computed.md) follow each signal that they read. Other code only gets the value.
- The page changes in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide), not immediately. Many changes together thus cause only one update. Use [`flush()`](flush.md) if you cannot wait.
- The same value again changes nothing. Swarupa compares with [`Object.is()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Object/is).

> **Make a new array or object for each change.** A signal does not see a change inside its value. Write `list.value = [...list.value, item]`, and not `list.value.push(item)`.
