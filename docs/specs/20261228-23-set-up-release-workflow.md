# A merge of the version pull request stages all packages on npm

**Status:** implemented. **Issue:** #23
**ADRs:** [0010](../adr/0010-separate-testing-package.md), [0014](../adr/0014-lint-package.md)

A release by hand is easy to do wrong. Changesets now makes the versions and the changelogs in a pull request. After its merge, GitHub Actions packs, tests and stages the packages. The maintainer approves them on npm with 2FA.

## Decisions

### Versions

1. **The three packages are one `fixed` group of Changesets.** ADR 0014 needs the same version for all of them.
2. **The packages are not `private` now, and a first changeset makes `0.1.0`.** Changesets ignores private packages. An early merge of the version pull request publishes nothing, because npm has no trusted publisher before #24.
3. **A private GitHub App opens the version pull request, with the title `chore(repo): version the packages`.** Its checks then start automatically. With the token of GitHub Actions, a person must approve each run.
4. **The key of the App is in the environment `version`, which only `main` can use.** The App can write only contents and pull requests, and only in this repo. No other job can read the key.
5. **`@changesets/changelog-github` writes the changelogs, with links to the pull requests.**
6. **Each version thanks its authors one time, in its last line.** `changelog-github` thanks the author in each line. A script moves these names to one line after `changeset version`.

### Staging

7. **The workflow stages the same files that it tested.** One job packs, the next job tests these files, and the last job stages them. `pnpm test:package` on a computer continues to pack its own files. If some packages of a version are on npm already, the workflow stages only the others. The test then packs the missing ones itself.
8. **Changesets stages with `stagedPublishing`, through pnpm.** The guide of Changesets says that this does not work, but version 3.1.0 added it.
9. **Only the staging job can get an identity for npm.** It uses the environment `npm`, which only `main` can use. It runs no build and no install scripts. The repo has no npm token.
10. **Changesets makes the Git tags and the GitHub releases when it stages.** Each version has one of each for each package, such as `swarupa@0.1.0`. They exist a short time before the approval. `/release` says how to remove them after a rejection.
11. **A rehearsal runs in each pull request that changes a part of the release.** It makes a temporary version, packs, tests, and ends with `pnpm stage publish --dry-run`. It has only read permissions. GitHub can start a workflow by hand only after its file is on `main`.
12. **`.claude/settings.json` blocks the commands that stage, approve or publish a package.** Only GitHub Actions stages a release, and only the maintainer approves it.

The user approved the decisions 1 to 5 and 7 to 12, and the goal of 6. The script in 6 was a proposal of the agent, approved with the spec.

## Design

```
push to main ─ mode ─┬─ changesets exist ──────── version   opens or updates the pull request
                     └─ a version is not on npm ─ pack ─ test ─ stage
pull request ─────────────────────────────────── pack ─ test ─ rehearse
```

```
.changeset/                      the configuration, and the changesets
.github/workflows/release.yml    the jobs above; the trusted publisher needs this name
scripts/thank-authors/           the script of decision 6
tests/package/                   `PACKED_FOLDER` gives the packed files to the test
```

`pnpm changeset` adds a changeset. While staged packages wait for the approval, a push to `main` can run the staging job again. npm then rejects the same version, and Changesets accepts this answer. One group for `stage` keeps the packages of two commits apart. `version` runs only for the newest commit.

## Out of scope

- The first version by hand, the trusted publishers, and a real release with provenance → #24
- A check that a pull request has a changeset. `/dev` and `/release` ask for it → not planned
- One place for the repeated setup steps of the workflows → #128
- Prereleases → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Changesets makes the versions, the changelogs and the version pull request. The three packages have the same version. | `changeset version` on the branch gives `0.1.0` and a changelog to each package. A changeset for only one package also changes all three. Unit tests of the script. The first version pull request opens after the merge. | In a clone, `pnpm version-packages` gave `0.1.0` and a changelog to each package, and `pnpm check` passed on the result. A changeset for only `swarupa` gave the same versions. `rules.test.ts`: 4 tests pass. The version pull request on GitHub is not verified before the merge. |
| GitHub Actions stages the packages with trusted publishing. The repo has no npm token. | Only the job `stage` has `id-token: write`. No workflow reads an npm token. `actionlint` finds no error. The real staging is in #24. | `release.yml`: only `stage` has `id-token: write`. A search for npm tokens in the workflows finds nothing. `actionlint` finds no error, and finds a wrong name in `needs`. |
| The workflow tests the packed packages before it stages them. | `stage` needs `test`, and both use the artifact of `pack`. With a defect in a packed file, `test` is red. | With `PACKED_FOLDER`, the 32 tests pass. With a wrong `dist/index.js` in the packed `swarupa`, 10 tests fail. An empty folder fails. If `swarupa` is missing because it is on npm already, the 32 tests pass. |
| A run without publishing shows that the workflow is correct. | The rehearsal in the pull request of this issue is green. Its log has the dry run of the three packages. | The body of the pull request has the run. |
