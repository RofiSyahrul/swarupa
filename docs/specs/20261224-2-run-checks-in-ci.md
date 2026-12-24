# Each pull request shows the result of all checks

**Status:** planned. **Issue:** #2
**ADRs:** [0008](../adr/0008-size-and-dependencies.md)

Nothing checks a pull request. A GitHub Actions workflow now runs `pnpm check` on each pull request and on `main`. It also compares the size of the library with `main`. Dependabot keeps the actions and the dependencies new.

## Decisions

1. **One job, `check`, runs `pnpm check` and then the size comparison.** CI and a local computer then use the same command. #24 needs only one required check.
2. **The comparison is a table in the job summary, not a comment.** The workflow stays read-only. It also works for pull requests from forks and Dependabot.
3. **The size script of the pull request bundles both source trees.** The difference comes only from the code of the library. An update of rolldown shows no difference. The limit still applies.
4. **The comparison uses the first parent of the commit that CI tests.** For a pull request, this is the current `main`. For a push to `main`, it is the commit before it.
5. **The comparison never fails the check.** ADR 0008 sets only the limit, and `pnpm check` has it.
6. **The comparison also runs when `pnpm check` fails.** The difference is most useful when the size is above the limit.
7. **CI uses Node 24 only.** It is the minimum version in `engines`. The library itself runs in browsers.
8. **A new push cancels the older run of the same pull request.** A run on `main` always finishes.
9. **Dependabot makes the updates, not Renovate.** It needs only a file, and no app with write access.
10. **Updates come once a week, 7 days or more after a release.** The wait lowers the risk of a compromised package. Security updates do not wait.
11. **One pull request updates all actions.** Another one has the minor and patch updates of dependencies. Each major update has its own pull request.
12. **Two repo settings change.** GitHub rejects an action without a full commit hash. Dependabot alerts and security updates are on.
13. **The runs on `main` and of Dependabot get their final proof after the merge.** Before the merge, a temporary `push` trigger on the branch proves that path. After the merge, a comment on #2 records both real runs.

## Design

`pnpm size` does not change. With `--base <folder>`, it also bundles the library in that folder. It then prints a Markdown table, which the workflow adds to the job summary:

| Code | Size, minified, with gzip |
|---|---|
| `main` before this change | 2,991 bytes |
| This change | 3,042 bytes (+51) |

The files are `.github/workflows/check.yml` and `.github/dependabot.yml`.

## Out of scope

- The build and the test of the packages in CI → #3
- The tests in three browsers in CI → #4
- The rule that `main` requires a green check. GitHub does not permit it while the repo is private → #24
- A check of pull request titles → not planned
- A second Node version → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A GitHub Actions workflow runs `pnpm check` and the size check on pull requests and on `main`. | The run of the pull request is green. A temporary commit with a defect makes it red. A temporary `push` trigger on the branch starts a run. | |
| The size check shows the size of the pull request and of `main`. | Unit tests of the table: larger, smaller and equal. The job summary of the pull request has both sizes. | |
| Each action has a fixed commit hash, and the workflow has read-only permissions by default. | Each `uses` has a full hash, and the setting of the repo requires it. The log of the run shows a token with only `contents: read`. | |
| Dependabot or Renovate updates the actions and the dependencies. | `dependabot.yml` is valid against its JSON schema. After the merge, the first Dependabot runs for both ecosystems succeed. | |
