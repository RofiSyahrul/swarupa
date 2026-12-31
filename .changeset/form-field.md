---
"swarupa": minor
---

A component can be a form field: `define(tag, setup, { formAssociated: true })`. The form sends its value, and the browser checks it. The setup then also gets the `internals` of the component, with `setFormValue()` and `setValidity()`.
