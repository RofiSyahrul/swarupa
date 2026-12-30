---
"swarupa": patch
---

When the result of a `computed()` stays the same, its effects need almost no time. Before, each effect was checked. The sequence of the effects in a batch can change, which the documentation never promised.
