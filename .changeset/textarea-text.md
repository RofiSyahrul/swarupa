---
"swarupa": patch
---

`bindInput()` keeps a `<textarea>` equal to its signal, also when code replaces the text in the element, for example with `textContent`. Before, the element then showed a text that the signal did not have.
