# GitHub shows the release of `swarupa` as "Latest"

**Status:** implemented. **Issue:** #140

Each version has three GitHub releases, and Changesets makes them at almost the same time. GitHub gives the label "Latest" to a new release, so a helper package can get it. This occurred with `0.1.1` and `0.2.0`. The release workflow now gives the label to `swarupa`.

## Decisions

1. **The newest release is the one with the highest version among the GitHub releases `swarupa@x.y.z`.** It does not come from the commit of the run, so a run for an older version cannot move the label back. Drafts and prereleases do not count.
2. **The script `scripts/latest-release/` finds this release and gives it the label.** If the label is correct already, the script changes nothing.
3. **The job `mark-latest` runs the script after `stage`, only if Changesets made a release.** The output `published` of the action says this. A separate job cannot get the identity for npm, and it can run again without a new staging.
4. **Only one job `mark-latest` runs at a time.** A slow older run could otherwise replace the label of a newer one.
5. **The rehearsal in a pull request runs the script with `--dry-run`.** It prints the release that would get the label, and has only read permission. A change to the script starts the rehearsal too.
6. **`/release` checks the label after the workflow.** If the label is wrong, the agent runs the script. It also runs the script after it makes a release by hand, or deletes one after a rejection. GitHub does not document where the label goes after a deletion.
7. **The verification of this issue corrects the label of `0.2.0` with the script.** This is the real test of the script before the next release.

The user approved all decisions.

## Design

```
push to main ─ … ─ stage ─ published? ─ mark-latest: node scripts/latest-release/main.ts
pull request ─ … ─ rehearse: node scripts/latest-release/main.ts --dry-run
```

```
scripts/latest-release/            the choice in `rules.ts`, GitHub in `main.ts`
.github/workflows/release.yml      the job `mark-latest`, and the step in `rehearse`
.claude/skills/release/SKILL.md    the check, and the script after a manual change
```

If `stage` fails after it made releases, `mark-latest` still runs when the action gives its output. If the action fails while it makes the releases, it gives no output. `/release` then makes the missing release and runs the script.

## Out of scope

- An input for the label in `changesets/action` ([changesets/action#340](https://github.com/changesets/action/issues/340)) → not planned
- Prereleases → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After a release from the workflow, "Latest" is on the release of `swarupa` with the newest version. | Unit tests of the choice, also for `0.10.0` after `0.9.0`. The script runs on this repo, and `releases/latest` then gives `swarupa@0.2.0`. The rehearsal is green. The first run in a real release is after the merge. | `rules.test.ts`: "the highest version is the newest, in each order of the releases", and 3 more tests. Before the script, `releases/latest` gave `swarupa-testing@0.2.0`. The script printed `✓ swarupa@0.2.0 has the label "Latest" now`, and `releases/latest` then gave `swarupa@0.2.0`. The body of the pull request has the rehearsal. **Not verified before the merge:** the job `mark-latest` in a real release. |
| A run that makes no GitHub release does not change the label. | `mark-latest` needs `published == 'true'`. The source of the action gives this output only after it made a release. In the pull request, the job is skipped. | In `src/publish/index.ts` of the action, `published` is `true` only if Changesets made a tag. `actionlint` finds no error. The body of the pull request has the skipped job. |
| A run for an older version does not move the label back to that version. | Unit test: the choice does not depend on the order of the releases or on the run. A second run of the script changes nothing. | The same unit test. The second run printed `✓ swarupa@0.2.0 has the label "Latest" already`. Without a release of `swarupa`, the script fails and changes nothing. |
| `/release` checks the label. | Step 5 of `/release` has the command and the expected result. A new subagent reads the steps, and says what to do for a wrong label. | Step 5 and "After a rejection" of `/release`. A new subagent planned a red `mark-latest`, a wrong label, a missing release and a rejection. Each plan has the script and then the check. |
