> **Superseded in part by [#19](./20261227-19-build-the-demos.md):** decisions 3 and 9 (the main menu also has "Demos").

# A reader reaches each page and section from each scroll position

**Status:** implemented. **Issue:** #89
**ADRs:** [0012](../adr/0012-docs-in-markdown.md), [0013](../adr/0013-browser-support.md)
**Supersedes:** [#16](./20261225-16-docs-site-shell.md) decisions 10, 12 and 13, [#17](./20261226-17-running-examples.md) decision 18

The search and the menus go away when the reader scrolls, and the code samples have almost no colors. Now the header and the menus stay in reach, a navigation starts from the selected link, and the code has a color for each role. The commands have tabs for npm, pnpm and yarn.

## Decisions

### Header and menus

1. **CSS makes the header, the bar and the menus sticky.** A component adds only two states: the shadow after the reader scrolls, and the hidden header on a low screen. CSS alone cannot do this in all browsers of Baseline Widely Available.
2. **On a low screen, the header stays visible while a panel is open or while it has the focus.** The bar follows the header.
3. **On a phone, "Guide", "API" and "GitHub" are one row at the top of the menu panel.** The list of pages scrolls below this row, because a low screen has little space.
4. **One component, `panel-button`, opens both panels.** Its panel closes for a link, a click outside, Escape, and when the focus leaves it. Only one panel can thus be open. The Search button is also outside.
5. **After a click on a link to another page, the panel closes when the new page comes.** The text of the link can then still move to the title.
6. **"On this page" comes before the text in the HTML.** The bar and the page without JavaScript need this. On a wide screen, the Tab key thus reaches the list before the text.
7. **The current section is the last one with its heading above the reading line.** This line is just below the header and the bar. At the end of the page, it is the last section, or the visible section that the reader selected.
8. **A menu scrolls by itself only if its mark is outside the visible area.** The left menu else keeps its scroll position.
9. **Without JavaScript, the header is sticky and always has its thin line.** On a phone, the three main links are next to the logo. The bar has normal links to the lists: "Pages" on a phone, and "On this page" up to 1,080 pixels. The lists there are above the text and not sticky, because an open list fills the screen. In their own columns, they are sticky. Below a height of 480 pixels, the header and the bar are not sticky.

### Navigation

10. **The text of each link moves to the title, also when it has other words.** The logo is a drawing without visible text, so it does not move. The title then changes in its place.
11. **The back button prefers the link that the reader selected.** If the page does not know it, for example after a reload, it uses the first visible link to that page. The text comes before the menus.
12. **A link is visible only if the header does not cover it, and if it is in the visible part of its menu.**

### Code

13. **Shiki replaces Prism, with `@shikijs/colorized-brackets`.** A transformer of the site writes classes with the names of the roles, such as `code-keyword`. `transformerStyleToClass` makes names without a meaning, and needs a generated CSS file.
14. **A role with an existing color uses its variable:** string, variable, comment, punctuation, and the bracket without its partner. The other roles get new variables.

### Commands

15. **The Markdown plugin finds the commands, and one component shows the tabs.** The landing page uses the same component. The site converts `npm install`, with or without `--save-dev`, and `npx`, also with `&&`. Another form of `npm` or `npx` is an error.
16. **An `npm` or `npx` command in a sentence is an error too.** "Lint rules" and "Getting started" each have one, and both become code blocks.
17. **A command without a package manager gets no tabs.** `node --import ./setup-tests.js --test` is the same for all of them.
18. **The first load can show npm for a moment before the saved tab.** To prevent this, the site needs a second script before the first paint.

### Files and code

19. **The names of the built files have only a hash.** A script is `_astro/js/_<hash>.js`, a shared part of the scripts is `_astro/js/c_<hash>.js`, and each other file is `_astro/<type>/<hash>.<type>`. The browser thus does not see the names of the source files.

20. **Browser code that two components share is in `<name>.browser.ts`.** It can use Swarupa and the DOM. Only `.client.ts` files, other browser files and tests import it, so it does not get into the server or the build. Before, decision 18 of [#17](./20261226-17-running-examples.md) had no place for such code, and the tabs were in two copies.

The user approved decisions 1 to 18, and asked for the sticky links in decision 9. The user added decision 19 during the build. The user approved decision 20 in the review of the pull request.

## Design

```
header        60 px on a phone, 76 px on other screens   sticky, top 0
bar           44 px, up to 1,080 px                       sticky, below the header
left menu     the panel of "Menu" on a phone, else a sticky column
On this page  the panel of the bar, or a sticky column above 1,080 px
```

Each element in `<main>` has a `scroll-margin-top` with the height of the header and the bar. A heading or a focused element is thus not behind them. With `scroll-padding`, a control in the header also scrolls the page when it gets the focus.

A code block with commands becomes a place in the HTML, as for an example. `doc-page.astro` puts the component there.

## Out of scope

- The pages of the demos → #19
- The pages of the benchmarks → #20
- The security headers → #21
- Tabs in the READMEs → not planned

## Checks

The browser tests run in Chromium, Firefox and WebKit.

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The header stays at the top, with a shadow and a line after the reader scrolls. On a phone, it is 60 pixels high. | Browser test: position, height and shadow, at three widths. | `menus.test.ts`: "the header stays at the top, and gets a shadow after the reader scrolls", at 390, 1,000 and 1,440 pixels. |
| On a low screen, the header and the bar scroll away, and come back when the reader scrolls up. | Browser test at a height of 400 pixels, also with an open panel and with the focus in the header. | `menus.test.ts`: "the header and the bar go away at 390 px, and come back", also at 1,000, and "the header stays while a panel is open or while it has the focus". |
| On a wide screen, both menus stay visible, and a long list scrolls in its own area. | Browser test at the end of a long page, on a screen that is lower than the list. | `menus.test.ts`: "both menus stay visible, and a long list scrolls in its own area", on a screen of 1,440 × 500. |
| Up to 1,080 pixels, a bar of 44 pixels shows the current section and opens the list. A page without sections has no bar. | Browser test at 390 and 1,000 pixels, and on a page without sections. | `menus.test.ts`: "it is 44 px high at 390 px, and its list lies over the text", also at 1,000, and "a page without a list of sections has no bar". |
| On a phone, "Menu" opens the left menu as a panel at each scroll position. | Browser test at the end of a long page. | `menus.test.ts`: "the menu opens below the header at each scroll position". |
| Both panels lie over the text and scroll. A link, a click outside and Escape close them. Only one is open. | Browser tests with the mouse and the keyboard. The text does not move. | `menus.test.ts`: "only one is open, and a click outside closes it", "a link to a section closes the panel", "a long list scrolls in its panel" and the test of the bar, which uses Enter and Escape. |
| "On this page" marks the section that the reader reads now. | Unit test of the rule. Browser test: scroll, and select each link. | `page-menu.shared.test.ts` has 5 tests of the rule. `menus.test.ts`: "the marked section follows the reader", and one that selects each link. |
| A heading and a focused element are not behind the header or the bar. | Browser test: open links to headings, and move the focus back through a long page. | `menus.test.ts`: "an address with a section opens below the header and the bar" and "an element that gets the focus is not behind the header or the bar". Without the scroll margin, both fail. |
| Each area that scrolls has a scrollbar in the colors of the site. | Browser test of `scrollbar-color` in both themes, if the browser supports it. Look at the screenshots. | `menus.test.ts`: "the areas that scroll have a scrollbar in the colors of the site". |
| Without JavaScript, both lists are above the text. On paper, nothing is sticky. | Browser tests without JavaScript at 320, 390, 1,000 and 1,440 pixels, with the links of the bar. Browser test with the print media. | `menus.test.ts`: "the lists are above the text at 320 px, and the bar has links to them", also at 390 and 1,000, and "nothing is sticky on paper". |
| The left menu persists in a section, and only its mark moves. Between "Guide" and "API", it changes. | Browser test: the same element, the same scroll position, the new mark. | `shell.test.ts`: "the left menu stays in a section, and only its mark moves". |
| "On this page" does not fade with the content. | Browser test: it has its own name in the transition. Look at the frames of a recording. | `shell.test.ts`: the menu and its list have their own names in the transition. Pictures at 50 and 110 ms show that its title does not fade. |
| The text of the selected link always moves to the title. | Browser tests for the header, both menus on a phone and a desktop, a button, the search, the footer and the text. | `shell.test.ts`, "with the texts of the links": the header, the left menu at 390 and 1,440 pixels, a button, the search, the footer, and a link in the text. |
| A link to a section of another page moves to its heading. A link in the same page only scrolls. | Browser test of both. | `shell.test.ts`: "a link to a section of another page moves to its heading" and "a link in the same page only scrolls". |
| The back button moves the title to the link, if it is visible. | Browser tests: a visible link, a link below the screen, and a link that the header covers. | `shell.test.ts`: "the title moves back to the link that the reader selected", "… does not move back to a closed panel" and "the title does not move to a link that the header covers". |
| Nothing moves for a reader who prefers less motion. | Browser test: no animation in a navigation, and none for the header on a low screen. | `shell.test.ts`: "the title moves, and nothing moves for a reader who prefers less motion". `menus.test.ts`: "the header does not move for a reader who prefers less motion". |
| Each role has its color. Tags in HTML and Astro code are bold. | Unit test: a code sample for each language, with the class of each role. Browser test of the colors. | `code-style.test.ts`: TypeScript, HTML, CSS, JSON, a command and Astro. `code.test.ts`: "each role in the code has its color in light", also in dark. |
| The brackets have three colors for their depth. A bracket without its partner is red. | Unit test in TypeScript and Astro, with a type, a depth of four, and a missing bracket. | `code-style.test.ts`: "a bracket has the color of its depth, and the three colors repeat", "the brackets of a type have a color" and "a bracket without its partner is an error". |
| Each color has a contrast of 4.5:1 or more. `docs/brand.md` has the colors. | `rules.test.ts` of `design-check` tests each new variable and the table. | `rules.test.ts`: "the text of the site has the contrast of WCAG 2.2 AA" and "the brand guide has the same colors as the CSS variables". |
| The pages have no inline style, and the browser gets no JavaScript for the colors. | Browser test: no `style` in the HTML, and no Shiki in the scripts. The strict CSP stays in each test. | `code.test.ts`: "the pages have no inline style and no bracket without its partner" and "the browser gets no script for the colors of the code". |
| Each command has tabs for npm, pnpm and yarn, also on the landing page. The Markdown has only npm. | Unit test of the conversion. Browser test on each page with a command. | `command-tabs.test.ts` and `markdown.test.ts`. `commands.test.ts`: "each page with a command of npm shows its tabs". |
| The selected tab applies to all commands, and the browser remembers it. | Browser test: select, navigate and load again. Also with a blocked storage. | `commands.test.ts`: "a tab applies to all commands at 390 px, and the browser remembers it", also at 1,000 and 1,440, and "a command works without the storage of the browser". |
| Without JavaScript, all three commands are visible with their names. | Browser test without JavaScript. | `commands.test.ts`: "all commands are visible with their names". |
| A command that the site cannot change is an error in the build. | Unit test of each error. Put a wrong command in a page: the build fails. | With `npm run dev` in `forms.md`, the build stops: "docs/site/guide/forms.md: The site cannot change "npm run dev" for pnpm and yarn". |
| The names of the built files have only a hash (decision 19). | `pages.test.ts` compares the name of each built file with the pattern. | `pages.test.ts`: "the names of the built files do not show the names of the source files". |
| Two components share one function for their tabs (decision 20). | `browser-code.test.ts` checks who imports a browser file. The tests of the tabs pass. | `browser-code.test.ts`: "only a browser script imports a browser file". `running-example.test.ts` and `commands.test.ts`: the mouse and the keyboard. |
| Browser tests cover each group in three browsers, with a keyboard, at phone, tablet and desktop width. | `pnpm test:browser` passes. | `pnpm test:browser`: 1,367 passed, 3 skipped, 1 failed. The three are older tests that a browser cannot run. The failed test of the city list needed a higher screen. After this correction, it passed 150 of 150 times in each browser. |
