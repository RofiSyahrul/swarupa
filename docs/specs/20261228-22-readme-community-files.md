> **Superseded in part by [#24](./20261228-24-publish-first-release.md):** decision 6 (a third badge shows the version on npm). **Also by [#27](./20270101-27-move-site-to-swarupa-dev.md):** decision 1 (the address of the site).

# A visitor sees what Swarupa does and how to report a problem

**Status:** implemented. **Issue:** #22
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0010](../adr/0010-separate-testing-package.md), [0014](../adr/0014-lint-package.md)
**Supersedes:** [#18](./20261226-18-guides-and-api-pages.md) decision 3

The README has no links to the documentation, and the links of the package READMEs do not work on npm. The repo also has no text about contributions, security problems or issues. This issue adds them, and searches the full history for private data.

## Decisions

### READMEs

1. **A link to the documentation goes to the site, `https://swarupa.sr0f.workers.dev`.** These links work after the first deploy of #21, so #21 merges first.
2. **A README in `packages/` has no relative links.** npm does not resolve `../` from the folder of the package. A file of the repo has its address on GitHub, with `/blob/main/`.
3. **`docs-check` checks these addresses.** A link to the site needs its page, and a link to GitHub needs its file. A relative link in a package README is an error.
4. **The root README shows `examples/click-counter`, and the README of `swarupa` shows `examples/name-field`.** `docs-check` compares the code with the files of the example, without the lines that load the script and the CSS.
5. **The root README has this sequence:** logo, badges, purpose, example, size, when to use something else, documentation, packages, development, support, license.
6. **There are two badges: the result of `Check` on `main`, and "under 5 KB".** The second one is a fixed text and not a measured number, because CI enforces the limit. It is a file of the repo, so it needs no other service. It works before the release, and always agrees with the promise of ADR 0008.
7. **Each `package.json` has `repository`, `homepage` and `bugs`.** npm shows them, and #23 needs `repository` for provenance.

### Community files

8. **The maintainer accepts a pull request only for an issue with a `ready-for-…` label.** A small correction of text needs no issue. The maintainer can close an issue or a pull request without a long explanation.
9. **`CONTRIBUTING.md` explains the workflow for a person without an agent.** The specs and `/dev` are only for the work of the maintainer.
10. **The private form of GitHub is the only way to report a security problem.** Only the newest release gets fixes. There is no promise of a time, and no email address.
11. **`CODE_OF_CONDUCT.md` is the Contributor Covenant 2.1.** Its contact is the same private form, so no address becomes public. The file explains this use of the form.
12. **There are two issue forms, "Bug" and "Idea".** They set the category label and `needs-triage`. A visitor cannot open a blank issue, and sees a link to the private form.
13. **The template for a pull request is short.** `/dev` writes its own text, so it does not change.

### Private data

14. **The personal Gmail address in the commits on `main` stays.** `AGENTS.md` permits it. A new history would break the links to commits, and GitHub keeps the old commits in the pull requests.
15. **The spec names the kinds of search terms, and not the terms.** The terms are private too.

The user approved all decisions. The rules in 3, and 15, are details of the agent, approved with the spec.

## Out of scope

- The version badge of npm, and the line "not on npm yet" → #24
- New addresses in the READMEs after a change of the domain → #27
- Changesets → #23
- An upload of `social-preview.png`, which only the maintainer can do in the settings of GitHub → #24
- A size badge with a measured number → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The README shows the purpose, a small example, the size and the links to the documentation. | Look at the README on GitHub, in light and dark. `docs-check` accepts it, and rejects changed code. | The README on the branch is correct at 390 and 1440 px, in light and dark. Its three images load. With `count.value += 1` in the README, `docs-check` failed: "must show the code of examples/click-counter/click-counter.ts". |
| The package has a README for npm. | `pnpm test:package`: each packed package has a README. `docs-check`: it has no relative link. Each address of a file on GitHub opens. | `package.test.ts`: "has JavaScript and types, and no source" passes for the three packages, and finds `README.md`. All 32 tests pass. Each address answers with 200. npm itself is not tested, because the packages are not there yet. |
| Each link to the site opens (decision 1). | Open each address on the live site after #21. Before that, on the built site. | Each of the 11 addresses has its page in the output of `pnpm build:docs`. The live site is not tested, because #21 is open. |
| `docs-check` finds a wrong address, a relative link and old code (decisions 2 to 4). | Unit tests, and one run with each defect. | `readmes.test.ts` and `rules.test.ts`. The command failed with changed code, with `/guides`, with a missing logo, with `../swarupa/README.md` and with a missing example. |
| `CONTRIBUTING.md` explains the workflow and says that there is no promise of support. | Read it. Run its commands in a new clone. | In a new clone, `pnpm install` added the Git hook, and `pnpm check` passed with 667 tests. |
| `SECURITY.md` gives a private way to report a problem. | The form is on in the settings of GitHub, and the address opens it. | The API of GitHub answers `{"enabled":true}`. Without a login, the address opens the login page, and then goes to the form. Nobody sent a report as a test. |
| There are templates for issues and pull requests. | GitHub accepts both forms on the branch, and their labels exist. The list of templates shows them only after the merge. | GitHub shows a preview of both forms on the branch, without an error. The three labels exist. The list and the template for pull requests are not tested before the merge. |
| No file, commit, issue or pull request has private data. | Search all versions of all files, all commit messages, authors and branches, all issues and pull requests with their comments and edits, the CI logs and the published pages. The terms are names of employers and private projects, paths of the computer, email addresses and tokens. A control word proves that the search works. | All 382 commits of `main` and of the pull requests, with 2,009 versions of files, their messages and authors. Also all 69 issues and 48 pull requests with their edits, 153 CI logs, 14 CI artifacts and 65 versions of the published pages. One log of 154 is not on GitHub. There is no private data, except the address in decision 14. |
