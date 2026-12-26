---
order: 40
---

# `untracked()`

Reads signals in an effect or a computed value, and does not follow them.

```ts
untracked(fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `fn` | A function that reads signals. `untracked()` returns its result. |

## Example

Write a note: the last line does not change. Then change the state: the line shows the state and the note.

[Change log](../../../../examples/change-log/)

## Details

- Without `untracked()`, each letter of the note would change the last line.
- Use it also around code that you do not know. The effect then does not follow the signals that this code reads.
- Outside an effect or a computed value, it only calls `fn`.
