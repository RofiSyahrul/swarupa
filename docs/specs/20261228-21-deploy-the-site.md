# A reader opens the site at a public address

**Status:** planned. **Issue:** #21
**ADRs:** [0012](../adr/0012-docs-in-markdown.md), [0013](../adr/0013-browser-support.md)

The site is only on one computer. GitHub Actions now deploys it to `https://swarupa.sr0f.workers.dev`, and gives each pull request a preview. A check opens each page after each deploy.

## Decisions

### Deploy

1. **The name of the Worker is `swarupa`.** The name is a part of the public address, so it has no `-docs`.
2. **`cf` deploys the site, not Wrangler.** The Astro adapter does not read a Wrangler configuration. `cf` is a dev dependency of the site, so each run uses the version of the lockfile.
3. **`main` deploys after all jobs of the workflow `Check` pass, and only if the commit is still the newest one.** A slow older run thus cannot replace a newer site. If the newest commit fails its checks, the site keeps its version until a commit passes.
4. **A pull request gets a preview at `https://pr-<number>-swarupa.sr0f.workers.dev`, and does not wait for the checks.** GitHub shows the link in the pull request, through a deployment. The workflow thus needs no permission to write comments.
5. **A pull request from a fork or from Dependabot gets no preview.** GitHub gives them no secrets.
6. **No job deletes a preview.** Cloudflare keeps 100 previews on the free plan, and deletes the oldest one.
7. **The build runs before the deploy, in a step without the token.** The code of the build dependencies thus does not get the token. Only the step with `cf` gets it.
8. **The address is in the workflow file, not in a variable of GitHub.** A change of the address, such as #27, is then a normal commit.
9. **`.claude/settings.json` blocks the deploy commands of `cf`, as it blocks Wrangler.** Only GitHub Actions deploys the site.

### Headers

10. **Each response has these headers:**
    - `Content-Security-Policy`, with the policy from the comments of the issue
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Strict-Transport-Security: max-age=31536000`
11. **One list gives the headers to the static files and to the Worker.** Cloudflare applies the file `_headers` only to static files. The build writes this file, and an Astro middleware adds the same headers to the pages that the Worker renders.
12. **Each `.md` file has a `Link` to its HTML page with `rel="canonical"`, and `charset=utf-8`.** A `.txt` file also has `charset=utf-8`.
13. **Each response of a preview has `X-Robots-Tag: noindex`.** A text file cannot have a `<meta>` tag.
14. **The browser tests check the real headers.** The local preview server applies `_headers` too, so the tests do not add the policy themselves.

### Check after a deploy

15. **The check opens each page in Chromium, and fails for an error in the console or a failed request.** It compares each static page with the file of the build, so an old version also fails. It waits a short time for the new version.
16. **The check also tests the headers, and that no font has `Vary: Origin`.** With this header, WebKit loads a font two times ([#83](./20261226-83-load-each-font-once.md) decision 1).
17. **If the check fails, the job fails and the new version stays.** There is no automatic rollback. The maintainer reverts or corrects the commit.

The user approved the decisions 1 to 6, 9 to 11 and 14 to 17. The decisions 7 and 8 are details of the agent. The decisions 12 and 13 come from the comments of the issue.

## Design

```
.github/workflows/check.yml            the jobs `preview`, `newest` and `deploy`
apps/docs/cloudflare.config.ts         the name of the Worker and the compatibility date
apps/docs/src/lib/headers.ts           the list of headers, and the text of _headers
apps/docs/src/middleware.ts            the headers of the pages from the Worker
apps/docs/live/                        the check after a deploy, with its own Playwright configuration
```

`pnpm test:live` starts the check. It reads the address from `SITE_URL`, as the build does. It needs the build of the deployed version.

## Out of scope

- The domain `swarupa.dev` → #27
- The link to the site in the README → #22
- A preview for a pull request from a fork → not planned
- The headers of decision 10 on the `403` text of Astro for a form from another site. Astro answers before the middleware, and the text has no HTML. → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| GitHub Actions deploys `main` after the checks pass. | The job `deploy` needs the job `newest`, which needs the jobs `check`, `package` and `browser`. The first real run is after the merge. | |
| A pull request gets a preview. | The pull request of this issue has a link to its preview, and the job `preview` passes. | |
| The token belongs to the personal Cloudflare account of the maintainer. It can only edit Workers. | The maintainer confirms it, because the repo cannot show the permissions of a secret. The deploy works with it. | |
| After a deploy, a check opens each page of the live site. | The check runs against the preview. With a wrong header and with an old page, it fails. | |
| The security headers are set. | Unit test of the list. Browser test of a static page, a page from the Worker, a file and the 404 page. The check tests them on Cloudflare. | |
| The files `.md` and `.txt` have the headers of decision 12. | Browser test, and the check on Cloudflare. | |
| Each response of a preview has `noindex`, and the live site has no such header. | Unit test of both lists. The check tests the header on the preview. | |
| The fonts have no `Vary: Origin`. | The check on Cloudflare. | |
