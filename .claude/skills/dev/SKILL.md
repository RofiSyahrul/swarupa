---
name: dev
description: Take one or more GitHub issues from decisions to an open pull request.
argument-hint: "#<issue> [#<issue> …]"
disable-model-invocation: true
---

# Dev

`/dev #12` makes one pull request for one issue. Two or more issues share a pull request only when one change completes them together.

The skills that these steps load can be missing on a computer. Then do the step without the skill, and say so in the report.

If there is no issue number, stop. Tell the user to create the issue first, with `/manage-issues` or `/to-tickets`.

## Start

1. **Read the issue** and its comments, as [`issue-tracker.md`](../../../docs/agents/issue-tracker.md) says. Stop and ask the user if one of these is true:
   - the issue is closed, or a blocker is open;
   - its state label is not `ready-for-agent`. For `ready-for-human`, ask which part the user does, and continue with the rest.
2. **Make the branch** from the newest `origin/main`: `<issue>-<words>`. If the tree has other changes, stop and ask.
3. **Read the context:** `GLOSSARY.md`, `docs/coding-standards.md`, the ADRs and specs of the area, and the code. Find each fact yourself. *Done when:* only decisions are open.

## Decide

4. **Grill.** Load `grilling` when the issue has an open decision: two possible readings, a criterion that no check can prove, or a conflict with an ADR. Load `domain-modeling` when the change needs a new word. If nothing is open, list the decisions that you will use.
   **Gate 1:** wait for the user's approval of the decisions.
5. **Write the spec** as [`specs.md`](../../../docs/agents/specs.md) says, with the status `planned`. Each acceptance criterion has a check. Write an ADR too if a decision meets the three tests in [`domain.md`](../../../docs/agents/domain.md).
   **Gate 2:** wait for the user's approval of the spec. Then commit it.

After gate 2, continue to the pull request without more approvals. The section "Stops" has the exceptions.

## Build

6. **Build test-first.** Load `tdd`. For agent files, load `writing-for-agents`. Make one commit for each logical change. *Done when:* each criterion that a test can prove has a green test, and `pnpm check` passes.
7. **Review.** A change to a published package needs a changeset (`pnpm changeset`). Run `code-review` at the `high` level on the diff against `origin/main`. Then give a new subagent only the spec, `docs/coding-standards.md` and the diff. Ask it which line breaks a decision or a rule. *Done when:* each finding is fixed, or has a reason in the pull request.

## Verify

8. **Run `/verify`.** It comes after the review, so that it also covers the fixes. If you change code after this step, run it again. *Done when:* each row of "Checks" in the spec has evidence.
9. **Complete the spec.** Each problem or idea that this issue does not cover has its own issue, and "Out of scope" has its number. File it with `/manage-issues` when you find it. Set the status to `implemented`. Run `pnpm check` and commit.

## Pull request

Make and publish the page (steps 10 and 12) for each pull request, unless the user says to skip it.

10. **Make the page.** Push the branch first, because the page has links to its commit. Load `show-this` for an HTML page about the pull request. Its name is the name of the spec. *Done when:* you looked at the screenshots, and they are correct.
11. **Open the pull request.** Run `gh pr create --assignee @me`. This assigns it to the person who runs `/dev`. The title is a Conventional Commit. The body has:
    - `Closes #<n>` for each issue;
    - what changes for a user of the library;
    - a link to the spec;
    - the evidence from `/verify`;
    - the review findings that you did not fix, with the reasons.
12. **Publish the page:** `gh pr-artifact publish <pull request> <path of the page>`. Add the line `Visual summary: [the changes on one page](<link>)` to the body, below the link to the spec. If this fails, continue. The report then has the failure and the path of the local file. If the extension is missing, it also has `gh extension install github/gh-pr-artifact`.
13. **Report** in the chat: the pull request, the link to the page, the result of the CI checks, each decision that changed, and each new issue. The user merges.

**After each later push** to the pull request:

1. Correct the source of the page if the change makes it wrong. Update the commit SHA in its links.
2. Build the page again.
3. Publish it again with the same filename, also when it did not change. A page belongs to one commit, and GitHub lists only the pages of the newest one. For a failure, do as step 12 says.

## Stops

Stop at each step when one of these becomes true. Say what you found, give the options, and recommend one:

- a new decision is necessary, or an approved decision does not work;
- the change goes outside the acceptance criteria;
- the change breaks the public API, and the spec does not say so;
- the size limit does not hold;
- the same check fails after two fixes;
- you need a login or a fact that you cannot find.
