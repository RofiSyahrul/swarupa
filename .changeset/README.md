# Changesets

A changeset is a file in this folder. It says what a change means for a user of the packages. [Changesets](https://changesets.dev) makes the next version and the changelogs from these files, and then deletes them.

A change that a user of `swarupa`, `swarupa-testing` or `swarupa-lint` can notice needs a changeset. A change of the tests, the site or the tools of this repo needs none. The site has [its own changelog](../apps/docs/CHANGELOG.md), which `/release` writes.

Run `pnpm changeset` and answer its questions, or write the file `.changeset/<words>.md`:

```markdown
---
"swarupa": patch
---

`each()` keeps the focus when it moves a row.
```

- Name only the packages that changed. All three packages always get the same version.
- Write `patch` for a correction, and `minor` for a new feature or a function that becomes deprecated.
- For a breaking change, write `minor` before `1.0.0`, and `major` after it. [ADR 0016](../docs/adr/0016-stable-api.md) says what a breaking change is.
- The text goes in the changelog. Say what changes for a user, not what changed in the code.
- For a breaking change, also say how to change the code.
