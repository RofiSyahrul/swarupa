# A breaking change needs a new major version

From `1.0.0`, the three packages follow [Semantic Versioning](https://semver.org/). Many libraries define a breaking change only when a user complains. We define it before 1.0, so that a user knows what stays.

**These changes need a new major version:**

- An export, its signature, its types or its documented behavior changes, so that correct code stops working. This is for `swarupa` and `swarupa-testing`.
- The markup that an author writes changes: `data-key`, `data-json` or the `<template>` of a list.
- The address of the CDN file changes.
- For `swarupa-lint`, a name that a user writes changes: the command, the field in `package.json`, a path for a linter, or the name or a setting of a rule.
- `swarupa` has 5,120 bytes or more, or a runtime dependency. [ADR 0008](0008-size-and-dependencies.md) must change first.

**These changes do not:**

- A correction: the code did not do what the documentation says.
- The text of an error, the speed, the internal code, and all behavior without documentation, such as the sequence of effects. The page "How it works" explains the internal code, so it is not a promise.
- A new export, a new option, or a new part of the setup context.
- A lint rule finds more real problems.
- A new version of TypeScript forces a change of a type.
- A minor version needs a newer TypeScript that is at least 30 months old ([ADR 0019](0019-newer-typescript-after-30-months.md)).
- A browser leaves Baseline Widely Available, as [ADR 0013](0013-browser-support.md) permits.
- `swarupa-lint` stops the support of a Node version that the Node project does not maintain anymore.

**A function leaves in two steps.** A minor version marks it with `@deprecated`, and its page and the changelog name the replacement. The next major version removes it. There is no message in the console, because it costs size, and the visitors of a site would see it. If the old and the new behavior cannot exist together, the change goes directly into a major version. The changelog says how to change the code.

**Only the newest release gets corrections,** also for a security problem. The alternative was to correct the old major version for some months. That is a promise of support, and one person maintains Swarupa.

## Consequences

- The packages always have the same version ([ADR 0014](0014-lint-package.md)). A break in `swarupa-lint` thus also gives `swarupa` a new major version.
- A deprecated function and its replacement share the 5,120 bytes until the next major version.
- A behavior that the guide or the API pages describe is a promise. Write a new limit in the documentation before a user depends on it.
