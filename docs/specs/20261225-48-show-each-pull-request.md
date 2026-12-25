# Each pull request of `/dev` has one visual page

**Status:** planned. **Issue:** #48

A review of a large pull request from its diff and its text takes a long time. The new skill `show-this` explains a topic with visuals. `/dev` uses it to make a page for each pull request, and publishes the page on GitHub.

## Decisions

1. **The skill selects the smallest form.** A quick question gets a visual in the chat. `/dev` and a request for a page always get an HTML page.
2. **The rules for a page are in `page.md`, not in `SKILL.md`.** An agent that answers in the chat does not need them.
3. **The skill credits `humanlayer/skills`, and has their MIT notice in `LICENSE` next to it.** The idea and the chat forms come from there.
4. **A script in the skill folder builds the page.** It puts `tokens.css` and the fonts in the file, because an agent cannot type 110 KB of font data.
5. **The script fails for a page that breaks a rule that a browser can see.** These are: a request to the network, an error in the page, and horizontal scrolling. It makes four screenshots: 390 and 1440 px, in light and dark.
6. **The script writes the page to `.scratch/show-this/` of the main worktree.** A deleted worktree thus does not delete its page. The source of the page is in `source/`, and the screenshots are in `screenshots/`.
7. **The script checks the filename.** It is `<YYYYMMDD>-<issue>-<slug>.html`, or `<YYYYMMDD>-<slug>.html` without an issue. The slug has 2 to 5 words. In `/dev`, the name of the page is the name of the spec.
8. **The same topic keeps its file and its first date.** The agent looks for a file with the same slug before it makes a new one.
9. **A page links to files with the full commit SHA.** GitHub deletes the branch after the merge, and a link to the branch then breaks.
10. **`show-this` makes the local page, and only `/dev` publishes it.** A page for a question stays on the computer.
11. **`/dev` publishes again after each push, also when the page did not change.** The default list of `gh pr-artifact` shows only the pages of the newest commit.
12. **A missing `gh pr-artifact` is the same as a failed upload.** `/dev` continues. The report has the failure, the path of the file and the command that installs the extension.
13. **`/dev` assigns the pull request to the person who runs it.** Some pull requests had no assignee before.

## Design

The files are in `.claude/skills/show-this/`:

```text
SKILL.md                 # when to use it, the forms, the credit
page.md                  # the rules and the steps for a page
LICENSE                  # the MIT notice of humanlayer/skills
build-page/
├── main.ts              # node .claude/skills/show-this/build-page/main.ts <source.html>
├── rules.ts             # the filename, the main worktree, the brand in the page
└── rules.test.ts        # runs in `pnpm test`
```

The source has `<link rel="stylesheet" href="tokens.css">`, and the script replaces this line. The script uses the Chromium of Playwright.

In `/dev`, the page is a new step between "Complete the spec" and "Open the pull request". Publishing is a new step after the pull request is open.

## Out of scope

- A check that a page has nothing private, because only a reader can judge this → not planned
- A page for the pull requests that are already merged → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `show-this` exists, and an agent can start it. The description says when. | A new subagent gets a question, and selects the skill from its description. | |
| It credits `humanlayer/skills`, and has their MIT notice. | `LICENSE` is equal to the file in their repo. `SKILL.md` links to the repo. | |
| It selects the smallest form. `/dev` and a request for a page get an HTML page. | The plans of the two subagents: a page for `/dev`, a visual in the chat for a quick question. | |
| A page goes to `.scratch/show-this/` of the main worktree. | `rules.test.ts` finds the main worktree. The page of this pull request comes from another worktree, and is there. | |
| The filename has the correct form, and the same topic replaces its file. | `rules.test.ts` accepts correct names and rejects incorrect ones. A second build replaces the first file. | |
| The skill has the rules for a page. | `page.md` has each rule of the issue. The page of this pull request follows them. By hand: the script rejects a page with a network request, an error or horizontal scrolling. | |
| `/dev` makes the page after the spec and before the pull request. | The plan of the `/dev` subagent has this sequence. | |
| `/dev` publishes the page, and adds the link to the body. | The body of this pull request has a link that opens the page. | |
| `/dev` publishes again after each push, with the same name. | After a second push, `gh pr-artifact list` shows the same page with the new commit. | |
| `/dev` does this for each pull request, unless the user says to skip it. | The plan of the `/dev` subagent, and the text of the step. | |
| `/dev` assigns the pull request with `--assignee @me`. | This pull request has its assignee. | |
| After a failed upload, `/dev` continues, and reports the failure and the path. | The subagent gets a failed upload in its request, and its plan continues. | |
| Two new subagents write correct plans: one from a `/dev` request, one from a question. | Both plans have the correct steps, files and stops. | |
