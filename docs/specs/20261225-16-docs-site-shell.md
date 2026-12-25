# A reader can move through the site and search it

**Status:** implemented. **Issue:** #16
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0012](../adr/0012-docs-in-markdown.md), [0013](../adr/0013-browser-support.md), [0014](../adr/0014-lint-package.md)

There was no site. `apps/docs` is now an Astro site with a menu, a search and a theme button. Swarupa runs all of them.

## Decisions

1. **The issue ships the landing page, `/cities`, a 404 page and two short Markdown pages.** Each layout then has a real page. #17 adds the running examples, and #18 completes the text. The menu has no link to a page that does not exist.
2. **The folder of a Markdown file gives its group in the menu.** `docs/site/api/setup/define.md` has the address `/api/setup/define`. One list has the sequence of the folders, and an unknown folder fails the build.
3. **The frontmatter of a page has only `order`.** The title comes from the `h1`, and the description from the first paragraph, because GitHub shows the same file.
4. **An Astro Action searches the pages in the Worker.** The browser gets no index. Each word must be in the page, and a match in a title or heading comes first. There is no correction of typing errors.
5. **The search is a native `<dialog>` with a field and a list of links.** The button, ⌘K or Ctrl+K opens it. The arrow keys move between the field and the links, Enter opens the first one, and Escape closes the dialog. A status says the number of results, or that the search failed.
6. **The site runs on Cloudflare Workers, not Pages.** The Astro adapter does not support Pages. Only the search and `/cities` use the Worker. All other pages are static.
7. **The form of the example on the landing page opens `/cities?city=…`, which the Worker renders.** It thus works without JavaScript. The page, the script and the Worker use the same filter function. The landing page shows the source file that it runs. The list has 100 cities. Only the server has it, and the script reads the names from the page.
8. **`<ClientRouter />` of Astro changes the page without a full load.** It is a part of Astro that loads pages, not a UI library. Swarupa still runs each control.
9. **The header and the footer persist during a navigation.** Their components start only one time. The menu then marks the new page itself. A navigation closes the menu and the search.
10. **The title of the page and the mark in the section menu move to their new place.** The old content fades out, then the new content fades in and rises 10 pixels. Nothing moves when the reader prefers less motion.
11. **The theme button has the name "Toggle theme".** After a click, a hidden status says "Dark theme" or "Light theme". A small classic script sets the saved theme before the first paint and after each navigation. The build minifies it, because Astro does this only for modules.
12. **Without JavaScript, the search button and the theme button are not visible, and the menu is open.** The CSS uses `@media (scripting: none)`.
13. **The built pages have no inline script and no inline style.** The CSP option of Astro does not support `<ClientRouter />`. #21 can thus set a strict CSP as a normal header. Code samples use Prism, because Shiki writes inline styles.
14. **The styles are in the `.astro` file of their component, so Astro scopes them.** Only the base styles are global. `docs/design/tokens.css` stays the one source of the variables. `docs/design/site.css` is then only for the mockups that remain, and the last of #17 to #19 deletes it. This issue deletes `landing.html`.
15. **`docs/coding-standards.md` gets the rules for each app in `apps/`.** See "Design".
16. **No real screen reader runs in the tests.** Browser tests check the roles, names, states, focus and status texts. The user decided that this is sufficient.
17. **An address has no slash at its end.** `/api/setup/define/` redirects to `/api/setup/define`. A test rejects an internal link with the slash.
18. **Each page has complete meta data, and its own social image.** The tags are the title, the description, the canonical address, `og:*` and `twitter:*`. The 404 page has `noindex` and no canonical address. The build draws each image from the title, the description, the logo and the fonts of the site. The user added this decision during the build.
19. **`SITE_URL` gives the full address of the site to the build.** Social networks need full addresses. `astro:env` does not work in `astro.config.ts`, so the config reads `process.env`. #21 sets the value.

## Design

The rules for apps:

- Code stays in the folder of the only component or feature that uses it. For two features, a component moves to `src/components/`, and other code to `src/lib/`. These folders do not exist before that.
- `src/pages/` has only routes. `src/shell/` has what each page has. `src/features/<name>/` has the rest, and can have more than one page.
- Imports go in one direction: `pages`, `features`, `shell`, then `components` and `lib`. A feature does not import another feature. Biome checks this. The import names are `#shell/*`, `#components/*` and `#lib/*`.
- Browser code is in `<name>.client.ts`. The logic of the frontmatter is in `<name>.ts`. A component with one of these files has its own folder: `<name>/<name>.astro`.
- Logic gets its data as arguments, so a Node test can run it. No tool checks the types in the markup.
- An environment variable is in `env.schema` of `astro.config.ts`, and code imports it from `astro:env`. Only the config itself reads `process.env`.
- Each page has its own title and description, one `h1`, landmarks and a link that skips to the content.

```
apps/docs/src/
  pages/          index, cities, 404, [...slug], social/ (the images), theme.js
  actions/        connects the search
  content.config.ts
  components/     button
  lib/            doc-pages: reads the Markdown pages, for the shell and the features
  shell/          page-shell/, site-header, site-footer, site-menu/, theme-button/, theme-script/, search/, social-image/
  features/
    landing/      landing-page/, cities-page/, city-filter/, script-switch/
    not-found/    not-found-page/
    docs/         doc-page/, section-menu/, page-menu, markdown.ts
```

## Out of scope

- Running examples in Markdown pages → #17
- The text of the other pages → #18
- The deploy, the address of the site, the sitemap and the security headers → #21
- A search page that works without JavaScript → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| All interactive parts are Swarupa components. No other UI library is in the browser code. | A test reads each script of the site. Each one calls `define()`, and imports only `swarupa`, `astro:actions` and files of the site. The script of the theme is the one exception. | `browser-code.test.ts`: "each script of the site is a Swarupa component without another library" and "the markup has no other script, except the one that applies the theme". |
| `pnpm lint` checks the components with both rules of `swarupa-lint`. | A class component, and a selector that is not in the markup, each make `pnpm lint` fail. | A class in `zz.client.ts`: "Make a component with define() from swarupa, not with a class". `.massage` in `theme-button.client.ts`: "is not in theme-button.astro". Without the defects: "The selectors of 6 scripts are in the markup". |
| The pages are readable without JavaScript. | Browser tests without JavaScript: each page shows its text and its menu at 390 and 1440 px, and the form filters `/cities`. | `no-javascript.test.ts` passes in Chromium, Firefox and WebKit. |
| The search, the menu and the theme button work with a keyboard and a screen reader. | Browser tests use only the keyboard, and check roles, names, states, focus and status texts, also after a navigation. No real screen reader. | `shell.test.ts` and `landing.test.ts` pass in the three browsers. WebKit skips the test of the first Tab key, because Safari moves to links only with a setting of macOS. |
| Browser tests check each page at phone and desktop width, in light and dark, for errors, horizontal scrolling and accessibility. | A test gets the pages from the build. It opens each one at 390 and 1440 px, in both themes and three browsers, with a strict CSP and axe. | `pages.test.ts` passes: 330 browser tests passed, 3 skipped. A wide footer, a weak color and a missing image each made it fail. |
