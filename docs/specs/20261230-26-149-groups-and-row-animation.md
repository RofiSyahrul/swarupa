# One signal has the value of a group, and a row can leave with an animation

**Status:** implemented. **Issues:** #26, #149
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md), [0006](../adr/0006-bind-and-the-signal-wins.md), [0008](../adr/0008-size-and-dependencies.md), [0011](../adr/0011-honest-benchmarks.md), [0013](../adr/0013-browser-support.md)
**Supersedes:** [#141, #145, #146](./20261229-141-145-146-view-and-event-signals.md) decision 16, the part about `size-form`

`bindInput()` connects only one input, so a group of radio buttons or checkboxes needed its own code. `bindGroup()` now connects the full group. An author can also animate a row that leaves a list, with a view transition and without a change of `each()`. The user approved all decisions.

## Decisions

### Groups

1. **`bindGroup(element, signal)` is a separate function.** The property of `bindInput()` is a real DOM property (ADR 0006), and a group has none. A page without groups does not load its code.
2. **The element is a `<fieldset>` or a `<select multiple>`.** Both have a `form`, which a reset needs. A fieldset also names the group for a screen reader. TypeScript cannot see `multiple`, so the page of the function says it.
3. **The first value of the signal decides what it connects.** A text connects the radio buttons, and `''` means none. An array connects the checkboxes or the options. The value thus always has the type that TypeScript shows. Two groups of the same kind need two fieldsets.
4. **After a change by the user, the signal has only the checked values on the page, in the order of the page.** This is what the form sends. Until then, a value without a checkbox stays. To keep it always costs about 26 bytes.
5. **All else is as in `bindInput()`:** the signal wins, a refused choice goes back, and a reset changes the signal in the next task. Both functions share one implementation.
6. **Each bound input gets a `MutationObserver`, and not only a select or a group.** A check of the element costs about 20 bytes, and the limit has no place for it. The signal now also wins when code replaces the text in a `<textarea>`.

### Rows

7. **The documentation shows a view transition with `flush()`, and `each()` does not change.** It costs 0 bytes, and it also moves the other rows. An unfinished option `leave` costs 82 bytes, and more for a key that returns, a list that goes away, and an animation that fails. `onCleanup()` can keep the element today, but the row then jumps to the end of the list.
8. **The example changes the list directly if the browser has no view transitions, or if the user prefers less motion.** The guide names the limits: the author starts each transition, each row needs its own `view-transition-name`, and the page does not get clicks during the animation.

### Documentation

9. **`size-form` uses `bindGroup()`, and two examples are new.** `topping-form` has checkboxes. `guest-list` has rows that leave with an animation. `task-list` stays simple.
10. **`bindGroup()` goes by name into the list of #158.**

### The site

11. **The page "Benchmarks" gets a group of checkboxes that selects the libraries.** A reader who compares two libraries now reads 13 tables with up to 7 rows. This is real use of `bindGroup()` with an array.
12. **All libraries are visible at the start, and Swarupa has no checkbox.** The page thus still shows all cases (ADR 0011). The bars and the titles do not change, and a text says that they count all libraries. The site does not save the selection, but a browser can restore it after a reload.
13. **The parts of the page have a `view-transition-name` only during a navigation.** If not, the transition of an example also animates the menus and the text.
14. **The pages have no note "Needs `swarupa` 0.3 or later".** The site deploys only with its own tag (#161), and this comes after the release on npm.

15. **The two issues can add 185 bytes, and not 150.** The first version had 148 bytes, but the review found four bugs. The user approved the new limit during the build.

## Design

```ts
const size = signal('medium');
bindGroup(get('fieldset'), size);

document.startViewTransition(() => {
  guests.value = guests.value.filter(({ id }) => id !== leaving);
  flush();
});
```

- `bind-group.ts` has `bindGroup()`. `bind-input.ts` gets an internal function with the code of `bindInput()`. It takes the element for the events, and the object with the value. `bindGroup()` gives it an object that reads and writes the full group.
- `benchmark-results` becomes a component. Each of its two results has its own checkboxes. A checkbox hides the rows of its library with `hidden`. Without JavaScript, the checkboxes are hidden and all rows are visible.
- During a navigation, the Astro router sets `data-astro-transition` on `<html>`. The names of the page shell use this attribute.
- We looked at five other places. The theme button could offer "System", "Light" and "Dark", but #147 probably changes it at the same time. The tabs of the commands are tabs, and not a form. A filter in the search needs a change of the server, and the site is small. The columns of "Comparison" come from Markdown, and hiding them needs more code for the same use. The menus have no choice to make.

## Out of scope

- Groups in an element without a `form`, such as a `<div>` → not planned
- An option of `each()` for an animation → not planned
- The theme "System" in the header → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #26: radio buttons with a text, checkboxes and `<select multiple>` with an array. | `bind-group.test.ts`: each kind in both directions, and no selected button. In three browsers: the same with a real user. | "a text connects the radio buttons, …", "an array connects the checkboxes, …" and "an array connects a select …" pass. "a group follows the user, the code and a form reset" passes in three browsers. |
| #26: the first value decides, and TypeScript rejects other signals and elements. | `bind-group.test.ts`: a checkbox in the fieldset of radio buttons does not change. `types.test.ts`: wrong signals and elements are type errors. | "the other inputs in the fieldset do not change the signal" passes. The typecheck of "bindGroup accepts a text or an array of texts, …" passes. |
| #26: the signal wins, and a form reset changes the signal. | `bind-group.test.ts`, and a click on a reset button in three browsers. | "a group follows the user, …" and "a reset works with a getter that makes a new array each time" pass in three browsers. The second one fails with the old comparison. |
| #26: a refused choice goes back. | `bind-group.test.ts`: a setter that refuses, for a radio button and a checkbox. | "a refused choice goes back to the value of the signal" passes, also in three browsers with a radio button. |
| #26: a late checkbox or option, and values that are not on the page. | In three browsers: checkboxes of `each()` that come later, then a click. | "a checkbox of each() that comes later shows the signal" passes in three browsers. |
| #26: it stops with its function and its scope. | `bind-group.test.ts`: no change in either direction. | "bindGroup gives a function that stops both directions" and "bindGroup stops with its scope" pass. |
| #26: the API page, the guide and two examples. | `size-form.test.ts` and `topping-form.test.ts` in three browsers. | `size-form.test.ts` and `topping-form.test.ts` pass in three browsers. The API page has no error at 390 and 1440 px, in light and dark. |
| #26: #158 names `bindGroup()`. | Read #158. | #158 has the line "`bindGroup()`". |
| #149: the issue compares two ways, and the spec has the reason. | Decision 7, and a comment in #149. | #149 has a comment with the comparison. |
| #149: the guide "Lists" has a section and an example, and `each()` does not change. | `guest-list.test.ts` in three browsers: the row leaves with an animation, and the list is correct also without view transitions. `each.ts` has no diff. | The three tests of `guest-list.test.ts` pass in three browsers. `each.ts` has no diff. |
| #149: tests for a new option, and its real use. | Not necessary, because there is no option. | There is no option. |
| #149: no animation for a user who prefers less motion. | `guest-list.test.ts`: with `reducedMotion: 'reduce'`, no transition starts. | "no animation starts for a user who prefers less motion" passes in three browsers. |
| Decisions 11 and 12: the reader selects libraries. | `benchmarks.test.ts` in three browsers: all rows at the start, a hidden library, and a page without JavaScript. | "the reader selects the libraries, and Swarupa stays" and "all libraries are visible, and the checkboxes are not" pass in three browsers. |
| Decision 13: navigation still animates, and an example animates only its rows. | `transitions.test.ts` passes, and `guest-list.test.ts` looks at the names of the animated parts. | "the parts of the page also move in a second navigation" passes. Without the CSS rule, the test of `guest-list` fails. Eight tests in `shell.test.ts` now expect no name after a navigation. |
| Both: at most 185 bytes more, and less than 5,120 in total. | `pnpm size`. `main` has 4,449 bytes. | 4,633 bytes, 184 more than `main`. After the merge of #172: 4,843 bytes, 182 more than `main`. `pnpm test:package`: 34 passed. In the full browser run, 2,313 tests passed, and the 24 results of the eight tests above failed. With the new expectation, all 1,172 tests of the shell, the pages and `guest-list` passed. After the merge of #172, the full run had 2,413 passed and 2 failed: one menu test in two browsers, because the menu became longer than the screen. With its new expectation, all 189 menu tests passed. |
