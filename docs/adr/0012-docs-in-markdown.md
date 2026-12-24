# The documentation is Markdown, and the site uses Swarupa

The text of the documentation is plain Markdown in `docs/site/`. Astro renders it. People can read the same files on GitHub, and `llms.txt` comes from them. MDX is not an option, because other tools show its components as text.

- An example is a folder in `examples/`. A page shows it with a normal link on its own line. The site replaces the link with the running example and its code. On GitHub it stays a link.
- Only the landing page, the demos and the charts of the benchmarks are Astro pages.
- All interactive parts of the site use Swarupa. We thus build the navigation, the search and the theme button ourselves, and do not use a documentation theme. The site is then also a test of the library.
