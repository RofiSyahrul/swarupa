# A minor version can need a newer TypeScript after 30 months

The types are a part of the public API. A project with an old TypeScript cannot read a type that uses newer syntax. The oldest version is TypeScript 5.4, because the types use `NoInfer`.

**A minor version of the packages can need a newer TypeScript only if that TypeScript version is at least 30 months old.** A patch never does this. After `1.0.0`, this is not a breaking change.

The time is the same as for browsers ([ADR 0013](0013-browser-support.md)), so a user has one number to remember. The alternatives were:

- **Only a major version.** One new word in a type would then need a major version, or the types would stay old.
- **Each minor version, without a time.** A user could then not plan an update.

30 months is the earliest time, and not a date for a change. The oldest version stays until a type needs more.

## Consequences

- CI checks the types of the packed packages with the first release of the oldest version, and with the newest version.
- The changelog of the minor version names the new oldest version.
- This adds one line to the list of [ADR 0016](0016-stable-api.md).
