---
"swarupa-lint": minor
---

The new rule `needs-scope` reports a listener, an effect or other work that starts where no component cleans it up: after an `await`, in an event handler, in a timer, or in a callback of `then()`. ESLint and Oxlint have it. For Biome, the command `swarupa-lint` has it, with the new field `needs-scope` in `package.json`.
