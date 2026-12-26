# A reader can use three demos, with and without JavaScript

**Status:** planned. **Issue:** #19
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0005](../adr/0005-lists-use-server-rows.md), [0012](../adr/0012-docs-in-markdown.md)
**Supersedes:** [#15](./20261224-15-visual-design.md) decision 14, [#16](./20261225-16-docs-site-shell.md) decision 14, [#17](./20261226-17-running-examples.md) decision 9, [#18](./20261226-18-guides-and-api-pages.md) decision 10, [#89](./20261226-89-menus-and-code-colors.md) decisions 3 and 9

Small examples do not show how the parts work together. The site gets a table with filter and sort, a task list and a form with validation. Each one starts from HTML that works without its script.

## Decisions

### Pages

1. **`/demos` is a static page with links to the three demos, and "Demos" in the main menu opens it.** The addresses of the demos are `/demos/table`, `/demos/tasks` and `/demos/form`.
2. **Without JavaScript, the link to GitHub is not in the header below 360 pixels.** Four links are too wide there, and the footer has "Source code".
3. **A demo page has the demo, "Show the code", the link "Open the folder", the functions that it uses, and links to the other demos.** The functions link to their API pages.
4. **The code is in a native `<details>`, closed at the start.** It works without JavaScript. When it is open, it is to the right of the demo above 1,080 pixels, and below the demo on smaller screens.
5. **The page shows only the TypeScript file of the component.** The reader sees how much script the demo needs. The HTML and the CSS are in the folder.
6. **The search finds the demos,** by title, description and the names of their functions.

### Demos

7. **The code of a demo is in `examples/`:** `planet-table` and `task-board` with Astro, `booking-form` with plain HTML. The checks of the examples thus apply. The guides "Lists" and "Forms" link to them.
8. **The state of the table and of the tasks is in the address.** The Worker renders both pages from it, and stores nothing. The script keeps the address equal to the view, without a new entry in the history. A reload then shows the same view.
9. **The server and the script make the address with the same function.** After a change of the tasks, the Worker redirects to this address. A reload thus does not add a task again.
10. **The table has all planets as JSON, and only the rows that match.** The script reads the JSON with `getJson()`, because it needs the other rows for a new filter.
11. **The list has at most 20 tasks of 80 characters.** An address with tasks can come from other people, and it must not be too long.
12. **The form is static HTML, and sends its data with `POST` to `/demos/form/result`.** Without a script, the browser checks the fields first. The Worker then shows a page with the confirmation, or with the errors.
13. **With the script, each error is next to its field, and the Worker answers with JSON.** An error comes when the reader leaves a field or sends the form. The focus then moves to the first incorrect field.
14. **The browser and the Worker check the form with the same function.** Only the Worker knows that one workshop is full, so it decides last. Nothing is stored, and the page says so.

### Files

15. **`tokens.css` and `fonts/` move to `design/`, a private workspace package with the name `swarupa-design`.** Each app and each later mockup can then use them. The logos stay in `docs/brand/`.
16. **The mockups go away, with their CSS and scripts.** This is the last issue that needs them. A later mockup goes in `docs/design/`, and links to `design/tokens.css`.
17. **`docs-check` permits `<name>.shared.ts` in a plain HTML example.** The browser and the Worker share the rules of the form.
18. **For an example that a demo page runs, `docs-check` requires a link on a documentation page.** Its browser test stays compulsory. All other plain examples must still run on such a page.

The user approved all decisions before the spec, except the details in 2, 9 and 11.

## Design

```
/demos/table?planet=ar&sort=-diameter        "-" sorts from high to low
/demos/tasks?task=Buy+bread&done=Call+Ada&show=open
```

Without a known parameter, the task page has three tasks. With one, the address has the full state, so a list can be empty.

```
design/                          package.json, tokens.css, fonts/
examples/planet-table/           planet-table.astro, .client.ts, .shared.ts, planets.ts
examples/task-board/             task-board.astro, .client.ts, .shared.ts
examples/booking-form/           index.html, booking-form.ts, .css, .shared.ts
apps/docs/src/features/demos/    the pages around the demos, and the answer of the form
```

Each control is a normal button, link or field. When the focused row goes away, the focus moves to the next row, or to the field.

## Out of scope

- The deploy and the security headers → #21
- An editor for the code of a demo → #25
- A database for the tasks and the bookings → not planned

## Checks

The browser tests run in Chromium, Firefox and WebKit.

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each demo starts from HTML that is useful without JavaScript. | Browser tests without JavaScript: filter and sort the table, add, complete, remove and show tasks, and send a correct and an incorrect form. The code opens. | |
| Each demo works with a keyboard and has browser tests. | One test for each demo in `apps/docs/e2e/examples/`, with only the keyboard. It checks roles, names, states, focus and status texts. | |
| The page links to the code. | Browser test: "Open the folder" has the address of the folder, and the code is equal to the file on the disk. | |
| With and without the script, a demo gives the same view (decisions 8, 9 and 14). | Browser test: the script changes the view, then a page without JavaScript opens the same address. Unit tests of the shared functions, also with wrong and long parameters. | |
| Only the server finds the full workshop (decision 14). | Browser tests with and without JavaScript, and a test that the browser code does not contain this fact. | |
| The pages are correct on each screen, and the search finds them (decisions 1, 2 and 6). | `pages.test.ts` and `no-javascript.test.ts` also open the new pages, at 320, 390 and 1,440 pixels. Browser test of the search. | |
| The move of the design files changes nothing on the site (decisions 15 and 16). | `design-check` reads the new folder. Screenshots of three pages before and after the move are equal. | |
| The new rules of `docs-check` work (decisions 17 and 18). | Unit tests of each rule. | |
