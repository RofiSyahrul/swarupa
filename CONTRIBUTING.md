# Contributing

Swarupa has two goals: good engineering, and use in the maintainer's own projects. There is no promise of support. The maintainer can answer late or not at all. The maintainer can also close an issue or a pull request without a long explanation. Only a report about conduct always gets a review.

The [code of conduct](CODE_OF_CONDUCT.md) applies to each contribution.

## Report a bug or an idea

1. Search the [issues](https://github.com/RofiSyahrul/swarupa/issues?q=is%3Aissue), also the closed ones.
2. Read the [limits](https://swarupa.sr0f.workers.dev/more/limits). They name the features that will not come.
3. Open an issue with [one of the forms](https://github.com/RofiSyahrul/swarupa/issues/new/choose).

Report a security problem as [`SECURITY.md`](SECURITY.md) says, not in an issue.

## Before you write code

A change needs an issue with the label `ready-for-agent` or `ready-for-human`. The maintainer adds this label when the issue is complete. Write a comment in the issue before you start, so that two people do not do the same work.

Only a small correction of text needs no issue.

## Make a change

You need Node 24 and pnpm 11.

1. Fork the repo, and make a branch from `main`: `<issue>-<words>`, for example `12-fix-key-order`.
2. Install the dependencies:

   ```sh
   pnpm install
   ```

3. Read the [coding standards](docs/coding-standards.md) and the [glossary](GLOSSARY.md). The [decisions](docs/adr/) explain the design. To change one of them, discuss it in the issue first.
4. Write a test that fails, and then the code.
5. Run the checks:

   ```sh
   pnpm check
   ```

   A Git hook runs the same checks before each commit. ["Workflow" in `AGENTS.md`](AGENTS.md#workflow) says when you need the tests in the browser and the tests of the packages.
6. Add a [changeset](.changeset/README.md) if a user of the packages can notice the change.
7. Commit as a [Conventional Commit](https://www.conventionalcommits.org/) with a scope: `fix(swarupa): …`, `docs(site): …`.

Your name and the address in your commits are public. GitHub has a [`noreply` address](https://docs.github.com/account-and-profile/reference/email-addresses-reference) for this.

The files in `docs/specs/` and the command `/dev` are for the work of the maintainer. You do not need them.

## Open a pull request

1. Give the pull request a title in the form of a Conventional Commit. It becomes the commit on `main`.
2. Complete the template. It asks for the issue, the change and your checks.
3. Correct the failed checks. The maintainer merges only when all checks pass.

You can use an AI tool. You must understand each line, and answer the questions yourself.

You give your contribution under the [MIT license](LICENSE) of the repo.
