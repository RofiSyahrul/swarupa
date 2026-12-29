# A user knows when the API is stable

**Status:** implemented. **Issue:** #28
**ADRs:** [0016](../adr/0016-stable-api.md), [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md), [0014](../adr/0014-lint-package.md)

A user does not know when the API is stable, or what a version promises. The documentation gets a page with both. The criterion of the issue asks for real use of a published version. One project outside this repo has this already, so the conditions ask for more.

## Decisions

### The conditions for `1.0.0`

1. **1.0 promises a stable API and a complete list of features.** Speed, a community and support are not conditions.
2. **The list is closed on 2026-12-29.** It is #26, #141, #142, #144 to #156 and #159. A later idea goes to 1.x, unless it would break the API. Without a closed list, 1.0 never comes.
3. **Each public function has real use.** A component of the site or of another project uses it. An example, a test or a benchmark does not count. If not, the maintainer writes a reason in #158, or the function leaves the API.
4. **`bindInput()` and the shared values need real use, and a reason is not sufficient.** Their designs have the most risk. Today, no real component uses them.
5. **A project outside this repo uses the last 0.x version from npm in production for two weeks.** The time starts with the version that completes the list. A necessary breaking change starts it again.
6. **There is no release candidate and no date.** The last 0.x version has the function of a candidate, and `1.0.0` has the same library code.
7. **If #151 finds a bug or a future break, the correction comes before 1.0.** A new function waits for 1.x. The test could open the list again if not.

8. **No open issue needs a breaking change.** The API is not stable while we know such a change.

### After 1.0

9. **ADR 0016 has the promise:** what a breaking change is, how a function leaves, and which release gets corrections.

### The documentation

10. **A new page, "Versions", has the promise and the conditions.** The promise stays after 1.0. The conditions and the texts about the time before 1.0 go away. "Limits" and "Getting started" link to it.
11. **The page has the conditions, and #158 has the progress.** A page with a progress becomes old.
12. **`/release` refuses `1.0.0` while #158 has an open blocker or an open condition.** Two conditions are exceptions, because the release completes them: the same library code, and the texts about the time before 1.0.
13. **"Features that will not come" gets four rows.** They are a cleanup as the result of `effect()`, a binding for raw HTML, functions for requests or routing, and small helpers.

The user approved all decisions. After the review, they approved decision 8, and two additions to ADR 0016: the names of `swarupa-lint`, and the page "How it works".

## Design

- `docs/site/more/versions.md`: "Before 1.0", "From 1.0" (what needs a major version, what can change without one, how a function leaves), and "The conditions for 1.0".
- `docs/site/more/limits.md`: the line about the time before 1.0 links to the page, and the table gets the four rows.
- `docs/site/start/getting-started.md`: the text about `@0.1` links to the page.
- `.changeset/README.md` and `.claude/skills/release/SKILL.md`: the rules before and after `1.0.0`, with a link to ADR 0016.

## Out of scope

- The features and the proofs of the list → #158
- Examples for PHP, Rails and Django, which do not block 1.0 → #157
- Hot reload and more template formats in `swarupa-lint` → not planned
- Corrections for an old major version → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The conditions include real use of a published version in another project. | "Versions" on the built site has decisions 1 to 5 and 8, with the project outside this repo and the two weeks. | In Chromium, Firefox and WebKit, the page shows the five conditions. The fourth one is: "Another project used the last version before 1.0 from npm, in production, for two weeks." |
| The documentation has the conditions for `1.0.0` (the result of the issue). | The page is in the menu, the sitemap and `llms.txt`. The links from "Limits" and "Getting started" open it, in the three browsers. | `pnpm test:browser`: 2,133 passed, 3 skipped. This includes `pages.test.ts` and `no-javascript.test.ts` for `/more/versions`. A script clicked the three links in each browser, and each one opened its section. `sitemap.xml`, `llms.txt` and `llms-full.txt` have the page. |
| The page and the skill agree with ADR 0016 (decisions 9 and 12). | A review compares the page, the changeset text and the skill with the ADR. | Two reviews compared them, and their findings are corrected. A new subagent got the request to release `1.0.0`. It refused, and named the 17 open blockers and the open conditions of #158. |
