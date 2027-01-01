# The link to the top stays hidden while a page loads

**Status:** implemented. **Issue:** #167
**ADRs:** [0013](../adr/0013-browser-support.md)
**Supersedes:** [A component can follow the view and an event of the browser](./20261229-141-145-146-view-and-event-signals.md) decisions 14 and 15

"Back to top" could appear for a moment while a page loads. `readVisible()` is `false` until the first answer of the browser. Only a delay of 200 ms in the CSS hid the link. On a busy computer, the answer comes later. The link now uses the position of the title, which is correct at once.

The user approved all decisions, and skipped the approval of this spec.

## Decisions

1. **`page-menu` calculates if the title is behind the header, with `readOnEvent()` on `scroll` and `resize`.** The value is correct at the start, so no time is necessary. The marked section already works in this way. The cost: the link does not follow a change of the layout without a scroll or a resize.
2. **The link has no delay.** A delay only makes the defect less likely, because nothing limits the time until the answer.
3. **A test makes each answer of `IntersectionObserver` late.** It fails each time on the old code. The older test stays as it is, without a retry.
4. **The page of `readVisible()` does not say that a `transition-delay` prevents the problem.** It gives the position of the element as the solution.
5. **GitHub Actions repeats the tests 200 times in each browser, in a temporary workflow.** The workflow is not in the merged change.

## Out of scope

- A third value of `readVisible()` before the first answer → not planned
- Use of `readVisible()` in the site, outside the examples. "Back to top" was the evidence for this criterion of #146 → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The cause is known, with evidence. | Measure the frames of the old code with a busy page and with a late answer | In WebKit, the link was visible in 10 of 12 loads when a task of 250 ms kept the page busy. Without this task, it was visible in 0 of 40. On GitHub Actions, [the old code](https://github.com/RofiSyahrul/swarupa/actions/runs/53129602540) failed the older test 14 of 200 times in WebKit. It failed the new test 20 of 20 times in each browser. |
| The test passes 200 of 200 times in WebKit, and also in Chromium and Firefox. | Both tests of the load, 200 times in each browser on GitHub Actions | [The final code](https://github.com/RofiSyahrul/swarupa/actions/runs/53130143857) passed 200 of 200 times in each browser, with 4 workers. The run also has the new test "it does not appear on the next page after the reader scrolled", with the same result. |
| Decision 1: The link still follows the title. | The tests "the link to the top" in `menus.test.ts`, in the three browsers | All 130 tests of `menus.test.ts` in Firefox and WebKit pass on a local computer. CI runs them in Chromium. At 390 and 1440 px, in both themes, the link is hidden at the top and visible after a scroll. |
| Decision 4: The page of `readVisible()` gives the correct solution. | Review of "Limits" in `read-visible.md` | The page names `getBoundingClientRect()`, the two events and the limit of this solution. |
