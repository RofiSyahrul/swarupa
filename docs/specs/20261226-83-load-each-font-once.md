# A slow browser test does not fail because of a preload

**Status:** planned. **Issue:** #83

The CI job `browser` failed on `main`. WebKit wrote a warning about preloaded files, and only a test that ran for more than 3 seconds saw it. The warning has two causes. One is a real second load of the fonts, and one is a false alarm.

The user asked for this work in the pull request of #78. The agent made these decisions. The user did not approve them.

## Decisions

1. **The first cause is the header `Vary: Origin` of the preview server.** The preload of a font sends an `Origin`. In WebKit, the request of the CSS sends none. WebKit thus loads each preloaded font a second time.
2. **The tests remove this header from the fonts in WebKit.** `apps/docs/e2e/site.ts` already changes the headers of the preview server to those of the live site. The Astro adapter gives no option to stop the header at its source.
3. **The site keeps the preload and its `crossorigin`.** Chromium and Firefox use both. They load each font one time.
4. **The second cause is the moment when WebKit looks for unused preloads.** It looks one time, 3 seconds after the load. If a navigation runs then, the router has preloaded the CSS of the next page, and uses it a moment later.
5. **The tests ignore this warning for CSS, and for no other file.** The HTML of the site preloads no CSS, so only the router can cause it. The warning for a font still fails the test, because it shows a real second load.
6. **A test counts the requests for the fonts, also after a navigation.** It does not need a slow computer.

## Out of scope

- The check that the live site sends no `Vary: Origin` for its fonts → #21
- The failure of the forward button in Firefox → #80
- The second load in `pnpm preview:docs`, which only the maintainer sees → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says why WebKit writes the warning, and if it shows a problem for a reader of the site. | Decisions 1 and 4. A proxy counts the font requests with and without the header. | |
| The tests of `shell.test.ts` pass 50 of 50 times in WebKit on a runner of GitHub. | Run them with `--repeat-each 50` on this computer. The job `browser` runs them one time on GitHub. | |
| The tests still fail for other errors and warnings in the console. | A test page writes other warnings, and the test must fail. | |
