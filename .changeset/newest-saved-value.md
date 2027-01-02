---
"swarupa": patch
---

After the Back button, `savedSignal()` has the newest value in Firefox and Safari. There, it kept its old value when a later page of the same tab changed it. In Firefox, this does not work with `sessionStorage`. If the browser blocks the storage later, the signal keeps its value, and does not become `null`.
