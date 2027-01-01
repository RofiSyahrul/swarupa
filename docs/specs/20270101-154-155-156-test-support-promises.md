# A test proves each support promise

**Status:** implemented. **Issue:** #154, #155, #156
**ADRs:** [0013](../adr/0013-browser-support.md), [0016](../adr/0016-stable-api.md), [0019](../adr/0019-newer-typescript-after-30-months.md)
**Supersedes:** [#4](./20261224-4-test-in-three-browsers.md) decision 10, [#165](./20261230-165-divide-browser-tests.md) decision 6

"Limits" promises browser versions that no test uses. It says nothing about TypeScript and Trusted Types. Now CI tests the three, and the page names what it tests.

The user approved decisions 1 to 11 in the chat, and skipped gate 2.

## Decisions

1. **One pull request completes the three issues.** They change the same section of "Limits" and the same jobs of CI. The user asked for this.

### Old browsers

2. **The old browsers come from Playwright 1.45: Chromium 127, Firefox 127 and WebKit 17.4.** The rule is the newest minor version of Playwright that is at least 30 months old. Its Chromium is one version newer than the oldest one that we promise. The tests have the same results with 1.44.
3. **`/release` applies this rule before each minor version.** A check of the date in CI would fail without a change in the repo.
4. **One job runs the tests in the three old browsers, for each pull request.** The required check `browser` also waits for it, so the ruleset does not change.
5. **`tests/old-browsers/` is a project outside the workspace, with its own lockfile.** The tests import `@playwright/test`, and an old browser works only with its own version. The command thus copies the tests into this folder.
6. **`pnpm lint` accepts an image of Playwright with the version of the repo or of `tests/old-browsers/`.** Each other version is still an error.
7. **A test that needs a newer browser function fails without it in a current browser. An old browser skips it.** The option `isOldBrowser` makes the difference.
8. **`bindInput()` writes an empty `value` for `NaN`.** WebKit 17.4 and 18.0 throw an error for `valueAsNumber = NaN`, so the input kept its old number. Without this correction, #154 cannot pass.

### TypeScript

9. **The oldest version is TypeScript 5.4.** 5.3 does not have `NoInfer`. CI uses 5.4.2, the first release of 5.4. The newest version is the exact version in `tests/package/project/`, and Dependabot updates it. ADR 0019 says when a newer version can be necessary.

### Trusted Types

10. **The promise is only for `swarupa`.** `mount()` of `swarupa-testing` writes HTML from a text. `bindAttr()` cannot write an attribute that Trusted Types protects, such as `onclick` or `srcdoc`. The documentation names both.
11. **The test uses `trusted-types 'none'`, which forbids each policy.** A page with its own policies permits more. The test first proves that the browser blocks a text in `innerHTML`.

## Out of scope

- The browser tests of the site in old browsers → not planned
- Trusted Types on the documentation site → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #154: The browser tests of `packages/swarupa/` pass in old versions of Chromium, Firefox and WebKit. | `pnpm test:old-browsers`. Without decision 8, a test fails in WebKit. | 168 passed, 6 skipped. Before decision 8 and the skip in `lists.test.ts`, 3 failed. Five skips are for `moveBefore()` and Trusted Types, which these versions do not have. One is a skip for all WebKit versions, from before this change. |
| #154: CI runs them, and the issue decides when. | The job `old-browsers` is green on the pull request, and `browser` needs it. | `check.yml` has the job, and `browser` needs it. The checks of the pull request show the result. |
| #154: A text says how and when the old versions change. | "Limits" and the skill `/release` have the rule. | "Limits": "Before each new minor version of Swarupa, we take the newest Playwright that is at least 30 months old." `/release` step 3. A new agent planned a release with the correct steps. |
| #154: "Limits" says what the tests use. | The built page names the three versions. | Chromium 127, Firefox 127 and WebKit 17.4 are on the built page at 390 and 1440 px, in light and dark. |
| #155: The documentation names the oldest version. | "Limits" on the built site names TypeScript 5.4. | "The types need TypeScript 5.4 or later." |
| #155: CI checks the types of the packed packages with this version and with the newest one. | `pnpm test:package`: "a correct component passes the typecheck" and "an incorrect type is an error", each with both versions. With 5.3.3, the first one fails. | 39 passed, 0 failed. With 5.3.3: "Cannot find name 'NoInfer'". |
| #155: A text says when a minor version can need a newer TypeScript. | "Versions" and ADR 0019 have the rule. | "The oldest TypeScript version" on the built page, and ADR 0019. |
| #156: A browser test uses the library with `require-trusted-types-for 'script'`. It covers components, bindings, lists and `getJson()`. | `trusted-types.test.ts`, in the three browsers. A text in `innerHTML` in `bindText()` makes it fail. | Passed in the three current browsers and in Chromium 127. The defect made it fail in the three current browsers. |
| #156: The documentation says this, together with the text about the Content-Security-Policy. | "Limits" has one section about both. | "Security rules of the page" on the built page. |
