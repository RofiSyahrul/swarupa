# Specs

A spec is the record of the decisions of one issue, in [`docs/specs/`](../specs/). It is the only place for these decisions. The issue links to it. Later work cites a decision by its number.

## Life of a spec

1. `/dev` writes the spec after the user approves the decisions. Its status is `planned`. The user approves the spec before the build starts. The user can skip these approvals for one run of `/dev`. The spec then says so.
2. A decision can change during the build, with the user's approval. If the user skipped gate 1, only a decision that the user approved needs this. Edit it, and say what changed. Keep the number of each decision.
3. After the verification, `/dev` writes the evidence in "Checks" and sets the status to `implemented`.
4. After the merge, the spec is history. A later change gets a new spec.

## Rules

`pnpm lint` checks the name, the sections, the owners and the links.

- **Name:** `YYYYMMDD-<issue>-<words>.md`, with the date when you write the spec, for example `20270104-8-add-bind.md`. Use 2 to 5 words, because the page of the pull request has the same name. For two issues: `20270104-8-9-<words>.md`. Two specs cannot have the same issue.
- **Decisions:** a numbered list. Include a choice that later work must respect. Leave out what the code shows clearly.
- **Out of scope:** each item ends with its owner: `→ #<issue>` or `→ not planned`.
- **Checks:** one row for each acceptance criterion of the issue, and one for each related problem that the pull request also fixes. Step 9 of [`/dev`](../../.claude/skills/dev/SKILL.md) says which problems these are.
- **Supersedes:** a new spec can replace a decision of an older one. Then add this line at the top of the older spec: `> **Superseded in part by [#<issue>](./<file>.md):** decision <n> (<what changed>).`

Keep a spec near 50 lines. A decision that stays true for the full repo is an ADR ([`domain.md`](domain.md)).

## Template

```markdown
# <What a user can do now>

**Status:** planned. **Issue:** #<n>
**ADRs:** [<number>](../adr/<file>.md)
**Supersedes:** [<older spec>](./<file>.md) decision <n>

<The problem and the result, in two or three sentences.>

## Decisions

1. **<The choice, as one sentence.>** <The reason, as one sentence.>

## Design

<Only if the approach is not clear from the decisions: the API with a code sample, or the steps.>

## Out of scope

- <Work that this issue does not do> → #<n>
- <Work that nobody will do> → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| <criterion> | <test name, or the manual step and what to expect> | <empty until verified> |
```

Remove the lines "ADRs" and "Supersedes" when they are empty.
