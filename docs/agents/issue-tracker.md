# Issue tracker: GitHub

The issues of this repo are GitHub Issues. Use the `gh` CLI. A spec is a file in `docs/specs/`, not an issue.

## Operations

- **Read:** `gh issue view <n> --comments`
- **List:** `gh issue list --state open --json number,title,labels,milestone`
- **Create:** `gh issue create --title "…" --body-file <file> --label <category> --label <state> --milestone "…"`
- **Edit:** `gh issue edit <n> --body-file <file>`, `--add-label`, `--remove-label`, `--milestone`
- **Comment:** `gh issue comment <n> --body-file <file>`
- **Close:** `gh issue close <n> --comment "…"`. A merged pull request with `Closes #<n>` closes its issue.

## Blockers

Use the issue dependencies of GitHub. The API needs the database id of the blocker, not its number:

```sh
id=$(gh api "repos/{owner}/{repo}/issues/<blocker>" --jq .id)
gh api --method POST "repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by" -F issue_id="$id"
```

- **Read the blockers:** `gh api "repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by" --jq '.[] | "#\(.number) \(.state)"'`
- An issue is unblocked when all its blockers are closed.

## Sub-issues

`gh api --method POST "repos/{owner}/{repo}/issues/<parent>/sub_issues" -F sub_issue_id=<database id of the child>`

## Pull requests as a triage surface

**PRs as a request surface: no.** `/triage` reads this line.

## Words of other skills

- "Publish to the issue tracker" or "file a ticket": use `/manage-issues`.
- "Fetch the ticket": `gh issue view <n> --comments`.
- "Publish the spec": write the file as [`specs.md`](specs.md) says.
