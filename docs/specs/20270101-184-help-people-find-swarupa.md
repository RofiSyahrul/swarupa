# People and coding agents find Swarupa, and know how to use it

**Status:** implemented. **Issue:** #184
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md), [0012](../adr/0012-docs-in-markdown.md)

A search for "custom elements" or "signals" does not find Swarupa, and no page says how to use it with a coding agent. The packages get keywords and a new tagline. The landing page says why to use Swarupa, and a new page sets up an agent.

## Decisions

### Tagline

1. **The tagline is "Tiny custom elements with signals, for HTML from any server."** It has the words that people search for.
2. **Only the root README and the README of `swarupa` get the tagline.** The other two packages are not custom elements, so it is not true for them.
3. **The site reads the tagline from one constant, and a test compares the other places with it.** These are the description of `swarupa`, the two READMEs and the source of the preview image.
4. **The title of the landing page is "Swarupa: tiny custom elements with signals, for HTML from any server".** The summary of `llms.txt` starts with the tagline, and keeps its facts about the size, the templates and the virtual DOM.
5. **The preview image keeps its logo, font, text size and position.** Only the words change.

### Landing page

6. **The tagline is the first paragraph below the heading. A quieter one follows: "Your server renders the page. Swarupa adds only the behavior."** The size moves to "Why Swarupa". The description for search engines keeps the full sentence.
7. **Each point of "Why Swarupa" has one link to its proof:**
   - Any server: `/start/getting-started#with-a-cdn`, one plain HTML file without a build.
   - Under 5 KB, without dependencies: `scripts/size-check/` on GitHub, which fails at the limit. ADR 0008 has only the promise.
   - Ready for tools and coding agents: `/start/ai-agents`.
   - Honest numbers: `/more/benchmarks`, with the losses first.

### Page for agents

8. **The page "Use Swarupa with an AI agent" is at `/start/ai-agents`, after "Getting started".** A person sets up the agent one time, before the first component.
9. **The person gives the agent `https://swarupa.dev/llms.txt`.** It has 7 KB, and links to the Markdown of each page. `llms-full.txt` has 260 KB, so the page names it only for a tool that cannot open links.
10. **A new agent proves the page, in an empty folder outside the repo.** It gets only the address of the page on a local build, and can open only the pages that it links to. It installs the packages from npm. It builds a ticket picker: buttons for more and less, a limit from the HTML, and a total price. The three lint rules, its own tests, and tests that it does not see must pass.
11. **After a failure that the page causes, the page changes and a different new agent tries again.** The pull request reports each run.

### Sequence

12. **The pull request does not close the issue.** After the merge, the agent changes the topics and the description on GitHub with the user's yes, and the maintainer uploads the preview image. Then the issue closes.
13. **`/release site` comes before the next npm release.** The new README of `swarupa` links to the new page.
14. **The three packages get one `patch` changeset in a new file.** It works before and after the merge of the version pull request #188.

The user approved all decisions.

## Design

```
apps/docs/src/lib/tagline.ts            the constant, and its test next to it
apps/docs/src/features/landing/         the title, the first paragraphs and "Why Swarupa"
apps/docs/src/features/docs/llms.ts     the summary
docs/site/start/ai-agents.md            the new page, with order 20
docs/brand/social-preview.{svg,png}     the new words
packages/*/package.json                 the keywords, and the description of `swarupa`
```

The new page has four parts: the address for the agent, the text for `AGENTS.md`, the lint rules and the tests. The text for `AGENTS.md` has the address, the rules that an agent breaks most easily, and the commands to run. The pages "Lint rules" and "Tests" keep the details.

## Out of scope

- Guides for PHP, Rails and Django → #157
- Google Search Console → #185
- An agent skill that people can install. The maintainer thinks about it again after 1.0, if the test with a new agent shows a need → not planned
- `<meta name="keywords">`, because Google ignores it → not planned
- The words "tiny UI framework" in `AGENTS.md` of this repo → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The three packages have the keywords of the issue. | Read `package.json` in each packed package, and compare it with the lists of the issue. | The `package.json` in each of the three packed packages has the list of the issue. `pnpm test:package`: 37 passed. |
| The GitHub repo has the keywords of `swarupa` and `llms-txt` as topics. | After the merge: `gh repo view --json repositoryTopics`. | **Not verified before the merge.** |
| The tagline is in each place of the issue. | `tagline.test.ts` for the npm description, the READMEs and the source of the image. `llms.test.ts` for `llms.txt`. Browser test for the title. Look at the PNG. After the merge: `gh repo view --json description`, and the image in the settings of GitHub. | `tagline.test.ts` and `llms.test.ts` pass. With other words in the README, the first one failed. `landing.test.ts`: "the title and the first line below the heading have the tagline". The PNG has the new words. With the old words, the same drawing code gave the old image. **Not verified before the merge:** the description and the image on GitHub. |
| The large heading stays, and the first line below it is the tagline. | Browser test. | `landing.test.ts`: the same test, in the three browsers. It failed before the change. |
| "Why Swarupa" is before the list of functions, with four points and their links. | Browser test: the sequence of the headings, and the address of each link. Each address opens. | `landing.test.ts`: ""Why Swarupa" is before the functions, and each point links to its proof". It failed before the change. `pages.test.ts` opens each address of the site. The folder on GitHub exists on `main`. |
| "When to use something else" stays. | The browser tests of this section pass without a change. | `landing.test.ts`: the older tests pass without a change. |
| The page "Use Swarupa with an AI agent" has the address, the lint rules and the text for `AGENTS.md`. | Browser test: the page, its Markdown and its entry in `llms.txt`. Do its steps in a new project. | `pages.test.ts` and `text-files.test.ts` pass for the page, its Markdown and `llms.txt`. Three new agents did its steps in empty folders. Screenshots at 390 and 1,440 pixels, in light and dark, are correct. |
| The landing page and the README of `swarupa` link to this page. | Browser test for the landing page. `docs-check` for the README. | `landing.test.ts`, and `docs-check` for the README. |
| A new agent builds a component with only this page. | Decision 10: the output of the lint rules, of its tests and of the tests that it does not see. | Three new agents, and each one passed at its first try. In each folder, `npm run lint` and the 7 tests of the agent passed, and also 6 tests that it did not see. A script with mistakes got an error from each of the three rules. The transcripts have only permitted pages. After the first and the second run, the page became clearer. The third run used the final text. |

The full run in Chromium, Firefox and WebKit had 2,484 passed and 3 skipped. The size of `swarupa` stays at 5,115 bytes.
