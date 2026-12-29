# The check after a deploy accepts an old page for a limited time

**Status:** implemented. **Issue:** #138
**Supersedes:** [#125](./20261228-120-122-125-menu-mark-and-checks.md) decision 4

Directly after a deploy, Cloudflare can give a page of the version before, also if it gave the new one a moment before. The check then failed for a correct site. Now the check asks for the page again, for up to 30 seconds. The user asked for this in the pull request of #142 and #144, because its job `preview` failed for this reason. There was no gate, so the user did not approve these decisions.

## Decisions

1. **The check asks again for the page of the browser, before the browser gets the answer.** The browser thus never runs an old page, and the errors of the old page do not count. A second load of the page would mix the errors of both loads.
2. **An old page is a page with different HTML, or the status 404.** A new page does not exist in the version before. For a page that the Worker renders, the check compares the names of the built files.
3. **Each other status fails the test, and the check asks only one time.** [#125](./20261228-120-122-125-menu-mark-and-checks.md) has the same rule for a built file.
4. **After 30 seconds, the test fails, and the result names the page.** This is the same time as for a missing file.
5. **The time limit of a test is 150 seconds, not 120.** It has space for all three waits: 60 seconds for the new version, 30 for an old page and 30 for a missing file.
6. **A local proxy proves the behavior before the merge.** The real problem comes only sometimes. #125 used the same method.

## Out of scope

- A faster change of the version at Cloudflare → not planned

## Checks

The proxy gives the correct page to the first request, and then the answer of the case.

| Acceptance criterion | Check | Evidence |
|---|---|---|
| If the browser gets an old page after the check got the new one, the check opens the page again for a limited time. | `pnpm test:live` against the proxy, which gives an old page or 404 for 4 seconds. | With an old page: `1 passed` after 5 seconds, for `/guide/bindings`, `/`, `/404` and two pages that the Worker renders. With 404 for `/guide/bindings`, the same. Before the change, both cases failed, with the errors of the CI run. |
| A page that stays old makes the check fail, and the result names the page. | The proxy always gives the old page. | The test failed after 30 seconds, with `/guide/bindings is still from the version before`. |
| Each other error of a page still makes the check fail, without a second try. | The proxy gives the status 500. It counts the requests. | The test failed with `500 …/guide/bindings`. The proxy counted one request of the check and one of the browser. For `/404`, the count is the same, and the test failed at its time limit. |

Against the preview on Cloudflare, 48 of 53 tests passed from a different computer. The other 5 cannot pass there: Astro makes the name of some styles from the path of the folder. CI builds and checks the site in one job, so this has no effect.
