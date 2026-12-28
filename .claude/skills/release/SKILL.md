---
name: release
description: Prepare a release of swarupa, swarupa-testing and swarupa-lint, up to the user's approval on npm.
disable-model-invocation: true
---

# Release

GitHub Actions stages a release on npm with trusted publishing, in [`release.yml`](../../../.github/workflows/release.yml). The user approves it with 2FA. An agent never publishes.

1. **Check the state.** `main` is green in CI. The last tag is the newest `swarupa@<version>`. Each merged change since the last tag that affects a user has a changeset. *Done when:* you compared `git log <last tag>..origin/main` with the changesets.
2. **Check the version.** Before `1.0.0`, a breaking change raises the minor version. All three packages get the same version. Tell the user the version and the reason, and wait for approval.
3. **Check the benchmarks.** For a new minor version, the recorded results must be from this code. If they are old, tell the user to run `/benchmark`.
4. **Review the version pull request** that the workflow opens. Its checks are green. Each line of the changelog says what changes for a user. A breaking change says how to change the code. The user merges.
5. **Watch the workflow** until its job `stage` is green. It stages the three packages, and makes their Git tags and GitHub releases. If it fails, find the cause and stop. A new run does not make the tags and releases of packages that are staged already. Make a missing one with `gh release create <package>@<version> --target <commit of the run>` and the text from its changelog. *Done when:* `gh release view <package>@<version>` finds the release of each package.
6. **Ask the user to approve** the three staged packages on npm, `swarupa` first. Do not delay this. The GitHub releases are public already. If the user rejects a package, do "After a rejection".
7. **Verify the release** with the files from npm:

   ```sh
   folder=$(mktemp -d)
   npm pack swarupa@<version> swarupa-testing@<version> swarupa-lint@<version> --pack-destination "$folder"
   PACKED_FOLDER="$folder" pnpm test:package
   ```

   - **Install commands:** run each one from the site in an empty folder.
   - **CDN:** open the page from "With a CDN" in [Getting started](../../../docs/site/start/getting-started.md) in a browser, and click its button. jsDelivr can give an older version for a range such as `@0.1` for some days, so also test the exact version.
   - **Provenance:** `npm view <package>@<version> dist.attestations` shows it for each package. `npm audit signatures` accepts it in the folder of the install commands.
   - **GitHub:** `gh release view <package>@<version>` finds the release of each package.

   *Done when:* each of these has evidence.
8. **Report** the version, the links and the evidence.

## After a rejection

All packages need the same version. Ask the user to reject the other packages that are still staged too. Keep the tag and the release of a package that is on npm already.

The workflow stages the same version again after each push to `main`, until npm has it. Thus do these steps in sequence, each with the approval of the user:

1. Correct the cause in a pull request with a changeset. After its merge, `main` has a changeset, and the workflow stages nothing. Leave the new version pull request open until step 3.
2. Delete the release and the tag of each rejected package: `gh release delete <package>@<version> --cleanup-tag`.
3. Start again at step 1. The next version is a new number. The changelog keeps the rejected version. Say in the new changeset that npm never had that version.

## A broken release

If a release is broken, tell the user. Recommend a patch release and `npm deprecate` for the broken version.
