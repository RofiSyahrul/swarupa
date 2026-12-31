# The linter finds a call that has no scope

**Status:** implemented. **Issue:** #150
**ADRs:** [0018](../adr/0018-command-for-biome-gaps.md), [0014](../adr/0014-lint-package.md), [0016](../adr/0016-stable-api.md)

After an `await`, there is no current scope. A listener, an effect or a cleanup that starts there never goes away with the component, and there is no error. An event handler and a timer have the same problem. A new rule, `needs-scope`, reports these calls.

## Decisions

1. **The name is `needs-scope`, and it has no options.** The name says what is wrong, so the rule can also find other places without a scope later.
2. **It reports the 20 functions of `swarupa` that add a cleanup.** They are `on`, `delegate`, `onCleanup`, `getAbortSignal`, `effect`, `computed`, `each`, the six `bind…`, the four `read…`, `onVisible`, `shareWithChildren` and `savedSignal`. A test compares this list with the exports, so that a new export is not forgotten.
3. **It checks the functions inside a setup of `define()` or `each()`, at any depth.** The setup can be inline, or a function of the same file. It does not check other helpers of the file, because it would then also report correct tests.
4. **It follows the paths of the code, and not the position.** It reports a call if an `await` can run before it. A rule that reports correct code gets disabled.
5. **An unknown callback has the state of the code around it.** `items.forEach((item) => on(item, …))` is thus correct before an `await`, and an error after it. A callback of a Swarupa function has a scope, except an event handler. The callback of `untracked()` runs at once, so it is as an unknown one.
6. **An event handler and a later callback have no scope.** A handler is a function that `on()`, `delegate()` or `addEventListener()` gets. A later callback is one that `setTimeout`, `setInterval`, `requestAnimationFrame`, `requestIdleCallback`, `queueMicrotask`, `.then()`, `.catch()` or `.finally()` gets. It can be inline, or a function of the same file.
7. **In an event handler, a call is correct if the code keeps the function that it returns, or if it has `{ once: true }`.** The component is still on the page, so the code can stop the work. A drag needs this. `once` with a list of events is an error, because the browser removes only the listener of the first event.
8. **After an `await` and in a later callback, the rule also reports a call with a kept result.** The component can leave before this code runs. Its cleanups have then run already.
9. **The command has the rule, with the optional field `needs-scope`.** Its value is a pattern or a list of patterns, as `scripts` in `selectors`. `selectors` becomes optional too, but one of the two must be there. Biome gets no plugin rule, as ADR 0018 says.
10. **The site and the examples of this repo use the rule through the command.**

The user approved all decisions. Decisions 6 to 8 are more than the first text of the issue, so the issue got a new title and a new criterion. After the review, decisions 5 and 7 became more exact about `untracked()` and a list of events.

## Design

```json
{ "swarupa-lint": { "needs-scope": ["src/**/*.client.ts"] } }
```

- `needs-scope.ts` walks the script one time from `Program`, with the state "has a scope" or the reason why not. Two branches join: if one of them has no scope, the code after them has none.
- The code that finds the imports of `swarupa` moves from `selectors.ts` to a file for both rules.
- The messages, for `effect()`:
  - "Call effect() before the first await. After it there is no scope, so nothing cleans up when the component goes away."
  - "An event handler has no scope, so nothing cleans up effect() when the component goes away. Call it in the setup, or keep the function that it returns and call it." Without the last part if it returns no such function.
  - "This callback has no scope, so nothing cleans up effect() when the component goes away. Call it in the setup."

## Out of scope

- The callbacks of observers and other libraries, a function that a handler calls, and the functions of `readOnEvent()` and `onVisible()` in an event handler. The guide names them as limits → not planned
- `import * as swarupa`, as in `selectors` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The rule reports each function of `swarupa` that adds a cleanup. | `needs-scope.test.ts`: one error for each of the 20 functions. A second test compares the list with the exports of `swarupa`. | `needs-scope.test.ts`: "reports each function that adds a cleanup" finds 20 errors in ESLint, Oxlint and the command. "the cases know each function that swarupa exports" passes. |
| It reports them after an `await` in an `async` function that belongs to a setup. | `needs-scope.test.ts`: cases for the setup itself, a nested function, a handler, a loop, `try`, and an unknown callback. | `needs-scope.test.ts` passes: "reports a setup that has a name, and the setup of a row", "reports the second round of a loop", "follows break and continue", "follows try, catch and finally", and "an unknown callback has the state of the code around it". |
| It reports them in an event handler, in a timer and in a callback of `.then()`. In an event handler, it accepts a call if the code keeps the function that stops the work. | `needs-scope.test.ts`: cases for decisions 6 to 8, inline and by name. | `needs-scope.test.ts` passes: "reports an event handler", "reports a later callback, also with a kept result", "accepts a call in an event handler that the code can stop", and "reports a call in an event handler when the code loses the returned function". |
| It does not report a call before the first `await`, or a call at the top of a file. | `needs-scope.test.ts`: correct cases, also for a branch that returns after its `await`. `pnpm lint` finds no error in the site and the examples. | `needs-scope.test.ts` passes: "accepts calls at the top of a file, and in a helper outside a setup", and "accepts a call when each path with an await ends before it". `pnpm lint` printed "The calls of 48 scripts have the scope that they need" for the examples, and 18 for the site. |
| The rule works in ESLint and Oxlint. The issue decides if Biome and the command can have it too. | The same cases run in ESLint, Oxlint and the command. `pnpm test:package` runs the three from the packed package. | `pnpm test:package`: 37 passed. ESLint, Oxlint and the command each reject "an incorrect component: scope". By hand, the config of the guide found the same 2 errors in a TypeScript file with ESLint and Oxlint. |
| The guide "Lint rules" describes the rule and what it cannot find. | A review compares the guide with the decisions. `pnpm test:browser` passes for the page. | A review compared the guide with the decisions, and its findings are corrected. `pnpm test:browser`: 2,409 passed, 6 failed and 3 skipped. The 6 were timeouts of the search on a busy computer. A second run of this file on the same build: 101 passed, 1 skipped. The three changed pages have no error and no horizontal scrolling at 390 and 1440 px, in light and dark. |
