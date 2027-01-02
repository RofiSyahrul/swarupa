---
name: dev
description: Take one or more GitHub issues from decisions to an open pull request.
argument-hint: "#<issue> [#<issue> …] [skip gates | skip gate 1 | skip gate 2]"
disable-model-invocation: true
---

# Dev

`/dev #12` makes one pull request for one issue. Two or more issues share a pull request only when one change completes them together.

The skills that these steps load can be missing on a computer. Then do the step without the skill, and say so in the report.

If there is no issue number, stop. Tell the user to create the issue first, with `/manage-issues` or `/to-tickets`.

## Gates

By default, wait at both gates. Skip a gate only when the user says so in this run:

- "Skip gate 2" or "skip the approval of the spec" skips only that gate.
- "Skip gates" or "without any gates" skips both.
- If you are not sure which gates the user means, wait at the gate.

A skipped gate removes the wait, and not the work:

- **Gate 1:** do not load `grilling`, and do not ask the user about an open decision. Use the option that you recommend. List the decisions in the chat, and continue. Do the same for a new decision during the build, and correct the spec. A decision that the user approved, also at gate 2, still needs the user before it changes.
- **Gate 2:** commit the spec, and continue. A new ADR still needs the approval of the user, also during the build. Wait for it before you commit the ADR.

The spec says which gates the user skipped, and which decisions the user did not approve. "Start" and "Stops" still apply.

## Start

1. **Read the issue** and its comments, as [`issue-tracker.md`](../../../docs/agents/issue-tracker.md) says. Stop and ask the user if one of these is true:
   - the issue is closed, or a blocker is open;
   - its state label is not `ready-for-agent`. For `ready-for-human`, ask which part the user does, and continue with the rest.
2. **Make the branch** from the newest `origin/main`: `<issue>-<words>`. If the tree has other changes, stop and ask. Then set the status of each issue to In Progress, as "Project" in [`issue-tracker.md`](../../../docs/agents/issue-tracker.md) says.
3. **Read the context:** `GLOSSARY.md`, `docs/coding-standards.md`, the ADRs and specs of the area, and the code. Find each fact yourself. *Done when:* only decisions are open.

## Decide

4. **Grill.** Load `grilling` when the issue has an open decision: two possible readings, a criterion that no check can prove, or a conflict with an ADR. Load `domain-modeling` when the change needs a new word. If nothing is open, list the decisions that you will use.
   **Gate 1:** wait for the user's approval of the decisions.
5. **Write the spec** as [`specs.md`](../../../docs/agents/specs.md) says, with the status `planned`. Each acceptance criterion has a check. Write an ADR too if a decision meets the three tests in [`domain.md`](../../../docs/agents/domain.md).
   **Gate 2:** wait for the user's approval of the spec. Then commit it.

After gate 2, continue to the report without more approvals. The sections "Gates" and "Stops" have the exceptions.

## Build

6. **Build test-first.** Load `tdd`. For agent files, load `writing-for-agents`. Make one commit for each logical change. For a problem that the issue does not cover, read step 9. *Done when:* each criterion that a test can prove has a green test, and `pnpm check` passes.
7. **Review.** A change that a user of the packages can notice needs a changeset. Write the file as [`.changeset/README.md`](../../../.changeset/README.md) says, because `pnpm changeset` asks questions in a terminal. Run `code-review` at the `high` level on the diff against `origin/main`. Then give a new subagent only the spec, `docs/coding-standards.md` and the diff. Ask it which line breaks a decision or a rule. *Done when:* each finding is fixed, or has a reason in the pull request.

## Verify

8. **Run `/verify`.** It comes after the review, so that it also covers the fixes. If you change code after this step, run it again. *Done when:* each row of "Checks" in the spec has evidence.
9. **Complete the spec.** Each problem or idea that this issue does not cover has its own issue, and "Out of scope" has its number. File it with `/manage-issues` when you find it.

   A **related problem** is the exception. Before you file an issue, search for one. If there is none, and all of these are true, it is a related problem:
   - It has the same cause as the issue.
   - It is in a file that the pull request already changes. Its fix can change other files.
   - Its fix needs no new decision.

   Fix a related problem in the same pull request when you find it, without an approval. Do steps 6 to 8 for the fix too. Add a row for it to "Checks" in the spec, and name it in the report. If you are not sure, file an issue.

   A security problem is never a related problem. Tell the user about it only in the chat.

   Set the status to `implemented`. Run `pnpm check` and commit.

## Pull request

Make and publish the page (steps 10 and 12) for each pull request, unless the user says to skip it.

10. **Make the page.** Push the branch first, because the page has links to its commit. Load `show-this` for an HTML page about the pull request. Its name is the name of the spec. *Done when:* you looked at the screenshots, and they are correct.
11. **Open the pull request.** Run `gh pr create --assignee @me`. This assigns it to the person who runs `/dev`. The title is a Conventional Commit. The body has:
    - `Closes #<n>` for each issue;
    - what changes for a user of the library;
    - a link to the spec with the full commit SHA, `https://github.com/<owner>/<repo>/blob/<sha>/docs/specs/<file>.md`. GitHub deletes the branch after the merge;
    - each decision that the user did not approve, if the user skipped a gate;
    - the evidence from `/verify`;
    - the review findings that you did not fix, with the reasons.

    Then set the status of each issue to In Review.
12. **Publish the page:** `gh pr-artifact publish <pull request> <path of the page>`. Add the line `Visual summary: [the changes on one page](<link>)` to the body, below the link to the spec. If this fails, continue. The report then has the failure and the path of the local file. If the extension is missing, it also has `gh extension install github/gh-pr-artifact`.
13. **Wait for the CI checks:** `gh pr checks <pull request> --watch`, or the tool of your environment that watches a pull request. GitHub needs some seconds to start them, so "no checks reported" is normal at first. Then run `gh pr view <pull request> --json mergeable`. For a failed check or a conflict, read "Failures". *Done when:* each check of the newest commit passes, and `mergeable` is `MERGEABLE`. While it is `UNKNOWN`, GitHub calculates it: ask again.
14. **Report** in the chat: the pull request, the link to the page, the result of the CI checks, each decision that changed or that the user did not approve, each related problem that you fixed, and each new issue. The user merges.

## After each later push

This applies to each push after step 11: a fix for a CI check, a merge of `origin/main`, or a comment from the user.

1. **Before the push,** do steps 7 to 9 again. Review only your new changes. For a merge of `origin/main`, these are the corrected conflicts. If only text in `docs/specs/` changed, run only `pnpm check`.
2. **Push.**
3. **Correct the body.** Update the commit SHA in the link to the spec, and each part of step 11 that changed. Evidence that exists only after the push, such as a green CI run, goes only in the body.
4. **Build the page again.** Update the commit SHA in the links of its source. Correct the source if the change makes it wrong.
5. **Publish the page again** with the same filename, also when it did not change. A page belongs to one commit, and GitHub lists only the pages of the newest one. For a failure, do as step 12 says.
6. **Do steps 13 and 14 again.** The new report says what changed after the last one.

If the user said to skip the page, skip 4 and 5.

## Failures

Read the full error first. "Try again" means two more times, with a short wait. Then stop.

| Failure | Cause | Action |
|---|---|---|
| `git push`, `gh pr create` or another command that uses GitHub | The network, or an error of the GitHub server | Try again. |
| The same commands | A login or a permission | Stop. |
| `git push` | The branch on GitHub has commits that you do not have | Run `git fetch`, and look at them. Stop, and tell the user who made them. Do not force the push. |
| `gh pr create` | Each cause | Before you try again, run `gh pr view`. If the pull request exists, correct its title, body and assignee, and continue. |
| A status in the project | Each cause | Continue. The report names the issue and the status that it needs. |
| A CI check | Your change, or a cause that you do not know | Read the log: `gh run view <run> --log-failed`. See the failure on your computer if you can. Correct it, and do "After each later push". |
| A CI check | The log shows a cause outside the repo, such as the network or the runner | Run it again one time: `gh run rerun <run> --failed`. Then do step 13 again. If it fails again, stop. |
| A CI check | The same check fails on `main` without your change, and this is not a related problem (step 9) | File an issue with `/manage-issues`, unless one exists. Then stop. |
| No CI checks after one minute, or `mergeable` is `CONFLICTING` | The pull request has a conflict with `main` | Run `git fetch origin`, and merge `origin/main` into the branch. Correct the conflicts. Do "After each later push". |
| No CI checks after one minute | `mergeable` is `MERGEABLE` | Look at `gh run list --branch <branch>` and the status of GitHub. If no run starts in ten minutes, stop. |

## Stops

Stop at each step when one of these becomes true. Say what you found, give the options, and recommend one:

- a new decision is necessary for the issue, and the user did not skip gate 1;
- a decision that the user approved does not work;
- the work contradicts an ADR;
- the change goes outside the acceptance criteria, and it is not the fix of a related problem (step 9);
- the change breaks the public API, and the user did not approve the break;
- the size limit does not hold;
- the same check fails after two fixes, on your computer or in CI;
- you need a login or a fact that you cannot find.

If the pull request is open, the stop also gives its link and the state of its checks.
