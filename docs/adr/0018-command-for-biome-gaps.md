# The command has each lint rule that Biome cannot have

`swarupa-lint` gets a third rule, `needs-scope`. It follows the paths of the code to find a call after an `await`. A plugin of Biome can only compare patterns, so it would also report correct calls before the `await`. [ADR 0014](0014-lint-package.md) gives the command only one rule, so a project with Biome would not get the new one.

The entries now follow one principle:

- **The plugin for ESLint and Oxlint** has all rules.
- **A plugin of Biome** has a rule only if it finds the same problems as the JavaScript rule.
- **The command** has each rule that Biome cannot have.

Each rule of the command has its own field below `swarupa-lint` in `package.json`, with the name of the rule. The command runs only the rules that have a field. The alternative was to run each rule on the scripts of `selectors`. A project without `.astro` or `.html` files could then not use the new rule. An update of the package could also cause errors in a project that did not select the rule.

## Consequences

- A project with Biome gets all rules, but not in the editor.
- The command cannot disable a rule for one line. A project can only leave out a file.
- The name of each field is a part of the public API ([ADR 0016](0016-stable-api.md)).
