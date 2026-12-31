---
"swarupa": patch
---

When the result of a `computed()` stays the same, Swarupa usually checks only one of its effects. Before, it checked each effect. The sequence of the effects in a batch can change, which the documentation never promised.
