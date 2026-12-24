---
name: release
description: Prepare a release of swarupa and swarupa-testing, up to the user's approval on npm.
disable-model-invocation: true
---

# Release

GitHub Actions stages a release on npm with trusted publishing. The user approves it with 2FA. An agent never publishes.

If the release workflow is not in `.github/workflows/`, stop. Tell the user which open issue adds it.

1. **Check the state.** `main` is green in CI. Each merged change since the last tag that affects a user has a changeset. *Done when:* you compared `git log <last tag>..origin/main` with the changesets.
2. **Check the version.** Before `1.0.0`, a breaking change raises the minor version. Both packages get the same version. Tell the user the version and the reason, and wait for approval.
3. **Check the benchmarks.** For a new minor version, the recorded results must be from this code. If they are old, tell the user to run `/benchmark`.
4. **Review the version pull request** that Changesets opens. Each line of the changelog says what changes for a user. A breaking change says how to change the code. The user merges.
5. **Watch the workflow** until it stages both packages. If it fails, find the cause and stop.
6. **Ask the user to approve** both staged packages. Give the commands or the links.
7. **Verify the release.** Install both packages from npm in an empty folder. Run the small test project with them. Load the CDN file in a page. Check the provenance and the GitHub release. *Done when:* each of these has evidence.
8. **Report** the version, the links and the evidence.

If a release is broken, tell the user. Recommend a patch release and `npm deprecate` for the broken version.
