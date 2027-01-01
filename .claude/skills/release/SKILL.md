---
name: release
description: Release swarupa, swarupa-testing and swarupa-lint, and then the documentation site. `/release site` releases only the site.
disable-model-invocation: true
---

# Release

GitHub Actions stages a release on npm with trusted publishing, in [`release.yml`](../../../.github/workflows/release.yml). The user approves it with 2FA. An agent never publishes.

For `/release site`, do only "The site".

1. **Check the state.** `main` is green in CI. The last tag is the newest `swarupa@<version>`. Each merged change since the last tag that affects a user has a changeset. *Done when:* you compared `git log <last tag>..origin/main` with the changesets.
2. **Check the version.** Before `1.0.0`, a breaking change raises the minor version. After it, a breaking change raises the major version, as [ADR 0016](../../../docs/adr/0016-stable-api.md) defines it. All three packages get the same version. Tell the user the version and the reason, and wait for approval.
   - **For `1.0.0`,** read [#158](https://github.com/RofiSyahrul/swarupa/issues/158) first. If it has an open blocker or an open condition, stop and name each one. Only two conditions can still be open: the same library code as the last 0.x version, and the texts about the time before 1.0. After the approval of the version, open a pull request that has only a `major` changeset. The texts change after the release, in the pull request of step 7 that changes the CDN address.
3. **Check the benchmarks and the old browsers.** Do this only for a new minor or major version.
   - **The benchmarks:** the recorded results must be from this code. If they are old, tell the user to run `/benchmark`.
   - **The old browsers:** find the newest minor version of Playwright whose `.0` release is at least 30 months old: `npm view @playwright/test time --json`. If `tests/old-browsers/package.json` has an older minor version, open a pull request first:
     1. Write the last patch of that minor version in `tests/old-browsers/package.json`. Update the lockfile with `pnpm --dir tests/old-browsers install --ignore-workspace`.
     2. Write the same version in the image of the job `old-browsers` in `check.yml`.
     3. Run `pnpm test:old-browsers`.
     4. Write the new versions of the browsers in "Supported browsers" in [Limits](../../../docs/site/more/limits.md).
4. **Review the version pull request** that the workflow opens. Its checks are green. Each line of the changelog says what changes for a user. A breaking change says how to change the code. The user merges.
5. **Watch the workflow** until its jobs `stage` and `mark-latest` are green. `stage` stages the three packages, and makes their Git tags and GitHub releases. `mark-latest` gives the label "Latest" to the newest release of `swarupa`. If `stage` fails, find the cause and stop. A new run does not make the tags and releases of packages that are staged already. Make a missing one with `gh release create <package>@<version> --target <commit of the run>` and the text from its changelog. Then correct the label. If only `mark-latest` fails, or the label is wrong, only correct the label: `node scripts/latest-release/main.ts`. *Done when:* `gh release view <package>@<version>` finds the release of each package, and `gh release view --json tagName --jq .tagName` prints `swarupa@<version>`.
6. **Ask the user to approve** the three staged packages on npm, `swarupa` first. Do not delay this. The GitHub releases are public already. If the user rejects a package, do "After a rejection".
7. **Verify the release** with the files from npm, at the tag of the release. The tree has no changes before you start. Go back to your branch at the end.

   ```sh
   git fetch --tags && git switch --detach swarupa@<version> && pnpm install --frozen-lockfile
   folder=$(mktemp -d)
   npm pack swarupa@<version> swarupa-testing@<version> swarupa-lint@<version> --pack-destination "$folder" &&
     ls "$folder" &&
     PACKED_FOLDER="$folder" pnpm test:package
   ```

   - **Files:** `ls` shows three files. The test packs a missing one from the repo, and then proves nothing about npm.
   - **Install commands:** take each one from `docs/site/` that installs one of the three packages. The public site can still be older. Run it in a new folder from `mktemp -d`. In a folder of the repo, npm installs in the root of the repo.
   - **CDN:** copy the page from "With a CDN" in [Getting started](../../../docs/site/start/getting-started.md) to a temporary file. After a new minor or major version, put the new range in its address: `@0.2` before `1.0.0`, and `@1` after it. Open the file in a browser, and click its button. The header `x-jsd-version` of the address must have the new version. If jsDelivr still gives the older version, test the exact version too. If the range is new, then change the address on the site in a pull request.
   - **Provenance:** `npm view <package>@<version> dist.attestations.provenance` prints a value for each package. No output means no provenance. Then install the three packages in one folder. `npm audit signatures --json --include-attestations` lists each of them as verified there.

   *Done when:* each of these has evidence.
8. **Deploy the site:** do "The site". It comes after npm has the version, so that a reader can install each function on the pages. If step 7 changes the address of the CDN, put the version of the site in the same pull request.
9. **Report** the versions, the links and the evidence.

## The site

The site has its own version. Only a Git tag `swarupa-docs@<version>` deploys it, with [`deploy.yml`](../../../.github/workflows/deploy.yml).

1. **Read the changes** since the last tag of the site:

   ```sh
   git fetch --tags origin
   git tag --list 'swarupa-docs@*' --sort=-version:refname | head -1
   git log <last tag>..origin/main -- apps/docs docs/site examples design docs/brand docs/brand.md benchmarks packages pnpm-lock.yaml
   ```

   *Done when:* you know for each commit what a reader notices. Before the first tag, use the version and the entry that `main` has.
2. **Find each function that is not on npm.** These are the changes in `.changeset/`, and those of a package version that `npm view <package> version` does not show. The API page of each one says it, such as "Needs `swarupa` 0.2 or later." A guide that shows the function has the same note, or a link to this API page. Add a missing note in the pull request of step 3. If a clear note is not possible, stop: the site waits for the release of the packages.
3. **Write the version** in `apps/docs/package.json`, and an entry with the same version at the top of `apps/docs/CHANGELOG.md`. Write one line for each change that a reader notices, with a link to its pull request or issue. Open the pull request, `docs(site): version the site`. The user merges it. A pull request that corrects the site can have both already.
   - **Major:** the address of a page stops working, without a redirect.
   - **Minor:** a new page, section or function of the site, or the documentation of a new minor or major version of the packages.
   - **Patch:** a correction of the text, the design or the code.
4. **Examine the merge commit** of this pull request, after its workflow `Check` on `main` is green: `git fetch origin && node scripts/site-tag/main.ts swarupa-docs@<version> <commit>`. If the commit fails, correct the cause that the command names.
5. **Ask the user to approve the deploy.** Show the commit, the version and the entry. Wait for the approval, because the tag changes the public site.
6. **Push the tag,** and only this one. GitHub starts no workflow for more than three tags in one push.

   ```sh
   git tag swarupa-docs@<version> <commit> && git push origin refs/tags/swarupa-docs@<version>
   ```

7. **Watch the workflow `Deploy`** until it is green. It deploys the site, and opens each page of it. Then it deploys the redirect of the old address and of `www`, and checks it.
   - **The job `examine` fails:** the site did not change. If the tag is on a wrong commit, ask the user to approve its removal, because it stops the later tags: `git push --delete origin swarupa-docs@<version> && git tag -d swarupa-docs@<version>`. For a cause outside the repo, such as the network, run the failed job again.
   - **`pnpm test:live` fails:** the new version is public, and the redirect did not change. Find the cause. For a cause outside the repo, run the job again. Correct each other cause with a new patch version.
   - **The deploy or the check of the redirect fails:** the new site works, but an old address can be wrong. For a cause outside the repo, such as a certificate that is not ready, run the job again. Correct each other cause with a new patch version.

   To run the job again: `gh run rerun <run> --failed`. It deploys the same commit. For a cause in the Cloudflare account, such as a permission of the token, ask the user to correct it first.

To go back to older content, revert the change on `main` and release a new version of the site. An older tag never deploys again.

## After a rejection

All packages need the same version. Ask the user to reject the other packages that are still staged too. Keep the tag and the release of a package that is on npm already.

The workflow stages the same version again after each push to `main`, until npm has it. Thus do these steps in sequence, each with the approval of the user:

1. Correct the cause in a pull request with a changeset. After its merge, `main` has a changeset, and the workflow stages nothing. Leave the new version pull request open until step 3.
2. Delete the release and the tag of each rejected package: `gh release delete <package>@<version> --cleanup-tag`. Then run `node scripts/latest-release/main.ts`, because the label "Latest" can move to a helper package. `gh release view --json tagName --jq .tagName` must print the newest release of `swarupa` that remains.
3. Start again at step 1. The next version is a new number. The changelog keeps the rejected version. Say in the new changeset that npm never had that version.

## A broken release

If a release is broken, tell the user. Recommend a patch release and `npm deprecate` for the broken version.
