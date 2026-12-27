> **Superseded in part by [#19](./20261227-19-build-the-demos.md):** decision 14 (`tokens.css` and the fonts are in `design/`).

# The site has a brand and an approved visual design

**Status:** implemented. **Issue:** #15
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0012](../adr/0012-docs-in-markdown.md)

The site had no design, and the project had no logo. This issue sets the brand, the CSS variables and the mockups of four pages. The issues that build the site start from these files.

## Decisions

1. **The logo is the mark `s-r` with the name `swarupa`.** The hyphen joins the two parts of the name, and each custom element needs one.
2. **`docs/brand.md` has the rules of the brand.** It includes the logo files and the preview image for GitHub.
3. **Sandalwood brown marks the things that a reader can click.** The first draft had less color, and the links and buttons were not clear.
4. **The main button is solid brown, and the other buttons have a brown edge.** Links in a text have an underline.
5. **Red is for errors only.** An error also has an icon and a text, because color is not sufficient.
6. **The fonts are Red Hat Display, Red Hat Text and Red Hat Mono.** The site serves the files itself, so a browser sends no request to a font service.
7. **The bar from the logo replaces the dots in lists.** It also marks the current page in the phone menu.
8. **The color mode follows the system.** A button changes it, and the browser remembers the choice.
9. **The landing page shows one component with a switch for its script.** The HTML stays the same, which is the idea of the library.
10. **The landing page also says when to use something else.** The brand is honest about the limits.
11. **Guide and API pages have the section menu on the left and "On this page" on the right.** On a phone, one menu has the main links and the pages of the section.
12. **A demo page has no section menu.** The demo gets the full width, and a wide table scrolls in its box.
13. **The mockups are static HTML in `docs/design/`.** The issues #16 to #19 delete a mockup when the real page replaces it.
14. **`docs/design/tokens.css` is the one source of the colors, fonts and distances.** The site takes this file and the font files from #16 on.
15. **`pnpm check` calculates the contrast of the color pairs from `tokens.css`.** A later change of a color cannot break WCAG 2.2 AA without an error.

## Design

- `docs/design/` has `landing.html`, `guide.html`, `api.html`, `demo.html`, `states.html`, `site.css`, `tokens.css`, `theme.js`, `mockup.js` and `fonts/`.
- `states.html` shows the buttons, links and fields in each state, with the error of a field.
- Menus look different from links in a text: the main menu, the section menu and "On this page" have dark or gray text without an underline.
- Between 861 and 1080 pixels, "On this page" is not visible, because the text needs the width.
- The mockups open directly from the disk, without a build. They thus have small scripts of their own, and do not load the library.
- The code in the mockups uses the public API of `packages/swarupa/src/index.ts`. Some functions come later: `fromAttr()` (#7), `bind()` (#8), `provide()` and `inject()` (#9).
- The code shows the style. It is not documentation, because #10 can change the API.

## Out of scope

- The design of the search results → #16
- The charts of the benchmarks → #20
- A search for the logo in the trademark registers → #24

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| There are mockups for phone and desktop, in light and dark. | Open the four pages at 390 and 1360 pixels in both modes: 16 images. No page scrolls horizontally from 320 pixels up. | 16 images in Chromium. 1,308 checks in Chromium, Firefox and WebKit at 320, 390, 768, 1024 and 1360 pixels: 0 failed. A wrong width and a wrong color made 57 checks fail. |
| The colors, fonts and distances are CSS variables. | A test finds no color and no font name outside `tokens.css`. In `site.css`, each margin, padding and gap uses a variable or 0. | `rules.test.ts` in `scripts/design-check/`: "the CSS of the site takes its colors, fonts and distances from the variables". |
| The text has enough contrast for WCAG 2.2 AA. | A test calculates each pair: 4.5:1 for text, 3:1 for edges of controls. An accessibility check of each page finds no contrast error. | "the text of the site has the contrast of WCAG 2.2 AA" and "the edges of the controls have the contrast of WCAG 2.2 AA". axe finds 0 violations on all pages, in both modes and three browsers. |
| There is a logo as SVG, with a favicon, and a brand guide with its rules. | The files in `docs/brand/` open, and the colors in `docs/brand.md` are equal to `tokens.css`. | "the brand guide has the same colors as the CSS variables" and "the logo files have only the colors of the CSS variables, black and white". The mockups load the favicon without an error. |
