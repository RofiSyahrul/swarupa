# The maintainer decides when readers get a new version of the site

**Status:** planned. **Issue:** #161
**Supersedes:** [#21](./20261228-21-deploy-the-site.md) decision 3

Each merge to `main` deploys the site, but npm gets a new version later. In this time, the site describes functions that nobody can install. The site now has its own version, its own changelog and its own Git tag. Only a tag such as `swarupa-docs@1.0.0` deploys it.

## Decisions

### Version

1. **The version of the site is in `apps/docs/package.json`, and follows SemVer.** It is independent of the version of the packages. The promise of a site is its addresses, because other sites link to them:
   - **Major:** the address of a page stops working, without a redirect.
   - **Minor:** a new page, section or function of the site, or the documentation of a new minor or major version of the packages.
   - **Patch:** a correction of the text, the design or the code.
2. **`apps/docs/CHANGELOG.md` says what changes for a reader.** `/release site` writes the entry from the commits since the last tag, and the maintainer reviews it. No tool generates it, because the title of a commit describes the code.
3. **Changesets does not version the site.** It would put a correction of the site and the waiting changes of the packages into one pull request. A waiting changeset of the site would also stop the staging of the packages.
4. **The first version is `1.0.0`, and the pull request of this issue sets it.** The site has no GitHub release, because it could take the label "Latest" from `swarupa` (#140).

### Deploy

5. **Only a tag `swarupa-docs@<version>` deploys the site.** `/release` shows the commit, the version and the changes. After the yes of the maintainer, the agent pushes the tag with the login of the maintainer. GitHub starts no workflow for a tag that a workflow pushes with its normal token.
6. **The deploy fails unless each of these is true:**
   - The tag, the `version` and the newest entry of the changelog have the same version.
   - The workflow `Check` passed for the push of this commit to `main`. This also proves that the commit is on `main`.
   - No tag of the site has a higher version, and the tag on GitHub still has this commit.
   - The commit contains the commit of the tag before it.
7. **The workflow examines these rules at the start, and again directly before the upload.** A tag can come during the build, and "Re-run failed jobs" does not run the first job again.
8. **A correction is a tag on `main`, also while `main` has functions that are not on npm.** Before the tag, `/release` checks that each of these functions has a note such as "Needs `swarupa` 0.2 or later." If a clear note is not possible, the correction waits for the release of the packages.
9. **To go back to older content, revert the change on `main` and make a new tag.** An older tag never deploys again.
10. **Only a tag `swarupa-docs@*` can use the environment `production`.** The agent sets this directly after the merge, because the deploys from `main` fail with it.

The user approved all decisions.

## Design

```
push of a tag ─ examine ─ deploy: build ─ examine again ─ cf deploy ─ pnpm test:live
```

```
.github/workflows/deploy.yml        the jobs above, with `actions: read` for the result of `Check`
.github/workflows/check.yml         loses the jobs `newest` and `deploy`
scripts/site-tag/                   the rules of decision 6 in `rules.ts`, Git and GitHub in `main.ts`
apps/docs/package.json              `version`
apps/docs/CHANGELOG.md              the first entry
.claude/skills/release/SKILL.md     the site after npm, and `/release site` for the site alone
AGENTS.md                           how the site gets a new version
```

GitHub uses the workflow file of the tagged commit. A tag on a commit from before this change thus deploys nothing. After the merge, the public site stays the same until the first tag.

## Out of scope

- A page of the site that shows its changelog → not planned
- The label "Latest" of the GitHub releases → #140
- An automatic rollback after a failed check → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A merge to `main` does not change the public site. | No workflow that starts for `main` has `cf deploy` without `--dry-run`. `actionlint` finds no error. | |
| A Git tag of the site deploys the commit of the tag. | `deploy.yml` starts only for `swarupa-docs@*`, and checks out the tag. The first real run is after the merge. | |
| The deployment runs only for a commit of `main` that passed all its checks. | Unit tests: no run, a red run and a run that is not complete each fail. The script runs against real commits of this repo. | |
| An older tag cannot replace a newer site by accident. | Unit tests: a higher tag, and a commit without the commit of the tag before it, each fail. The script runs in a temporary clone with real tags. | |
| The check after a deploy still runs, and a pull request still gets its preview. | `deploy.yml` runs `pnpm test:live` after the upload. The job `preview` of the pull request passes. | |
| A correction of the site can go out without a release of the packages. | In a temporary clone with waiting changesets, a new site version passes the rules. | |
| The steps for a release say when to deploy the site. | `/release` has the step after the check of the npm files. | |
| The version of the site does not change the versions or the changelogs of the packages. | `pnpm version-packages` in a temporary clone gives the same files with and without a new version of the site. | |
