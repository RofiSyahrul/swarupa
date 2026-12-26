# A slow browser test does not fail because of a font

**Status:** planned. **Issue:** #83

The CI job `browser` was red on `main`. WebKit loaded the two preloaded fonts a second time, and wrote a warning about it after 3 seconds. Only a test that ran for so long failed. Now each browser loads each font one time in the tests.

The user asked for this work in the pull request of #78. The agent made these decisions. The user did not approve them.

## Decisions

1. **The cause is the header `Vary: Origin` of the preview server.** The preload of a font sends an `Origin`, and the request of the CSS in WebKit does not. For WebKit, the two requests are thus different.
2. **The tests remove the header from the fonts.** `apps/docs/e2e/site.ts` already changes the headers of the preview server to those of the live site. The Astro adapter gives no option to stop the header at its source.
3. **The site keeps the preload and its `crossorigin`.** Chromium and Firefox use both, and load each font one time.
4. **The tests do not ignore the warning.** It shows a real second load, which the live site must not have.
5. **A test counts the requests for the fonts.** It fails at once, and does not need a slow computer.

## Out of scope

- The check that the live site sends no `Vary: Origin` for its fonts → #21
- The failure of the forward button in Firefox → #80
- The second load in `pnpm preview:docs`, which only the maintainer sees → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says why WebKit writes the warning, and if it shows a problem for a reader of the site. | Decisions 1 and 4. A proxy counts the font requests with and without the header. | |
| The tests of `shell.test.ts` pass 50 of 50 times in WebKit. The job `browser` is green on the pull request. | Run them with `--repeat-each 50` and 8 workers. | |
| The tests still fail for other errors and warnings in the console. | The diff of `site.ts` does not change the list of errors. | |
