# Swarupa

Swarupa is a tiny UI framework for HTML that the server renders. This public repo holds the library, its documentation site and its benchmarks. The goals are good engineering and use in the maintainer's own projects. There is no promise of support.

## Where things are

Some folders come with a later issue. If a folder or a command is missing, look for the open issue that adds it. If there is none, tell the user.

| Path | Content |
|---|---|
| `packages/swarupa/` | The library. Its public API is what `src/index.ts` exports. |
| `packages/swarupa-testing/` | Helpers for component tests. It uses only the public API of `swarupa`. |
| `packages/swarupa-lint/` | Lint rules for components: a plugin for ESLint and Oxlint, a rule for Biome, and a command. |
| `tests/package/` | The test that installs the packed packages in a project outside the repo. |
| `tests/htmx-and-turbo/` | The browser tests of the library together with htmx and Turbo. |
| `tests/old-browsers/` | The command that runs the browser tests of the library in browsers that are about 30 months old. |
| `biome-plugins/` | The style rules of this repo only. |
| `apps/docs/` | The documentation site: Astro and Swarupa, on Cloudflare Workers. It has its own version and changelog. |
| `docs/brand.md` | The logo, the colors, the fonts and their rules. |
| `design/` | The CSS variables and the fonts, for each app and each mockup. |
| `docs/design/` | The mockups of pages that are not complete. The folder exists only while there is one. |
| `docs/public-api.md` | The public API of the three packages. `pnpm api:update` writes it. |
| `docs/site/` | The text of the documentation, in plain Markdown. The site renders it. |
| `examples/` | The examples that the documentation shows, runs and tests. |
| `benchmarks/` | The benchmarks and their recorded results. |
| `.changeset/` | The changes of the packages since the last release, for the changelogs. |
| `docs/adr/` | Decisions that stay true for the full repo. |
| `docs/specs/` | The decisions of one issue each. |

## Workflow

The user starts a change with `/dev #<issue>`: decisions, spec, build, review, verify, pull request. It waits for the approval of the decisions and of the spec, unless the user says "skip gates". The user merges. `/manage-issues` creates and updates the issues. `/release` and `/benchmark` have their own steps. A merge does not deploy the site: `/release site` does, with a Git tag.

- Run `pnpm check` after each change.
- If `pnpm api` fails, read the changed lines. If the issue asks for this change of the public API, run `pnpm api:update`. Then commit `docs/public-api.md`.
- Run `pnpm test:package` after a change to a `package.json` in `packages/`, or to the build. It needs the network, and Chromium from `pnpm exec playwright install chromium`.
- Run `pnpm test:affected` after a change to `packages/swarupa/`, `apps/docs/`, `docs/site/`, `examples/`, `design/`, `benchmarks/results/` or `tests/htmx-and-turbo/`. It builds what it needs, and runs the browser tests that the changes since `origin/main` can affect. It needs the browsers from `pnpm exec playwright install`.
- To correct a problem of one browser, add this browser: `pnpm test:affected --also firefox`, or `--also webkit`. The tests of the site run only in Chromium without it.
- Leave the full run of the browser tests, `pnpm test:browser`, to CI. Each pull request runs it in three browsers.
- Run `pnpm test:old-browsers` after a change to `packages/swarupa/`. It installs its own old browsers. A test of a function that they do not have uses `isOldBrowser`, as `lists.test.ts` does.
- `pnpm test:live` checks a deployed site. GitHub Actions runs it after each deploy. It needs the build of the same version, and its address in `SITE_URL`.
- `pnpm test:redirect` checks that an old address redirects each page. It needs the same build, and the addresses in `REDIRECT_FROM`.
- Run `pnpm test:bench` after a change to `benchmarks/enhancers/`. It needs an installed Chrome.
- Start the site with `pnpm --filter swarupa-docs dev`.
- Preview the built site with `pnpm preview:docs`. It builds the library and the site first, then runs the Worker on this computer, at `http://localhost:4521`. It needs no Cloudflare account.
- Pack a package with `pnpm pack`. `npm pack` ignores the paths in `publishConfig`.
- Commit as a Conventional Commit with a scope: `feat(swarupa): …`, `docs(site): …`.
- Add files by path (`git add <paths>`), so that a commit has only the files of its change.

## Limits

An ADR sets each of these limits. To change one, write a new ADR and get the user's approval.

- The full browser code of `swarupa` has less than 5,120 bytes, minified, with gzip ([ADR 0008](docs/adr/0008-size-and-dependencies.md)).
- `swarupa` has no runtime dependencies ([ADR 0008](docs/adr/0008-size-and-dependencies.md)).
- The library works in all browsers of Baseline Widely Available, without polyfills ([ADR 0013](docs/adr/0013-browser-support.md)).

## Public repo

Everyone can read this repo, its issues and its history.

- Write only about Swarupa and public projects. Keep employers, clients, private repos and personal data out of files, commits and issues.
- Do not commit with a work address. A personal address or the GitHub `noreply` address is correct.
- Report a security problem to the user in the chat, not in an issue.
- Only GitHub Actions deploys the site and stages a release. Do not deploy the site or publish a package from a local computer.

## Read before you work

- Before you write code, tests or development text: [`docs/coding-standards.md`](docs/coding-standards.md).
- Before you name something or write about the design: [`GLOSSARY.md`](GLOSSARY.md).
- Before you change behavior, the API or a tool: the ADRs of that area in [`docs/adr/`](docs/adr/).

## Agent skills

### Issue tracker

GitHub Issues, through the `gh` CLI. See [`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md).

### Triage labels

Two category labels and five state labels. See [`docs/agents/triage-labels.md`](docs/agents/triage-labels.md).

### Domain docs

Single-context. See [`docs/agents/domain.md`](docs/agents/domain.md).
