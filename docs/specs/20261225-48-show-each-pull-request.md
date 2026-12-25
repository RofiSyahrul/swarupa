# Each pull request of `/dev` has one visual page

**Status:** implemented. **Issue:** #48

A review of a large pull request from its diff and its text takes a long time. The new skill `show-this` explains a topic with visuals. `/dev` uses it to make a page for each pull request, and publishes the page on GitHub.

## Decisions

1. **The skill selects the smallest form.** A quick question gets a visual in the chat. `/dev` and a request for a page always get an HTML page.
2. **The rules for a page are in `page.md`, not in `SKILL.md`.** An agent that answers in the chat does not need them.
3. **The skill credits `humanlayer/skills`, and has their MIT notice in `LICENSE` next to it.** The idea and the chat forms come from there.
4. **A script in the skill folder builds the page.** It puts `tokens.css` and the fonts in the file, because an agent cannot type 110 KB of font data.
5. **The script fails for a page that breaks a rule that a browser can see.** These are: a request to the network, an error in the page, and horizontal scrolling. It does not find a request that starts seconds after the load. It makes four screenshots: 390 and 1440 px, in light and dark.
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
- The older gaps of `/dev`, such as a failed push or a failed CI check → #55

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `show-this` exists, and an agent can start it. The description says when. | A new subagent gets a question, and selects the skill from its description. | A new subagent got "Can you show me what happens between a change of a signal and the run of an effect?" It selected `show-this`, because the user says "show me". |
| It credits `humanlayer/skills`, and has their MIT notice. | `LICENSE` is equal to the file in their repo. `SKILL.md` links to the repo. | `LICENSE` comes from the GitHub API, and the review compared it: no difference. `SKILL.md` has the section "Credit". |
| It selects the smallest form. `/dev` and a request for a page get an HTML page. | The plans of the two subagents: a page for `/dev`, a visual in the chat for a quick question. | `/dev`: a page. The quick question: a call tree in the chat, and no file. A comparison "that I can keep open next to my editor": a page. |
| A page goes to `.scratch/show-this/` of the main worktree. | `rules.test.ts` finds the main worktree. The page of this pull request comes from another worktree, and is there. | `rules.test.ts`: "the main worktree is the first one, also when its path has a space". By hand: the script in this worktree wrote its pages to the main one, and refused a source in `/tmp`. |
| The filename has the correct form, and the same topic replaces its file. | `rules.test.ts` accepts correct names and rejects incorrect ones. A second build replaces the first file. | `rules.test.ts`: "a page name has a date, an optional issue, and 2 to 5 words". By hand: the script refused `bad.html`, and a second build replaced the page. |
| The skill has the rules for a page. | `page.md` has each rule of the issue. The page of this pull request follows them. By hand: the script rejects a page with a network request, an error or horizontal scrolling. | The script rejected pages with an image from the network, a late image, a WebSocket, an error, a box of 900 px, and no viewport tag. It accepted a correct page. |
| `/dev` makes the page after the spec and before the pull request. | The plan of the `/dev` subagent has this sequence. | The plan: check the spec, push, make the page, `gh pr create`, publish, report. |
| `/dev` publishes the page, and adds the link to the body. | The body of this pull request has a link that opens the page. | [The page](https://github.com/RofiSyahrul/swarupa/pull/56/artifacts/1), with its link in the body of [#56](https://github.com/RofiSyahrul/swarupa/pull/56). |
| `/dev` publishes again after each push, with the same name. | After a second push, `gh pr-artifact list` shows the same page with the new commit. | The first version belongs to `97ff01f`. The push of this evidence made a second version of artifact 1, and not a second page. |
| `/dev` does this for each pull request, unless the user says to skip it. | The plan of the `/dev` subagent, and the text of the step. | "Make and publish the page (steps 10 and 12) for each pull request, unless the user says to skip it." The plan had the page without a question to the user. |
| `/dev` assigns the pull request with `--assignee @me`. | This pull request has its assignee. | `gh pr view 56 --json assignees` gives the person who ran `/dev`. |
| After a failed upload, `/dev` continues, and reports the failure and the path. | The subagent gets a failed upload in its request, and its plan continues. | After "HTTP 502", the plan continued to the CI checks and the report, with the error and the path of the file. |
| Two new subagents write correct plans: one from a `/dev` request, one from a question. | Both plans have the correct steps, files and stops. | Both plans are correct. They found unclear text in `page.md`, which is corrected, and older gaps in `/dev`, which are in #55. |
