---
name: manage-issues
description: Create or update GitHub issues in this repo. Use when work finds a bug, an idea or a follow-up that the current issue does not cover (but not for a related problem that `/dev` fixes in the same pull request), when the user asks for an issue, or when the scope, blockers or milestone of an issue change.
---

# Manage issues

[`issue-tracker.md`](../../../docs/agents/issue-tracker.md) has the commands. [`triage-labels.md`](../../../docs/agents/triage-labels.md) has the labels.

If the problem is a security problem, stop here. Tell the user in the chat only.

## Create

1. **Search** open and closed issues for the same subject: `gh issue list --state all --search "<words>"`. If one exists, update it. If it is closed as `wontfix`, tell the user and do not create a new one.
2. **Write the body** to a file in `.scratch/`, as "Body" says. Describe the behavior, not the code change. A reader without this conversation must understand it.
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

## Body

The body of a new issue has the fields of an issue form, then the sections that `/dev` needs.

1. Read the form in [`.github/ISSUE_TEMPLATE/`](../../../.github/ISSUE_TEMPLATE/):

   | The issue | Form | Category label |
   |---|---|---|
   | Something is broken, also in a tool, a test or a benchmark | `bug.yml` | `bug` |
   | A text or an example on the site is wrong or not clear | `documentation.yml` | `bug` if it is wrong, `enhancement` if it is not clear |
   | All other work, also new documentation | `idea.yml` | `enhancement` |

2. Write each field as a `##` heading with its `label`, in the order of the form. Its `description` says what the text contains. Fill in each required field, because `gh` does not check them. If you cannot find a fact, write "Not known" and what is missing. Leave out an optional field that is empty.
3. Add these sections after the fields:

```markdown
## Acceptance criteria

- [ ] <A result that a test or a person can check>

## Notes

<Decisions that exist already, with links to ADRs and specs. Found during #<n>.>
```

Leave out "Notes" when it is empty.

*Done when:* each required field of the form has its heading and text, and the body has at least one acceptance criterion.
