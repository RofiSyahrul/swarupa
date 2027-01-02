# `/dev` fixes a small related problem in the same pull request

**Status:** planned. **Issue:** #208

An agent that runs `/dev` had to file an issue for each problem outside its issue, also for a change of two lines with the same cause. The user then needed a second run of `/dev`. Now the agent fixes such a problem in the same pull request, if three conditions are true.

## Decisions

1. **The agent fixes a related problem in the same pull request if three conditions are true.** It has the same cause as the issue. It is in a file that the pull request already changes. Its fix needs no new decision.
2. **Only the problem must be in such a file.** The fix can change other files, such as a test or a page of the documentation.
3. **The fix needs no approval of the user, also after gate 2.** The three conditions replace the approval, and the user reads about the fix before the merge. The other stops stay.
4. **The agent files an issue if one condition is not true, or if it is not sure.** This is the same as before.
5. **The rule is only for a problem without an issue.** The issue of a known problem can have criteria that the user did not approve for this work. Two issues share a pull request only when one change completes them together, as before.
6. **The spec names the problem in a row of "Checks".** The fix then has a check and evidence, as each criterion has. The report names the problem too.
7. **Step 9 has the conditions, and the other places point to it.** A later change of the conditions is then in one place.
8. **The description of `/manage-issues` excludes a problem that `/dev` fixes in the same pull request.** An agent reads this description in each session, and the old text contradicted decision 1.

## Out of scope

- A limit for the number of lines or files of the fix → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Step 9 of `/dev` has the three conditions, and says where the agent names the problem. | Read step 9 and step 14. | |
| "Stops" has the same exception, so the two rules do not contradict each other. | Read "Stops". It points to step 9. | |
| No other skill or agent file contradicts the new rule. | Search `.claude/`, `AGENTS.md`, `CONTRIBUTING.md` and `docs/agents/` for rules about issues, scope and "Checks". A new subagent looks for contradictions too. | |
| A new subagent plans to fix a problem that meets the three conditions in the same pull request. | A new subagent plans two cases, without doing the work. In one of them, the fix also changes a file outside the diff. | |
| A new subagent plans to file an issue for a problem that does not meet one of the conditions. | The same subagent plans one case for each condition that is not true, and one for a problem that has an issue already. It does not know the expected answers. | |
