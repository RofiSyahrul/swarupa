# The benchmarks use a corrected `parse5`

**Status:** planned. **Issue:** #78
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)

The benchmark `enhancers` makes the HTML of Lit with `@lit-labs/ssr` 4.1.0. This package permits only `parse5` 7, which has the public advisory [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84). An override now gives it a corrected version, and the HTML stays the same.

The user skipped both gates. The agent made all these decisions, and the user did not approve them.

## Decisions

1. **An override in `pnpm-workspace.yaml` corrects the version.** On 26 December 2026, no version of `@lit-labs/ssr` permits `parse5` 8.
2. **The override is for each package that needs `parse5` 7.** Today these are `@lit-labs/ssr` and `@parse5/tools`. `@arethetypeswrong/cli` keeps its versions 5.1.1 and 6.0.1, which the advisory does not include. The first form named the two packages. The review showed that it was easy to remove one of them too early.
3. **The override permits `^8.1.1`, and not only 8.1.1.** A later correction in version 8 then needs no change of the override.
4. **A comment at the override says when to remove it.** This is when a new `@lit-labs/ssr` needs no `parse5` 7, also not through `@parse5/tools`. The newest `@parse5/tools` permits version 8, but `@lit-labs/ssr` 4.1.0 needs the older 0.3.
5. **The comparison of the HTML is a check by hand, and not a new test.** A saved copy of the HTML would fail after each normal update of Lit. `html.test.ts` already checks the structure.

## Out of scope

- New recorded results, which only `/benchmark` makes → not planned
- A test that looks for advisories, because GitHub does this → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `pnpm-lock.yaml` has no version of `parse5` from 7.0.0 up to, but not including, 8.1.1. | List the versions of `parse5` in the lockfile. | |
| If a new `@lit-labs/ssr` permits a corrected `parse5`, the benchmarks use it. If not, an override in `pnpm-workspace.yaml` applies only to the packages that need it, and a comment there says when to remove it. | `npm view @lit-labs/ssr` gives the newest version and its `parse5`. In the lockfile, only `parse5` 7 and its own dependency `entities` change. | |
| The HTML that the server makes for Lit is the same before and after the change, in each case of `enhancers`. | A script writes the HTML of each case with both versions. `diff` finds no difference. | |
| `pnpm check` and `pnpm test:bench` pass. | Run both commands. | |
| No file in `benchmarks/results/` changes. | `git diff --stat origin/main -- benchmarks/results/` is empty. | |
| After the merge, GitHub shows the alert as fixed. | After the merge, read the state of Dependabot alert 1. | |
