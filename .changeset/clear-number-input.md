---
"swarupa": patch
---

`bindInput()` with `'valueAsNumber'` clears the input for `NaN` also in Safari 18.0 and older. There, the input kept its old number.
