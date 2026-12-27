# The documentation is Markdown, and the site uses Swarupa

The text of the documentation is plain Markdown in `docs/site/`. Astro renders it. People can read the same files on GitHub, and `llms.txt` comes from them. MDX is not an option, because other tools show its components as text.

- An example is a folder in `examples/`. A page shows it with a normal link on its own line. The site replaces the link with the running example and its code. An example that needs the full window runs on its own page, and the documentation page links to it. On GitHub it stays a link.
- A page of the documentation is not an Astro page. The landing page, the demos, the charts of the benchmarks and the pages around the documentation are. A page that lists the documentation makes its list from the Markdown.
- All interactive parts of the site use Swarupa. We thus build the navigation, the search and the theme button ourselves, and do not use a documentation theme. The site is then also a test of the library.
