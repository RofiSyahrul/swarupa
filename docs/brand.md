# Brand

The logo, the colors and the lettering of Swarupa.

![The Swarupa logo](brand/logo.svg)

## Idea

`swa` means "own" and `rupa` means "form". The mark is the short form of `swa-rupa`: `s-r`. The hyphen has a second meaning. The browser requires a hyphen in the name of each custom element.

Five words describe the character: exact, calm, whole, small, honest.

## Files

| Use | Light background | Dark background | One color |
|---|---|---|---|
| Logo | [`logo.svg`](brand/logo.svg) | [`logo-dark.svg`](brand/logo-dark.svg) | [black](brand/logo-black.svg), [white](brand/logo-white.svg) |
| Stacked logo | [`stacked.svg`](brand/stacked.svg) | [`stacked-dark.svg`](brand/stacked-dark.svg) | [black](brand/stacked-black.svg), [white](brand/stacked-white.svg) |
| Mark | [`mark.svg`](brand/mark.svg) | [`mark-dark.svg`](brand/mark-dark.svg) | [black](brand/mark-black.svg), [white](brand/mark-white.svg) |

- [`favicon.svg`](brand/favicon.svg) is a simpler drawing for small sizes. It follows the color mode of the browser. The PNG files have [16](brand/favicon-16.png) and [32](brand/favicon-32.png) pixels.
- [`icon.svg`](brand/icon.svg) and [`icon-512.png`](brand/icon-512.png) are the mark on a square background.
- [`social-preview.png`](brand/social-preview.png) is the preview image for GitHub. [`social-preview.svg`](brand/social-preview.svg) is its source.
- [`size-badge.svg`](brand/size-badge.svg) is the badge in the README. It has a fixed text, so it needs no service.

## Colors

The CSS variables in [`design/tokens.css`](../design/tokens.css) are the source of the colors. `pnpm check` compares this table with them.

| Role | Variable | Light | Dark |
|---|---|---|---|
| Background of the page, and of the logo | `--color-paper` | `#f7f6f5` | `#191715` |
| Background of panels, fields and buttons | `--color-surface` | `#fdfcfb` | `#22201d` |
| Background of the bar of a panel, and of notes | `--color-tint` | `#efe7df` | `#2e2924` |
| Text, variables in code, and the hyphen and name of the logo | `--color-ink` | `#1d1a18` | `#f2efec` |
| Text of less importance, comments and punctuation in code | `--color-muted` | `#625a53` | `#b0a79f` |
| Lines between parts of a page | `--color-line` | `#cbbfb3` | `#4a423b` |
| Edges of fields | `--color-control` | `#6f6257` | `#a0958a` |
| Sandalwood: letters of the logo, main button, edges of buttons, strings in code | `--color-accent` | `#86644a` | `#cda988` |
| Links, text of buttons, main button under the pointer | `--color-accent-strong` | `#694b35` | `#e2c3a6` |
| Text on sandalwood | `--color-on-accent` | `#fdfcfb` | `#191715` |
| Icon of the theme button: the sun, and the moon | `--color-theme` | `#a35200` | `#a9bdf0` |
| Errors, and a bracket without its partner in code | `--color-error` | `#a3231b` | `#ff9d90` |
| Keywords and tags in code | `--color-code-keyword` | `#3b559c` | `#a9bdf0` |
| Functions in code | `--color-code-function` | `#22695a` | `#86cdb8` |
| Types in code | `--color-code-type` | `#6b489c` | `#cbb2f2` |
| Numbers in code | `--color-code-number` | `#a35200` | `#f0b36b` |
| Parameters in code | `--color-code-parameter` | `#9a3560` | `#f2a7c3` |
| Properties and attributes in code | `--color-code-property` | `#55651f` | `#c3cf8c` |
| Brackets in code, depth 1 | `--color-code-bracket-first` | `#8f5a00` | `#eac06b` |
| Brackets in code, depth 2 | `--color-code-bracket-second` | `#8a3f9a` | `#e0a3ec` |
| Brackets in code, depth 3 | `--color-code-bracket-third` | `#1f6699` | `#86c5ef` |

- Use sandalwood for the things that a reader can click, and for small details.
- In a chart, only the bar of Swarupa is sandalwood. The other bars are gray, and each bar has a name and a number.
- The colors of code are only for code samples, on the background of a panel. Tags are also bold. The three colors of the brackets repeat.
- Use red for errors only. Add an icon and a text, because color is not sufficient.
- Text has a contrast of 4.5:1 or more.
- The edge of a control has a contrast of 3:1 or more. WCAG 2.2 AA requires these two values.

## Rules

- Write the name as `swarupa` in the logo and in code. Write "Swarupa" in a sentence.
- Keep a space around the logo that is as wide as the hyphen.
- Use the mark alone at 32 pixels or more. Below that size, use the favicon.
- Use the logo with the name at a height of 20 pixels or more.
- Keep the hyphen neutral and the letters sandalwood. In the versions with one color, all parts have the same color.
- Keep the gaps on both sides of the hyphen open.
- Do not stretch, rotate or outline the logo. Do not add effects.
- On a photo or a strong color, use the black or the white version.

## Icons

- Take each icon of the site from [Lucide](https://lucide.dev/icons/). Import it by its own path, for example `@lucide/astro/icons/search`. The main file of the package loads all icons.
- Lucide has no logos of companies. Use a text for a link to another product.
- An icon has 20 pixels and the line width of Lucide. An icon in a text is as high as the text.
- Give each icon a text. The text can be only for screen readers if the icon is well known: a cross, a menu, the sun and the moon.
- The logo and the small sandalwood bars are parts of the brand, not icons.

## Fonts

The name in the logo is Red Hat Display, bold. Its letters are outlines, so the files do not need the font. The font has the SIL Open Font License.

The site uses three fonts of the same family, with the same license:

- **Headings:** Red Hat Display
- **Text:** Red Hat Text
- **Code:** Red Hat Mono

The files are in [`design/fonts/`](../design/fonts/). The site serves them itself.

## Site

The site is in [`apps/docs/`](../apps/docs/). A mockup of a new page goes in `docs/design/`, and links to `../../design/tokens.css`. It opens from the disk, without a build. Delete it when the page is complete.
