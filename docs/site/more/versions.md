---
order: 50
---

# Versions

This page says what a version number of Swarupa promises, and when 1.0 comes. `swarupa`, `swarupa-testing` and `swarupa-lint` always have the same version.

## Before 1.0

A new minor version, such as 0.4, can change the API. A patch, such as 0.3.1, does not. The changelog of each breaking change says how to change your code.

npm respects this: `^0.3.0` in your `package.json` never installs 0.4. For a CDN, [use `@0.3`](../start/getting-started.md#with-a-cdn) in the address.

## From 1.0

The packages follow [Semantic Versioning](https://semver.org/):

| Version | Example | What it can contain |
|---|---|---|
| Patch | 1.4.1 | Corrections |
| Minor | 1.5.0 | New features, and functions that become deprecated |
| Major | 2.0.0 | Breaking changes |

This is a promise about the API, and not a promise of support. Only the newest release gets corrections, also for a security problem.

### What needs a major version

- A change of an export, its types or its documented behavior, if your correct code then stops working.
- A change of the markup that you write: [`data-key` and the `<template>`](../guide/lists.md) of a list, or [`data-json`](../api/setup/get-json.md).
- A change of the address on a CDN.
- For [`swarupa-lint`](../guide/lint-rules.md), a change of a name that you write: the command, the field in `package.json`, a path for a linter, or the name or a setting of a rule.
- A size of 5 KB or more, or a runtime dependency of `swarupa`.

### What can change without a major version

A correction can come in a patch. The other changes come in a minor version.

- **Behavior without documentation,** such as the sequence of effects. The speed and the internal code can also change, and [How it works](how-it-works.md) is not a promise.
- **The text of an error.** A test that compares this text can thus fail after an update.
- **A wrong behavior.** If the code does not do what the documentation says, we correct the code.
- **Something new,** such as an export, an option or a part of the [setup context](../api/setup/define.md#the-setup-context).
- **The results of a lint rule.** It can find more real problems.
- **A type,** if a new version of TypeScript forces this.
- **The oldest TypeScript version.** A minor version can need a newer one that is [at least 30 months old](limits.md#typescript). The changelog names it.
- **The oldest browsers.** They leave [the supported browsers](limits.md#supported-browsers) with time.
- **The oldest Node version of `swarupa-lint`,** when the Node project does not maintain it anymore.

[The decision](../../adr/0016-stable-api.md) has the reasons.

### How a function leaves

1. A minor version marks the function as deprecated. It still works, and your editor shows a line through its name. Its page and the changelog name the replacement.
2. The next major version removes it.

Sometimes the old and the new behavior cannot exist together. The change then comes directly in a major version. The changelog says how to change your code.

## The conditions for 1.0

There is no date. Version 1.0.0 comes when all of these conditions are true:

1. **The list of features is complete.** We closed [the list](https://github.com/RofiSyahrul/swarupa/issues/28#issuecomment-8172594578) in December 2026. A later idea comes after 1.0, unless it would break the API.
2. **Each public function has real use.** A component of this site or of another project uses it. An example, a test or a benchmark does not count. Without real use, the maintainer gives a reason, or the function leaves the API.
3. **`bindInput()`, `shareWithChildren()` and `readFromParent()` have real use in each case.** A reason is not sufficient for them.
4. **Another project used the last version before 1.0 from npm, in production, for two weeks.** The time starts with the version that completes the list. If a breaking change is necessary, the two weeks start again.
5. **No open issue needs a breaking change.**

Version 1.0.0 then has the same library code as the version before it. The speed, a large community and a promise of support are not conditions.

[The issue for the release](https://github.com/RofiSyahrul/swarupa/issues/158) shows which conditions are true now.
