---
name: manage-issues
description: Create or update GitHub issues in this repo. Use when work finds a bug, an idea or a follow-up that the current issue does not cover, when the user asks for an issue, or when the scope, blockers or milestone of an issue change.
---

# Manage issues

[`issue-tracker.md`](../../../docs/agents/issue-tracker.md) has the commands. [`triage-labels.md`](../../../docs/agents/triage-labels.md) has the labels.

If the problem is a security problem, stop here. Tell the user in the chat only.

## Create

1. **Search** open and closed issues for the same subject: `gh issue list --state all --search "<words>"`. If one exists, update it. If it is closed as `wontfix`, tell the user and do not create a new one.
2. **Write the body** from the template to a file in `.scratch/`. Describe the behavior, not the code change. A reader without this conversation must understand it.
3. **Create the issue** with one category label and one state label. The state is `needs-triage`, unless the user approved the complete issue as ready. Set the milestone only if the work is necessary for it.
4. **Add the blockers** as issue dependencies.
5. **Add the issue to the project** with the status that "Project" in `issue-tracker.md` gives.
6. **Give the number and the link** to the user or to the calling skill.

An issue that an agent finds during `/dev` needs no approval before step 3. The label `needs-triage` keeps it out of the work until the user reads it.

One issue is one pull request. If the work is larger, tell the user to run `/to-tickets`.

## Update

1. Read the issue and its comments first.
2. Edit the body when the scope or a criterion changes. Add a comment that says what changed and why.
3. Keep the text that other people wrote. Add your text in a comment.
4. If the labels or the blockers changed, correct the status in the project. Add the issue to the project if it is not there.
5. If a spec with the status `planned` exists for the issue, tell the user that it can be old.

## Template

```markdown
## Problem

<Who has the problem, and what happens now. For a bug: the steps, the result and the expected result.>

## Result

<What a user can do after this work.>

## Acceptance criteria

- [ ] <A result that a test or a person can check>

## Notes

<Decisions that exist already, with links to ADRs and specs. Found during #<n>.>
```

Leave out "Notes" when it is empty.
