---
"swarupa-lint": minor
---

The first release. Two lint rules for components that use Swarupa.

- `use-define` reports a component that does not use `define()`, such as a class. It works in ESLint, Oxlint and Biome.
- `selectors` reports a selector with a name that is not in the markup of the component. It works in ESLint and Oxlint, and with the command `swarupa-lint`. It needs the markup in an `.astro` or `.html` file.
