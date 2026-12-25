# An HTML page

A page is one HTML file that a reader understands without the conversation.

## Content

- **Title:** the main point as a sentence, for example "`bindInput()` keeps an input and a signal equal". One short paragraph then says what it means for the reader.
- **Sections:** 2 to 5. Each has one visual and a few sentences, with real names and numbers.
- **Limits:** the end of the page says what is not done, not checked or not measured.
- **For a pull request:** the section "Where to look before you merge" comes before the limits. It has each important file with one question that the reviewer must answer. This section and the limits do not count as one of the 2 to 5.
- **Links to files:** use the full SHA of a commit that is on GitHub, `https://github.com/<owner>/<repo>/blob/<sha>/<path>`. GitHub deletes the branch after the merge.
- **Private data:** the page has none, as "Public repo" in [`AGENTS.md`](../../../AGENTS.md) says. This includes the paths of the computer.

Write the text as "Writing" in [`coding-standards.md`](../../../docs/coding-standards.md) says.

## Look

- The colors, fonts and distances are the variables in [`tokens.css`](../../../docs/design/tokens.css). [`brand.md`](../../../docs/brand.md) has their rules. Set the font and the background of `body` yourself, because `tokens.css` has only variables.
- The page works in light and dark, at 390 and 1440 px. A wide table or code block scrolls in its own box.
- All styles, images and scripts are in the file. Draw with HTML, CSS and inline SVG.

## Name

The name is `<YYYYMMDD>-<issue>-<slug>.html`, or `<YYYYMMDD>-<slug>.html` without an issue. The slug has 2 to 5 words. In `/dev`, use the name of the spec.

The same topic replaces its page. Outside `/dev`, look in `.scratch/show-this/` of the main worktree for a page with the same slug. If there is one, keep its name, also when its date is older.

## Steps

1. **Write the source** to `.scratch/show-this/source/<name>.html` in the main worktree. This is the first path of `git worktree list`. Put these lines in the `<head>`. The script replaces the second one with the variables and the fonts.

   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1">
   <link rel="stylesheet" href="tokens.css">
   ```

2. **Build the page** from the root of your worktree. The script needs Chromium from `pnpm exec playwright install chromium`.

   ```sh
   node .claude/skills/show-this/build-page/main.ts <path of the source>
   ```

   The script looks for a request to the network, an error and horizontal scrolling. If there is none, it writes the page and four screenshots to `.scratch/show-this/` of the main worktree, and prints their paths. After a failure, it writes only the screenshots. *Done when:* it prints `✓` and the path of the page.
3. **Look at the four screenshots.** Search for text that is cut or too small, parts on top of each other, and weak contrast. Correct the source. Then do step 2 again. *Done when:* all four are correct.
4. **Compare each number, name and link** with the code or the output of a command. After a correction, do steps 2 and 3 again.
5. **Give the page.** For a question of the user, run `open <path>`. Then give the path in the chat. For another skill, give the path to that skill. Only `/dev` publishes a page.
