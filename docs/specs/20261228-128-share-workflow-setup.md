# The maintainer changes the setup of all jobs in one place

**Status:** implemented. **Issue:** #128

Each job of `check.yml` and `release.yml` repeated the steps for pnpm, Node and the dependencies. If an edit misses one copy, two jobs of a release use different tools. One local action now has these steps.

## Decisions

1. **The composite action `.github/actions/setup` installs pnpm, Node 24 and the dependencies.** The checkout stays in each job, because GitHub reads a local action from the files of the checkout.
2. **The cache and the install scripts are off, and a job turns each of them on.** A job of a release that forgets an input, or has a wrong name for it, then gets the safe setup.
3. **The job `rehearse` also installs the dependencies, without the install scripts.** It then has the same setup as `stage`, and the action needs no third input.
4. **A change of the action also starts the rehearsal of a release.** The action is a part of each release, as `release.yml` is.
5. **Dependabot looks in `/` and in `/.github/actions/*`.** For `/`, it reads only `.github/workflows/` and an action in the root. The group `actions` continues to make one pull request for all folders.

## Design

```yaml
- uses: ./.github/actions/setup
  with:
    cache: true           # only in check.yml
    install-scripts: true # not in the jobs `mode`, `version`, `rehearse` and `stage`
```

The job `newest` has no setup, because it uses only Git.

## Out of scope

- One place for the installation of the browsers, which has different browsers in the jobs → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The steps for pnpm, Node and the dependencies are in one local action. | A search for `pnpm/action-setup`, `actions/setup-node` and `pnpm install` in `.github/` finds only the action. | The search finds the three steps only in `.github/actions/setup/action.yml`. |
| Each job in `check.yml` and `release.yml` uses it. The checkout stays in each job. | A list of the jobs with their checkout and their setup. `actionlint` finds no error, and finds a wrong input. | 5 jobs of `check.yml` and 6 jobs of `release.yml` have both steps. `actionlint` finds no error. For `instal-scripts`, it says "input "instal-scripts" is not defined". |
| A job can select the cache, and can install without the install scripts. The jobs of `release.yml` have no cache. | The logs of the pull request: `check` restores the cache, and no job of the rehearsal does. The install commands have the correct flags. | Only the 5 jobs of `check.yml` have `cache: true`. The body of the pull request has the lines of the logs. |
| The checks and the rehearsal of a release are green. | The runs of `Check` and `Release` in the pull request. | The body of the pull request has the runs. |
| Dependabot still updates the actions in the new file. | Dependabot finds an update in the action when one of its actions is old. | The Dependabot CLI ran on a copy with older actions. It made one pull request, "Bump the actions group across 2 directories with 2 updates", with the action and both workflows. With only `/`, it did not update the action. The first real run is not verified before the merge. |
