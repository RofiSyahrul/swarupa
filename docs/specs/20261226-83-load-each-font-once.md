> **Superseded in part by [#120](./20261228-120-122-125-menu-mark-and-checks.md):** decision 5 (the tests ignore the warning for CSS in each browser).

# A slow browser test does not fail because of a preload

**Status:** implemented. **Issue:** #83

The CI job `browser` failed on `main`. WebKit wrote a warning about preloaded files, and only a test that ran for more than 3 seconds saw it. The warning has two causes. One is a real second load of the fonts, and one is a false alarm.

The user asked for this work in the pull request of #78. The agent made these decisions. The user did not approve them.

## Decisions

1. **The first cause is the header `Vary: Origin` of the preview server.** The preload of a font sends an `Origin`. In WebKit, the request of the CSS sends none. WebKit thus loads each preloaded font a second time.
2. **The tests remove this header from the fonts in WebKit.** `apps/docs/e2e/site.ts` already changes the headers of the preview server to those of the live site. The Astro adapter gives no option to stop the header at its source.
3. **The site keeps the preload and its `crossorigin`.** Chromium and Firefox use both. They load each font one time.
4. **The second cause is the moment when WebKit looks for unused preloads.** It looks one time, 3 seconds after the load. If a navigation runs then, the router has preloaded the CSS of the next page, and uses it a moment later.
5. **The tests ignore this warning for CSS in WebKit, and for no other file.** The HTML of the site preloads no CSS, so only the router can cause it. The warning for a font still fails the test, because it shows a real second load.
6. **A test counts the requests for the fonts, also after a navigation.** It does not need a slow computer.

## Out of scope

- The check that the live site sends no `Vary: Origin` for its fonts → #21
- The failure of the forward button in Firefox → #80
- The second load in `pnpm preview:docs`, which only the maintainer sees → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says why WebKit writes the warning, and if it shows a problem for a reader of the site. | Decisions 1 and 4. A proxy counts the font requests with and without the header. | Decisions 1 and 4 are the text. Through the proxy, WebKit loaded two fonts twice in 9 of 9 runs, and wrote two warnings. Without the header, it loaded each font one time in 3 of 3 runs, with no warning. A reader gets a second load only if the live site sends the header (#21). |
| The tests of `shell.test.ts` pass 50 of 50 times in WebKit on a runner of GitHub. | Run them with `--repeat-each 50` on this computer. The job `browser` runs them one time on GitHub. | Partly verified. On this computer, with 4 workers, all 1,250 tests passed. 203 of them ran for 3.6 seconds or more, as the failed tests on GitHub did. With 8 workers, 9 tests failed because a wait ran out of time. The 50 runs on GitHub were not done. |
| The tests still fail for other errors and warnings in the console. | A test page writes other warnings, and the test must fail. | Four pages failed: with another warning, an error, and the preload warning for a font and for a script. The page with the warning for CSS passed. |
