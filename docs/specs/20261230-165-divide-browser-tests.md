> **Superseded in part by [#154](./20270101-154-155-156-test-support-promises.md):** decision 6 (an image can also have the version of the old browsers).

# A pull request has its checks in about 5 minutes

**Status:** implemented. **Issue:** #165
**ADRs:** [0013](../adr/0013-browser-support.md)
**Supersedes:** [#18](./20261226-18-guides-and-api-pages.md) decision 17

A person waited about 10 minutes for the required checks, because each browser had one job for all its tests. A slow mirror of Ubuntu could also use the full time limit of a job. Two jobs now divide the tests of each browser, and no job uses the mirror.

## Decisions

1. **The accessibility checks of all pages run only in Chromium.** They took much of the test time, and the three browsers get the same HTML and CSS. Firefox and WebKit still open each page in both sizes and both themes, for the layout and the errors. The cost: no test finds a problem on a page that only Firefox or WebKit has.
2. **The three accessibility checks of the booking form and the contact form stay in all browsers.** They check the states of an example, and not the list of pages.
3. **Two jobs divide the tests of each browser, with `--shard`.** The issue asks for this only in Firefox and WebKit. With one job, Chromium would be the slowest browser. The user added it.
4. **Chromium and Firefox install without `--with-deps`, also in `Release` and `Deploy`.** The image of the runner has their system libraries, so they do not need the mirror.
5. **WebKit runs in the container image of Playwright.** It needs 140 MB of system packages. The slow mirror gave about 200 kB each second, so a second try could also be too slow.
6. **`pnpm lint` compares the version of the image with `@playwright/test` in the lockfile.** Dependabot does not update the image. Its pull request for Playwright thus fails until a person changes one line, and the error names this line.
7. **One last job, `browser`, passes only if all browser jobs passed.** It always runs, because GitHub accepts a skipped check as passed. The ruleset of `main` requires `check`, `package` and `browser`. A new division then needs no change of the ruleset.
8. **CI continues to run two tests at the same time.** Four were slower in Firefox, and one of five runs in WebKit failed. The times of equal jobs differ more than the two numbers do.
9. **The agent changes the ruleset with `gh` when the check `browser` is green on the pull request.** Until the merge, other pull requests cannot merge, because they do not have this check.

## Design

| Job | Content |
|---|---|
| `browser-tests (<browser>, <1 or 2>)` | Six jobs. Only WebKit has a container. The first job of Chromium also does the test of the deploy. |
| `browser` | `if: always()`. It fails if the result of `browser-tests` is not `success`. |

`scripts/image-check/` has the rule of decision 6.

`deploy.yml` accepts only a commit with a green run of the full workflow `Check`, so it needs no change for the new jobs.

## Out of scope

- The link to the top that a test saw while a page loads in WebKit → #167
- A filter that skips the browser tests for some changes → not planned
- The time limits of `pnpm test:live` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The accessibility checks of all pages run only in Chromium, in both sizes and both themes. The other checks of each page run in the three browsers. | A temporary defect in the contrast makes the page tests fail only in Chromium. A temporary wide element makes them fail in all three. | On two pages, a weak contrast failed 4 of 4 tests in Chromium and 0 of 8 in Firefox and WebKit. A wide element failed 12 of 12 tests in the three browsers. In CI, all 760 tests of each browser ran, and WebKit skipped 3. |
| Two jobs divide the tests of Firefox and of WebKit, and run each test one time. | `playwright test --list` gives the same tests for both parts together as without `--shard`, with no test in both. The logs of CI have the same total. | In each browser, the parts have 380 and 380 tests. Together they are equal to the list of 760, and no test is in both. In CI, the six jobs had 380 tests each. |
| A pull request cannot merge if a browser job fails, is cancelled or does not run. The ruleset agrees with the jobs. | Temporary commits make one browser job fail, and make the jobs not run: `browser` is red. A cancelled run also gives no green `browser`. The API shows the three required checks. | `browser` was red, and GitHub blocked the merge, in three cases: [a failed test in Firefox](https://github.com/RofiSyahrul/swarupa/actions/runs/52633457673), [skipped jobs](https://github.com/RofiSyahrul/swarupa/actions/runs/52634421644) and [a cancelled run](https://github.com/RofiSyahrul/swarupa/actions/runs/52634488630/attempts/1). The API shows `check`, `package` and `browser`. |
| A slow mirror does not use the full time limit of a job. | A search finds no `--with-deps` in `.github/`. The logs of each job of the pull request that uses a browser, also in `Release`, have no address of the mirror. The lint rule fails for a different version of the image. | No `--with-deps` is in `.github/`. The logs of the first and the last of the ten runs, and of one rehearsal of `Release`, have no address of the mirror. The image `v1.66.0` makes the lint rule fail with `check.yml:76`. **Not verified before the merge:** the installation in `deploy.yml`, which runs only for a tag of the site. |
| The issue records the time and the failures with 2 and 4 tests at the same time. CI uses 4 only if it is faster and stable. | A comment in the issue has the table of 30 jobs. The logs of CI say "using 2 workers". | [The comment in #165](https://github.com/RofiSyahrul/swarupa/issues/165#issuecomment-8202545444) has the table. The logs say "using 2 workers". |
| The median of `Check` is at most 6 minutes in ten successful runs of pull requests. | The times of ten successful runs of the pull request, from the API. | The median is 5.0 minutes, from 4.4 to 5.7: [the first run](https://github.com/RofiSyahrul/swarupa/actions/runs/52632358090) and [attempts 2 to 10 of another run](https://github.com/RofiSyahrul/swarupa/actions/runs/52634488630). All ten complete runs without a temporary defect were green. |
