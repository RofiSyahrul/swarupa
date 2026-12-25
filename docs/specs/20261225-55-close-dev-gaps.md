# `/dev` handles failures, later pushes and skipped gates

**Status:** implemented. **Issue:** #55

The text of `/dev` did not say what to do after a failed push, a failed CI check or a later push. It also had no way to work without the approvals. Now each agent does the same in these cases.

The user skipped both gates for this issue. The agent made these decisions. The user corrected only decision 10: both gates stay the default.

## Decisions

1. **The failures are in one table, in the section "Failures".** The steps stay short, and an agent finds all the failures in one place.
2. **`/dev` tries a network or server error again two times, and then stops.** A login or a permission is a stop immediately, because only the user can correct it.
3. **After a failed `gh pr create`, `/dev` first looks for the pull request.** The command can fail after GitHub made it.
4. **`/dev` never overwrites commits on GitHub that it does not know.** Another person or agent made them, so the user decides.
5. **`/dev` waits until all CI checks pass and the pull request has no conflict, and then reports.** A stop reports earlier. The user can then merge from the report.
6. **A failed CI check needs its log before an action.** The change is the cause until the log shows a different one. `/dev` runs a check again only one time, because more runs can hide an unstable test.
7. **`/dev` merges `origin/main` when the pull request has a conflict.** GitHub starts no checks for a conflict. A rebase needs a forced push, and the squash merge gives no value to a clean branch.
8. **A later push does the review, the verification and the evidence again, only for the new changes.** The body, the page and the report then belong to the newest commit. A push of only spec text needs only `pnpm check`, because it changes no behavior.
9. **The link to the spec has the full commit SHA.** GitHub keeps the commits of a pull request after it deletes the branch.
10. **Both gates are the default. The user can skip them with usual words, for one run.** An agent that is not sure waits. "Skip gate 1" skips one gate. "Skip gates" skips both. A flag is one more thing to remember.
11. **A skipped gate removes the wait, not the work.** The agent selects its recommended option for each open decision. The spec, the body of the pull request and the report show these decisions, because the user sees them there first.
12. **The other stops stay when gates are skipped.** An ADR, the size limit, a public API break and the scope need the user in each run. A new decision inside the scope does not stop a run without gate 1. A decision that the user approved still does.

## Out of scope

- A skip that is the default for a user or an issue → not planned
- A merge by `/dev` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `/dev` says what to do after a failed push, a failed `gh pr create` and a failed CI check. | The section "Failures" has a row for each. | The section "Failures" has rows for the three commands. For HTTP 502, a rejected push, a login error, a failed test and ECONNRESET, the plans had the correct action. |
| `/dev` says to wait for the CI checks before the report. | The step before the report says it. | Step 13. The plans waited for the checks and for `MERGEABLE`, and then reported. |
| `/dev` says which steps a later push repeats. | The section "After each later push" has the list. | The section has six steps. The plans for a small rename and a CI fix used all six. |
| The link to the spec works after the merge. | Read the spec of #56 at the SHA of its deleted branch. | The branch gives HTTP 404. `gh api "repos/{owner}/{repo}/contents/docs/specs/20261225-48-show-each-pull-request.md?ref=da64078…"` still gives the file. |
| `/dev` waits at both gates by default. It can skip one gate or both when the user says so, and the other stops stay. | A new subagent writes a plan for a request with both gates skipped, for one with gate 1 skipped, and for one without these words. | `/dev #70` and "quickly please": two waits. "Skip gate 1": a wait only at gate 2. "Without any gates": no wait. An API break, a new ADR and an open blocker still stopped. |
| A new subagent writes a correct plan for each of these cases. | New subagents get each case and write a plan, without doing the work. | Three new subagents planned 29 cases, all correctly. The first two found unclear lines and one contradiction with this spec. After the correction, the third found no contradiction. |
