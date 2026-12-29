---
"swarupa": minor
---

`bindAttr()` writes a boolean as `"true"` or `"false"` in an ARIA attribute, and in `draggable`, `spellcheck` and `contenteditable`. Before, `true` made the attribute empty, and `false` removed it. You do not need `String(…)` for these attributes now, but it still works. To remove one of them, return `null` in place of `false`: `hasError.value ? 'email-error' : null`, and not `hasError.value && 'email-error'`.
