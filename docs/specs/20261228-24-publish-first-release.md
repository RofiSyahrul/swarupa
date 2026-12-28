# Everyone can install Swarupa from npm

**Status:** implemented. **Issue:** #24
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0010](../adr/0010-separate-testing-package.md), [0014](../adr/0014-lint-package.md)
**Supersedes:** [#22](./20261228-22-readme-community-files.md) decision 6

Nobody can install the packages, because they are not on npm. The maintainer publishes `0.1.0` by hand. GitHub Actions then releases `0.1.1`, which proves that the automatic release works.

## Decisions

1. **The search of the trademark registers is complete before the first publication.** It is hard to take back a name on npm.
2. **The maintainer publishes `0.1.0` by hand, from the files of the `pack` job.** npm accepts a trusted publisher only for a package that exists. The workflow tested these files.
3. **`0.1.1` follows directly, and its only change is the provenance.** The code stays the same, so a failure can only come from the release. npm deletes a trusted publisher that has no successful publication in 2 days.
4. **Work on performance is not in `0.1.1`.** No change is ready, and such work must not have a limit of 2 days.
5. **The pull request of this issue merges after `0.1.0` is on npm.** Before that, its text is false, and its changeset goes into `0.1.0`.
6. **The pull request does not close the issue.** The trusted publishers work only after its merge. A comment in #24 has the evidence of `0.1.1`, and then the issue closes.
7. **The test of the packages from npm is `pnpm test:package`, with the files from `npm pack` in `PACKED_FOLDER`.** `/release` gets the commands, so each release has the same test.
8. **The version badge in the README comes from shields.io.** The version changes with each release, so a local file becomes old.
9. **Each trusted publisher can only stage.** After `0.1.1`, each package also requires 2FA and does not permit tokens.

The user approved all decisions.

## Design

1. The maintainer merges the version pull request #130. The job `stage` fails, because npm has no trusted publisher. This is correct for the first release.
2. The maintainer publishes the three files of this run, `swarupa` first.
3. The agent makes the Git tags and the GitHub releases of `0.1.0` at the merge commit of #130. The text comes from the changelogs. The agent then tests the packages.
4. The maintainer merges the pull request of this issue. It has:
   - `README.md`: the version badge, and no line about the status;
   - `SECURITY.md`: no text about the time before the first release;
   - `.claude/skills/release/SKILL.md`: the commands of decision 7;
   - a changeset with `patch` for the three packages.
5. The maintainer adds the three trusted publishers, and merges the version pull request for `0.1.1`.
6. The workflow stages `0.1.1`. The maintainer approves it on the same day.

The agent also puts the address of the site in the settings of the GitHub repo.

## Out of scope

- Faster signals → #54
- Effects of a computed value that keeps its result → #53
- The memory of a component → #51
- The registration of a trademark → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The repo is public. `main` has a rule that requires a pull request and green checks. | `gh repo view` and the active rule of `main` | The repo is public. The rule `main` is active: a pull request, and the five checks of CI. |
| The maintainer published the first version of the three packages by hand. | `npm view <package>@0.1.0` finds each package. Each one has a Git tag and a GitHub release. | npm has the three packages, with the checksums of the files from the `pack` job. Each has its Git tag and its GitHub release at `8c783d5`. |
| The trusted publisher works for all three packages, and a second release shows provenance. | The job `stage` of `0.1.1` is green. `npm view <package>@0.1.1 dist.attestations.provenance` prints a value for each package, and `npm audit signatures` verifies the three. The evidence is in #24. | After the merge, in #24. |
| The packages from npm pass the small test project, and the CDN file works in a page. | `pnpm test:package` with the files from npm. The CDN page of "Getting started" works in a real browser, with the address of jsDelivr. | With the files from npm, the 32 tests pass. The CDN page works from jsDelivr in Chromium, Firefox and WebKit, without errors. |
| The site has the correct install commands. | Each install command of the site runs in an empty folder. Each link of the READMEs on npm opens. | The four install commands work with npm and pnpm in empty folders. The three for our packages also work with yarn. The 18 addresses of the READMEs and manifests on npm open. |
| The maintainer searched the trademark registers for the name and the logo. | A search of USPTO, IP Australia, TMview, the WIPO Global Brand Database and DGIP. The maintainer accepts the result. | On 2026-12-28, no register had "Swarupa" for software. The first 24 similar logos of WIPO had no similar form. The maintainer accepts the result. |
