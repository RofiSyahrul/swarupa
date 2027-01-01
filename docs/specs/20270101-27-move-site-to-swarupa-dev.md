# A reader opens the site at swarupa.dev, and each old link still works

**Status:** implemented. **Issue:** #27
**Supersedes:** [#21](./20261228-21-deploy-the-site.md) decisions 1 and 4, [#22](./20261228-22-readme-community-files.md) decision 1

The site has only a `workers.dev` address. It moves to `https://swarupa.dev`. The old address stays online, and redirects each page to the same page of the new one.

## Decisions

### Addresses

1. **The site is in a new Worker, `swarupa-docs`, and its only public address is `https://swarupa.dev`.** The name of a Worker is a part of its `workers.dev` address, so the redirect needs the name `swarupa`.
2. **The Worker `swarupa` has only one redirect rule, and no code.** Cloudflare gives a static page without a run of the Worker, so a redirect in the code of the site does not see it. Code that runs before each page would use the daily limit of the free plan.
3. **The rule answers 301 for each path, and keeps the path and the query.** It also applies to an address that never had a page. The new site then answers 404.
4. **`www.swarupa.dev` leads to the Worker `swarupa` too.** The rule does not look at the name of the host, so it needs no second rule.
5. **The redirect has no end date.** Google asks for at least one year. The Worker also stays for `www`.
6. **A preview of the site is at `https://pr-<number>-swarupa-docs.sr0f.workers.dev`.** A preview has the name of its Worker.

### Sequence

7. **The workflow `Deploy` deploys the redirect only after the check of each page at `https://swarupa.dev` passes.** If a step before it fails, the old address keeps the site that it has.
8. **Each deploy of the site also deploys the redirect, and checks it.** The same steps then work for the first deploy and for each later one.
9. **The maintainer connects `swarupa.dev` to the Worker `swarupa` before the merge.** The links on `main` change at the merge, and the tag comes later. The first deploy moves the domain to `swarupa-docs`.
10. **The pull request does not close the issue.** The issue closes after the deploy and its checks pass. The address in the settings of the GitHub repo changes at the same time.

### Texts

11. **The three packages get one `patch` changeset.** Their `homepage` and the links in their READMEs change on npm with the next release. Only the addresses change, because #184 changes the texts.

The user approved the decisions 1, 2, 4 and 7 to 11. The decisions 3, 5 and 6 are details of these.

## Design

```
tag ─ examine ─ build ─ examine again ─ deploy the site ─ check swarupa.dev ─ deploy the redirect ─ check the redirect
```

```
apps/docs/cloudflare.config.ts           name `swarupa-docs`, domain `swarupa.dev`, no `workers.dev` address, with previews
apps/docs/redirect/cloudflare.config.ts  name `swarupa`, domain `www.swarupa.dev`, with the `workers.dev` address
apps/docs/redirect/assets/_redirects     /* https://swarupa.dev/:splat 301
apps/docs/live/redirect.test.ts          each page and text file of the site, at each address in `REDIRECT_FROM`
.github/workflows/deploy.yml             the sequence above
.github/workflows/check.yml              a dry run and a preview of both Workers, and the check of the redirect
.claude/skills/release/SKILL.md          what to do when a step of the redirect fails
```

`pnpm test:redirect` starts the new check, and `pnpm test:live` still checks the site. The first certificate of `www.swarupa.dev` can need some minutes, so the check of the redirect waits for an address that does not answer yet.

Before the merge, the maintainer does these steps in the Cloudflare account of the Worker:

1. The token of GitHub Actions gets the permission "Workers Routes: Edit" for the zone `swarupa.dev`. This is done.
2. `swarupa.dev` becomes a custom domain of the Worker `swarupa`, for production only. This is done.
3. "Always Use HTTPS" is on for the zone. This is done.

After the merge, `/release site` pushes the tag.

## Out of scope

- The keywords, the tagline and the landing page → #184
- Google Search Console, with the proof that the maintainer owns the old address → #185
- Another subdomain than `www` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The site is at the new domain. | `pnpm test:live` opens each page at `https://swarupa.dev` in the workflow `Deploy`. Before the merge, it passes on the preview of `swarupa-docs`. | The build for `https://swarupa.dev` has this address in the canonical links, the sitemap and the headers, and no other address. Its Worker has the domain `swarupa.dev` and no `workers.dev` address. The body of the pull request has the run on the preview. **Not verified before the merge:** the deploy to the public address. |
| Each page of the old address redirects with a 301 to the same page of the new one. | `redirect.test.ts` asks for each page and each text file, without following the redirect. It compares the status and the full `Location`. It runs on the preview of `swarupa` in the pull request, and on both public addresses in `Deploy`. | The test passes against the rule in the local Workers runtime. It fails against the old address of today (200 in place of 301), and against a rule without `:splat`. The body of the pull request has the run on the preview. **Not verified before the merge:** the two public addresses. |
| The redirect does not go live before the new domain works. | In `deploy.yml`, the deploy of the redirect comes after `pnpm test:live`, without a condition that ignores a failure. `actionlint` finds no error. | `deploy.yml` has the sequence of decision 7, and `actionlint` finds no error. A new subagent planned the next steps for a failure before and after the redirect, with the correct steps and stops. |
| The repo has no old address, except in the code of the redirect and in old records. | `git grep 'swarupa\.sr0f\.workers\.dev'` finds only the check of the redirect in the two workflows, changelogs and specs. | `git grep` finds `check.yml`, `deploy.yml`, the changelog of `swarupa` and two specs. Each new link in the READMEs answers 200. |
