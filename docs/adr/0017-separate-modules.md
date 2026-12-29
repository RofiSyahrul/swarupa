# Publish one module for each source file

The package `swarupa` has one ES module for each file in `src/`, and `index.js` exports the public functions from them. Before, it had one file. A bundler removes unused functions, but it cannot divide one file between pages. A small page thus loaded each function that another page used.

[ADR 0009](0009-esm-and-rolldown.md) stays true: ES modules only, built with rolldown. The types are still one file, and so is the minified file for a CDN. `exports` has only the main entry, so the internal modules are not a part of the public API.

## Measurements

We measured in December 2026, with the code of version 0.1.1, rolldown 1.5.1 and Vite 8.4. The numbers are the average JavaScript of a page in bytes, with gzip. The brackets have the average number of files, where we measured it.

| Site | One file | Three files | Five files | Separate modules |
|---|---|---|---|---|
| This documentation site, 46 pages | 20,718 (16.8) | 20,927 (18.1) | 21,220 (19.1) | 20,843 (20.3) |
| 32 examples, each on its own page | 4,436 | 3,942 | 3,846 | 3,392 |
| A small site: 4 pages with one header | 3,811 | 3,236 | 3,124 | 3,126 |
| One page | 3,975 | 3,975 | 3,974 | 3,975 |

"Three files" has `each()` and `bindInput()` apart from the core. "Five files" also has the signals and the shared values apart.

| Separate modules, compared with one file | Best page | Worst page | All files of the site |
|---|---|---|---|
| This documentation site | −138 | +1,186 | +7% |
| 32 examples | −2,620 | +548 | +19% |
| The small site | −2,007 | +124 | +9% |
| The Astro site in [#142](https://github.com/RofiSyahrul/swarupa/issues/142), 3 pages | −1,657 | +1,249 | not measured |

The result is mixed. A page without signals gets much smaller. If each page uses signals, as on the documentation site, there is almost no gain. Small files also compress less well.

## Why separate modules

- A page of HTML from a server often has only small components. These pages gain the most.
- A site can put the modules together with one setting of its bundler. In the small site, the sizes were then almost the same as with one file. A site cannot divide a file that we published as one.
- Three or five files are not better on all sites, and we must then decide which functions belong together.

## Consequences

- Most pages load one to six more files. A visitor who opens many pages loads more bytes in total.
- A change of this form later is not a breaking change, because the public API stays the same ([ADR 0016](0016-stable-api.md)).
- `swarupa-testing` and `swarupa-lint` stay as they are, because they do not run on the pages of a site.
