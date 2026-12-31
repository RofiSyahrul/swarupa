# The lint rules for components are a separate package

> **Superseded in part by [ADR 0018](0018-command-for-biome-gaps.md):** the package has more rules, and the command has each rule that Biome cannot have.

`swarupa-lint` checks code that uses Swarupa. It has two rules. `use-define` rejects a component that is a class. `selectors` finds a selector that does not match the markup of its component.

The rules do not depend on one linter, because users have different linters. One package has three entries:

- **A plugin for ESLint and Oxlint** has both rules. The two linters use the same plugin format.
- **A rule for Biome** has `use-define` only. A plugin of Biome cannot read a second file, so it cannot see the markup.
- **A command** has `selectors` only. It is for projects with Biome or without a linter.

The settings are in the config of the linter where this is possible. Biome permits no settings of other tools. The command thus reads the field `swarupa-lint` in `package.json`. The alternative was a new config file, and a project has too many of these already.

## Consequences

- The rules know the names and the arguments of the public API. `swarupa`, `swarupa-testing` and `swarupa-lint` thus always have the same version.
- `swarupa-lint` can have dependencies, because it does not run in the browser. [ADR 0008](0008-size-and-dependencies.md) is only for `swarupa`.
- `use-define` exists two times: in JavaScript and in GritQL. The same test cases must run against both.
- The style rules of this repo are not in the package. They are the choice of this repo, not a rule for users.
