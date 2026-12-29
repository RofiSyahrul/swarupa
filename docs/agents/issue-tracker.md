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

## Project

The open work is in the project [Swarupa v1.0](https://github.com/users/RofiSyahrul/projects/2). An issue in it does not always block the release of 1.0. The project of 0.1 is closed.

| Status | Meaning |
|---|---|
| Backlog | The issue is not `ready-for-agent`, or a blocker is open. |
| Todo | The issue is `ready-for-agent`, and all its blockers are closed. |
| In Progress | Someone works on it. |
| In Review | Its pull request is open. |
| Done | The issue is closed. GitHub sets this status. If you set it, GitHub closes the issue. |

Add an issue and set its status. The same commands change the status of an issue that is in the project already:

```sh
item=$(gh project item-add 2 --owner RofiSyahrul --url "https://github.com/RofiSyahrul/swarupa/issues/<n>" --format json --jq .id)
project=$(gh project view 2 --owner RofiSyahrul --format json --jq .id)
fields=$(gh project field-list 2 --owner RofiSyahrul --format json)
field=$(jq -r '.fields[] | select(.name == "Status") | .id' <<<"$fields")
option=$(jq -r '.fields[] | select(.name == "Status") | .options[] | select(.name == "Backlog") | .id' <<<"$fields")
gh project item-edit --project-id "$project" --id "$item" --field-id "$field" --single-select-option-id "$option"
```

These commands need the scope `project`. If it is missing, ask the user to run `gh auth refresh -s project`.

## Sub-issues

`gh api --method POST "repos/{owner}/{repo}/issues/<parent>/sub_issues" -F sub_issue_id=<database id of the child>`

## Pull requests as a triage surface

**PRs as a request surface: no.** `/triage` reads this line.

## Words of other skills

- "Publish to the issue tracker" or "file a ticket": use `/manage-issues`.
- "Fetch the ticket": `gh issue view <n> --comments`.
- "Publish the spec": write the file as [`specs.md`](specs.md) says.
